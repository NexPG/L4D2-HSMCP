import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { writeGuarded } from "../../../core/typescript/fs/write.js";
import { LUMP_SPECS } from "../bsp/geometry.js";
import { LUMP_NAMES } from "../bsp/header.js";
import type { Config } from "../../../core/typescript/config.js";
import type { ResolvedGame } from "../../../core/typescript/games/profile.js";
import { gameBlock, gameFor } from "../../../core/typescript/games/resolve.js";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { callSidecar } from "../../../core/typescript/sidecar/client.js";
import { buildScene, MASK_SOLID } from "../space/scene.js";
import type { Scene } from "../space/scene.js";
import { traceRay } from "../space/trace.js";
import type { Vec3 } from "../vmf/solid.js";

/** How far below a prop to look for its floor. Half a map is further than any prop stands. */
const FLOOR_REACH = 8192;
import { CONFIRM, GAME, GAME_BLOCK, resolveInput, resolveVmfInput } from "../../../core/typescript/tools/paths.js";

const FINDING = z.object({
  severity: z.string(),
  rule: z.string(),
  message: z.string(),
  entity_id: z.number().optional(),
  entity_ids: z.array(z.number()).optional(),
  brush_id: z.number().optional(),
  side_id: z.number().optional(),
  classname: z.string().optional(),
  key: z.string().optional(),
  output: z.string().optional(),
  input: z.string().optional(),
  target: z.string().optional(),
  scale: z.number().optional(),
});

/**
 * The FGDs to check a map against.
 *
 * The game's own list comes from `gameinfo.txt`. Tools++ adds five classes of its own
 * (`func_detail_illusionary`, `func_detail_blocker`, `func_nobevel`, `light_directional`,
 * `light_projected`), and without their FGD a map that uses them gets an
 * `unknown-classname` for each. Its file is read from the configured Tools++ directory
 * when present, and reported back as `fgdsLoaded`: a schema that silently widens is a
 * lint that silently stops catching things.
 *
 * `hammerplusplus_fgd.fgd`, shipped with the editor, is deliberately not here: it mostly
 * redeclares existing classes to add editor helpers, so merging it would change the
 * accepted keyvalues of entities the game already defines.
 */
const OPTIONAL_FGDS = [
  "win64/toolsplusplus.fgd", // the older in-game layout
  // Optional community packs. They are read from the user's install, never bundled; the
  // path is the one `L4D2-FGD-Edits` documents.
  "L4D2-FGD-Edits/left4dead2_ADDON.fgd",
  "L4D2-FGD-Edits/Visgroups.fgd",
];
const TOOLS_PLUSPLUS_FGD = "toolsplusplus.fgd";

/**
 * Resolves the game a call works against and the FGDs to check against.
 *
 * The required list is no longer written here: it comes from the game's own
 * `gameinfo.txt` (`GameData`). That is what makes this work for a game nobody on this
 * machine owns -- CS:S declares `cstrike.fgd` itself.
 */
/**
 * Where the FGDs are and which ones exist, for a game.
 *
 * Exported because `validate_io` needs exactly this and computing it a second way is how
 * two tools end up disagreeing about which game they are talking about.
 */
export function fgdContext(
  config: Config,
  id?: string,
): { game: ResolvedGame; from: "argument" | "config"; binDir: string; fgd: string[] } {
  const { game, from } = gameFor(config, id);
  const plusDir = game.plusPlusBinDir ?? config.plusPlusBinDir;
  const toolsFgd = plusDir ? join(plusDir, TOOLS_PLUSPLUS_FGD) : null;
  return {
    game,
    from,
    binDir: game.binDir ?? config.binDir ?? "",
    fgd: [
      ...game.fgd,
      ...(toolsFgd && existsSync(toolsFgd) ? [toolsFgd] : []),
      ...(game.binDir
        ? OPTIONAL_FGDS.filter((rel) => existsSync(join(game.binDir as string, rel)))
        : []),
    ],
  };
}

const COUNTS = z.object({
  entities: z.number(),
  brushes: z.number(),
  worldBrushes: z.number(),
  entityBrushes: z.number(),
  brushSides: z.number(),
  displacements: z.number(),
});

export const readFgdClass = defineTool({
  name: "read_fgd_class",
  description:
    "What the game's own FGD declares for an entity class: every keyvalue with its type " +
    "and default, every input, every output. This is the schema Hammer enforces, so it " +
    "answers 'does this class accept that key' without guessing from the wiki. Called " +
    "with no classname it lists the classes, optionally filtered by prefix. `source` " +
    "names the FGD file that actually declares the class, so a community supplement is " +
    "not mistaken for stock content. Reads left4dead2.fgd from the game's own bin " +
    "directory, not a generic multi-game database. Needs the Python sidecar and the " +
    "Left 4 Dead 2 install; see health.",
  realm: "map",
  inputSchema: {
    classname: z.string().optional().describe("Exact class, e.g. logic_relay."),
    prefix: z.string().optional().describe("When listing: keep classes starting with this."),
    search: z
      .string()
      .optional()
      .describe(
        "When listing: case-insensitive substring in the classname, description, keyvalue, " +
          "input or output name. Use it to find the class behind a word.",
      ),
    fgd: z
      .string()
      .optional()
      .describe(
        "Extra FGD to merge, absolute or repo-relative. Use it for a community pack such " +
          "as L4D2-FGD-Edits or Tools++; the file is read from disk, not bundled, and the " +
          "reply names every FGD that was loaded.",
      ),
    game: GAME,
    limit: z.number().int().min(1).max(2000).default(200),
  },
  outputSchema: {
    classCount: z.number(),
    toleratedHelpers: z.record(z.number()),
    /** FGD basename that declares the queried class; null when scanning found no file. */
    source: z.string().nullable().optional(),
    /** Classname (lower-case) -> FGD basename for a listing. */
    declaredIn: z.record(z.string()).optional(),
    classname: z.string().optional(),
    type: z.string().optional(),
    description: z.string().nullable().optional(),
    keyvalues: z
      .array(
        z.object({
          name: z.string(),
          type: z.string(),
          display: z.string().nullable(),
          default: z.string().nullable(),
          choices: z.array(z.array(z.string())).optional(),
        }),
      )
      .optional(),
    inputs: z.array(z.string()).optional(),
    outputs: z.array(z.string()).optional(),
    classnames: z.array(z.string()).optional(),
    matched: z.number().optional(),
    search: z.string().optional(),
    returned: z.number().optional(),
  },
  handler: async (args, ctx) => {
    const fgd = fgdContext(ctx.config, args.game);
    const extra = args.fgd ? resolveInput(args.fgd, ctx.config) : null;
    return callSidecar(
      "fgd_class",
      {
        binDir: fgd.binDir,
        fgd: extra ? [...fgd.fgd, extra] : fgd.fgd,
        ...(args.classname ? { classname: args.classname } : {}),
        ...(args.prefix ? { prefix: args.prefix } : {}),
        ...(args.search ? { search: args.search } : {}),
        limit: args.limit,
      },
      ctx.config,
      120_000,
    );
  },
});

export const readFgdAutovisgroups = defineTool({
  name: "read_fgd_autovisgroups",
  description:
    "Lists the FGD's `@AutoVisgroup` tree and the entity classes each group contains. This " +
    "is the grouping Hammer shows in its entity browser and its visgroup list; use it to " +
    "find the classes behind a category instead of guessing names. Reads the game's own FGD " +
    "through the sidecar, with the same optional community FGD merge as `read_fgd_class`. " +
    "Read-only.",
  realm: "map",
  inputSchema: {
    fgd: z
      .string()
      .optional()
      .describe("Extra FGD to merge, absolute or repo-relative."),
    game: GAME,
    limit: z.number().int().min(1).max(5000).default(500),
  },
  outputSchema: {
    groupCount: z.number(),
    toleratedHelpers: z.record(z.number()),
    groups: z.array(
      z.object({
        name: z.string(),
        parent: z.string().nullable(),
        entities: z.array(z.string()),
      }),
    ),
    returned: z.number(),
    truncated: z.boolean(),
  },
  handler: async (args, ctx) => {
    const fgd = fgdContext(ctx.config, args.game);
    const extra = args.fgd ? resolveInput(args.fgd, ctx.config) : null;
    return callSidecar(
      "fgd_autovisgroups",
      {
        binDir: fgd.binDir,
        fgd: extra ? [...fgd.fgd, extra] : fgd.fgd,
        limit: args.limit,
      },
      ctx.config,
      120_000,
    );
  },
});

export const readVmf = defineTool({
  name: "read_vmf",
  description:
    "Entities, outputs and brush counts of a .vmf, reported without judgement. Use it to " +
    "see what a map source contains; use read_vmf_lint to find what is wrong with it. " +
    "Unlike a compiled .bsp, a VMF keeps Hammer ids, so anything reported here can be " +
    "found again in the editor. Needs the Python sidecar; see health.",
  realm: "map",
  inputSchema: {
    path: z.string().describe("Path to the .vmf, absolute or relative to the repo root."),
    classname: z.string().optional().describe("Restrict the entity list to one class."),
    collapseInstances: z
      .boolean()
      .default(false)
      .describe(
        "Expand every func_instance first, the way vbsp does at compile time. A map " +
          "using instances otherwise reads as one entity where there is a whole building: " +
          "counts are far too low, and outputs crossing an instance look like they target " +
          "nothing. Off by default because it changes every count and every targetname.",
      ),
    game: GAME,
    limit: z.number().int().min(1).max(2000).default(200),
  },
  outputSchema: {
    path: z.string(),
    game: GAME_BLOCK,
    counts: COUNTS,
    instances: z.object({
      requested: z.boolean(),
      collapsed: z.number(),
      files: z.array(z.string()).optional(),
      depthLimit: z.number().optional(),
    }),
    histogram: z.record(z.number()),
    matched: z.number(),
    returned: z.number(),
    entities: z.array(
      z.object({
        id: z.number(),
        classname: z.string(),
        targetname: z.string().nullable(),
        origin: z.array(z.number()).nullable(),
        solidCount: z.number(),
        keyvalues: z.record(z.string()),
        outputs: z.array(
          z.object({
            output: z.string(),
            target: z.string(),
            input: z.string(),
            params: z.string(),
            delay: z.number(),
            times: z.number(),
          }),
        ),
      }),
    ),
  },
  handler: async (args, ctx) => {
    const { game, from } = gameFor(ctx.config, args.game);
    const reply = await callSidecar<Record<string, unknown>>(
      "vmf_read",
      {
        path: resolveVmfInput(args.path, ctx.config),
        ...(args.classname ? { classname: args.classname } : {}),
        collapseInstances: args.collapseInstances,
        gameDir: game.gameDir ?? ctx.config.gameDir,
        // The game states where its instances live; before profiles this was guessed.
        ...(game.instancePath ? { instancePath: game.instancePath } : {}),
        limit: args.limit,
      },
      ctx.config,
      300_000,
    );
    return { ...reply, game: gameBlock(game, from) };
  },
});

interface LintReply {
  path: string;
  counts: Record<string, number>;
  toleratedHelpers: Record<string, number>;
  fgdsLoaded: string[];
  instances: { requested: boolean; collapsed: number; files?: string[]; depthLimit?: number };
  total: number;
  bySeverity: Record<string, number>;
  byRule: Record<string, number>;
  returned: number;
  findings: Array<Record<string, unknown>>;
  /** Point entities carrying a model, with that model's own hull. See sinkingProps. */
  props?: Array<{
    id: number;
    classname: string;
    model: string;
    origin: [number, number, number];
    mins: [number, number, number];
    maxs: [number, number, number];
  }>;
}

/**
 * Props standing below the floor they were placed on.
 *
 * A model's origin is wherever the artist put it. `props_c17/door01_left.mdl` has it at the
 * centre -- `mins z -54.25` -- so a door placed at the floor's own z is half underground,
 * and `read_model_info` says exactly that in its own description while nothing acted on it.
 * Found on `hmcp_backyard` (#76), where the sunk door passed this lint, `validate_io`,
 * `check_vmf_rules`, all three compile stages and a seven-frame tour that could not draw it.
 *
 * The two halves of the question live in different places on purpose: only the sidecar can
 * read a `.mdl`'s bounds, only this side has a tracer that can find the floor. Neither could
 * have answered it alone.
 *
 * A warning rather than an error: a crate half-buried in rubble is a thing mappers do.
 */
function sinkingProps(scene: Scene, props: NonNullable<LintReply["props"]>): Array<Record<string, unknown>> {
  const out: Array<Record<string, unknown>> = [];
  for (const p of props) {
    // Traced rather than measured with floorUnder, because that returns the point's own z
    // when it finds nothing -- which is indistinguishable from a prop standing exactly on
    // its floor, the commonest case there is. `hit` is the only honest answer to "is there
    // a floor". The start is lifted clear of a surface the origin may be sitting on.
    const from: Vec3 = [p.origin[0], p.origin[1], p.origin[2] + 1];
    const down = traceRay(scene, from, [from[0], from[1], from[2] - FLOOR_REACH], MASK_SOLID);
    // Nothing below: a prop hung on a wall or over a pit has no floor to be under.
    if (!down.hit || down.startSolid) continue;
    const floor = down.point[2];
    const bottom = p.origin[2] + p.mins[2];
    const sink = Math.round((floor - bottom) * 100) / 100;
    if (sink <= 1) continue;
    out.push({
      severity: "warning",
      rule: "prop-below-floor",
      message:
        `${p.classname} ${p.id} sits ${sink} units into the floor under it: ${p.model} has ` +
        `its origin ${Math.round(-p.mins[2] * 100) / 100} above its own lowest point, and ` +
        `the entity is at z ${p.origin[2]} with the floor at ${Math.round(floor * 100) / 100}. ` +
        `A model's origin is wherever the artist put it; read_model_info reports the bounds. ` +
        `Deliberate if the prop is meant to be buried.`,
      entity_ids: [p.id],
      model: p.model,
      sinkUnits: sink,
      suggestedZ: Math.round((floor - p.mins[2]) * 100) / 100,
    });
  }
  return out;
}

/** VMF counts, mapped onto the compiler ceilings `read_map_geometry` already sources. */
const LIMIT_FOR = new Map(
  LUMP_SPECS.filter((s) => s.limit !== undefined).map((s) => [LUMP_NAMES[s.index] as string, s]),
);

export const readVmfLint = defineTool({
  name: "read_vmf_lint",
  description:
    "Checks a .vmf against the game's FGD and against what the compilers accept, before " +
    "a compile that can take forty minutes to fail. Finds unknown classes and keyvalues, " +
    "outputs aimed at nothing, inputs a target class does not answer to, texture scales " +
    "that become 'Bad surface extents', displacements on brush entities (with the real " +
    "brush id, which vbsp does not print), props standing below the floor they were placed " +
    "on because their model's origin is at its centre, doors whose opening does not match " +
    "the door model's width, a door hinge in the middle of the opening or a prop inside its " +
    "swing, a checkpoint door whose canonical name is only advice, " +
    "`prop_static` models without a `.phy`, `info_landmark` entities inside a solid, a " +
    "`trigger_finale` outside its FINALE area, and counts that approach " +
    "the compiler limits. " +
    "Knows the entities the installed FGD declares, so a class the game has is not reported " +
    "as unknown; `logic_script`, which the stock FGD omits, is tolerated for VScript maps. " +
    "L4D2 campaign rules are included: a non-L4D2 changelevel, a missing " +
    "landmark or checkpoint door, and a Standard finale are reported. Worldspawn values the " +
    "engine treats as behaviour are checked too: `timeofday` outside 0/2/3, and a " +
    "`skyname`, `musicpostfix` or `detailmaterial` L4D2 does not ship. " +
    "Needs the Python sidecar and the Left 4 Dead 2 install; see health.",
  realm: "map",
  inputSchema: {
    path: z.string().describe("Path to the .vmf, absolute or relative to the repo root."),
    severity: z
      .enum(["error", "warning", "info"])
      .optional()
      .describe("Keep only findings at this severity."),
    rule: z.string().optional().describe("Keep only findings from this rule."),
    fgd: z
      .string()
      .optional()
      .describe(
        "Extra FGD to merge, absolute or repo-relative (L4D2-FGD-Edits, Tools++). The file " +
          "is read from disk, not bundled; fgdsLoaded in the reply names what was loaded.",
      ),
    collapseInstances: z
      .boolean()
      .default(false)
      .describe(
        "Expand every func_instance first, the way vbsp does at compile time. A map " +
          "using instances otherwise reads as one entity where there is a whole building: " +
          "counts are far too low, and outputs crossing an instance look like they target " +
          "nothing. Off by default because it changes every count and every targetname.",
      ),
    game: GAME,
    limit: z.number().int().min(1).max(2000).default(200),
  },
  outputSchema: {
    path: z.string(),
    counts: COUNTS,
    instances: z.object({
      requested: z.boolean(),
      collapsed: z.number(),
      files: z.array(z.string()).optional(),
      depthLimit: z.number().optional(),
    }),
    nearLimit: z.array(
      z.object({
        what: z.string(),
        count: z.number(),
        limit: z.number(),
        limitName: z.string(),
        usedFraction: z.number(),
      }),
    ),
    toleratedHelpers: z.record(z.number()),
    fgdsLoaded: z.array(z.string()),
    game: GAME_BLOCK,
    total: z.number(),
    bySeverity: z.record(z.number()),
    byRule: z.record(z.number()),
    matched: z.number(),
    returned: z.number(),
    findings: z.array(FINDING),
  },
  handler: async (args, ctx) => {
    const { game, from, binDir, fgd } = fgdContext(ctx.config, args.game);
    const path = resolveVmfInput(args.path, ctx.config);
    const extra = args.fgd ? resolveInput(args.fgd, ctx.config) : null;
    const reply = await callSidecar<LintReply>(
      "vmf_lint",
      {
        path,
        binDir,
        fgd: extra ? [...fgd, extra] : fgd,
        collapseInstances: args.collapseInstances,
        gameDir: game.gameDir ?? ctx.config.gameDir,
        ...(game.instancePath ? { instancePath: game.instancePath } : {}),
        limit: 2000,
      },
      ctx.config,
      300_000,
    );

    // The compiler ceilings live in TypeScript, next to the ones read_map_geometry uses:
    // one source for a limit, whether it is being checked before or after a compile.
    const nearLimit: Array<{
      what: string;
      count: number;
      limit: number;
      limitName: string;
      usedFraction: number;
    }> = [];
    for (const [what, lumpName] of [
      ["entities", "ENTITIES"],
      ["brushes", "BRUSHES"],
      ["brushSides", "BRUSHSIDES"],
      ["displacements", "DISPINFO"],
    ] as const) {
      const spec = LIMIT_FOR.get(lumpName);
      const count = reply.counts[what] ?? 0;
      if (!spec?.limit) continue;
      const usedFraction = Math.round((count / spec.limit) * 1000) / 1000;
      if (usedFraction >= 0.5) {
        nearLimit.push({
          what,
          count,
          limit: spec.limit,
          limitName: spec.limitName ?? lumpName,
          usedFraction,
        });
      }
    }

    // The sidecar returned the props and their bounds; the floor is this side's to find.
    // Costs nothing on a map with no models: the scene is only built when there are some.
    const sunk =
      reply.props && reply.props.length > 0
        ? sinkingProps(buildScene(path, readFileSync(path, "utf8")), reply.props)
        : [];
    const byRule = { ...reply.byRule };
    const bySeverity = { ...reply.bySeverity };
    for (const _ of sunk) {
      byRule["prop-below-floor"] = (byRule["prop-below-floor"] ?? 0) + 1;
      bySeverity["warning"] = (bySeverity["warning"] ?? 0) + 1;
    }

    let findings = [...reply.findings, ...sunk];
    if (args.severity) findings = findings.filter((f) => f["severity"] === args.severity);
    if (args.rule) findings = findings.filter((f) => f["rule"] === args.rule);

    return {
      path: reply.path,
      counts: reply.counts,
      instances: reply.instances,
      nearLimit,
      toleratedHelpers: reply.toleratedHelpers,
      fgdsLoaded: reply.fgdsLoaded,
      game: gameBlock(game, from),
      total: reply.total + sunk.length,
      bySeverity,
      byRule,
      matched: findings.length,
      returned: Math.min(findings.length, args.limit),
      findings: findings.slice(0, args.limit),
    };
  },
});

/**
 * Rewrites only the separators inside `connections` blocks.
 *
 * A VMF stores each output as `"OnFoo" "target,Input,param,delay,times"`; with Hammer++'s
 * "Use special I/O delimiter (ESC)" setting the commas are 0x1b. Both forms exist in the
 * wild, and the file's own form is the one to preserve: stock L4D2 maps are ESC, so the
 * normal form of a rewrite is commas to ESC, not the other way round.
 */
function convertVmfIo(
  text: string,
  to: "esc" | "comma",
): { text: string; outputs: number; separators: number } {
  const from = to === "esc" ? "," : "\u001b";
  const toChar = to === "esc" ? "\u001b" : ",";
  const countBraces = (line: string): number => {
    let delta = 0;
    let quoted = false;
    for (const char of line) {
      if (char === '"') quoted = !quoted;
      else if (!quoted && char === "{") delta += 1;
      else if (!quoted && char === "}") delta -= 1;
    }
    return delta;
  };
  const lines = text.split("\n");
  const out: string[] = [];
  let depth = 0;
  let blockDepth = -1;
  let pending = false;
  let outputs = 0;
  let separators = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (blockDepth < 0 && /^connections$/i.test(trimmed)) pending = true;
    else if (pending && trimmed === "{") {
      blockDepth = depth;
      pending = false;
    }
    let rewritten = line;
    if (blockDepth >= 0 && depth === blockDepth + 1) {
      const match = /^(\s*"[^"]*"\s+")([^"]*)(".*)$/.exec(line);
      if (match && match[2]!.includes(from)) {
        const replaced = match[2]!.split(from).join(toChar);
        separators += match[2]!.split(from).length - 1;
        outputs += 1;
        rewritten = `${match[1]}${replaced}${match[3]}`;
      }
    }
    depth += countBraces(line);
    if (blockDepth >= 0 && depth <= blockDepth) {
      blockDepth = -1;
      pending = false;
    }
    out.push(rewritten);
  }
  return { text: out.join("\n"), outputs, separators };
}

export const normalizeVmfIo = defineTool({
  name: "normalize_vmf_io",
  description:
    "Rewrites the entity-output separators inside `connections` blocks to one style. " +
    "`to: \"esc\"` (the default, and what stock L4D2 maps use) converts legacy comma " +
    "outputs to Hammer++'s ESC form; `to: \"comma\"` converts ESC to the legacy form. " +
    "Only the `connections` blocks are touched, so a comma in a comment or a brush key " +
    "survives. Running it on a file that already uses the target style changes nothing. " +
    "Guarded.",
  realm: "map",
  guarded: true,
  inputSchema: {
    path: z.string().describe("Path to the .vmf, absolute or relative to the repo root."),
    to: z
      .enum(["esc", "comma"])
      .default("esc")
      .describe(
        "Target separator: `esc` (0x1b) is the L4D2/Hammer++ form; `comma` is the legacy form.",
      ),
    dryRun: z.boolean().default(false),
    backup: z.boolean().default(true),
    confirm: CONFIRM,
  },
  outputSchema: {
    path: z.string(),
    written: z.boolean(),
    to: z.string(),
    outputs: z.number(),
    separators: z.number(),
    bytesBefore: z.number(),
    bytesAfter: z.number(),
    note: z.string(),
  },
  handler: (args, ctx) => {
    const path = resolveVmfInput(args.path, ctx.config);
    const before = readFileSync(path, "utf8");
    const converted = convertVmfIo(before, args.to);
    const after = converted.text;
    const write = writeGuarded(path, after, ctx.config, {
      dryRun: args.dryRun,
      backup: args.backup,
      unchanged: after === before,
    });
    return {
      path,
      written: write.written,
      to: args.to,
      outputs: converted.outputs,
      separators: converted.separators,
      bytesBefore: before.length,
      bytesAfter: after.length,
      note:
        converted.outputs === 0
          ? `No ${args.to === "esc" ? "comma-form" : "ESC-form"} outputs. Every connection ` +
            `already uses the ${args.to} separator.`
          : `${converted.outputs} output(s), ${converted.separators} separator(s) rewritten to ${args.to}.`,
    };
  },
});

export const vmfTools = [readFgdClass, readFgdAutovisgroups, readVmf, readVmfLint, normalizeVmfIo];

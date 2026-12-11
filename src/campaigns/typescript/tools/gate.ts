import { existsSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { z } from "zod";
import { checkNavFreshness } from "../../../nav/typescript/bsp/nav.js";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { checkCampaignTool } from "./campaign.js";
import { runCompile } from "../../../maps/typescript/tools/compile.js";
import { checkFinaleTool } from "./finale.js";
import { checkFinaleContract } from "./finalecontract.js";
import { checkTransitionTool } from "./campaignbuild.js";
import { readStaticProps } from "../../../maps/typescript/tools/measure.js";
import { navTroubleReport } from "../../../nav/typescript/tools/navtrouble.js";
import { mapAnatomyTool } from "../../../plan/typescript/tools/mapanatomy.js";
import { resolveInput } from "../../../core/typescript/tools/paths.js";
import { runMapTest, runNavGenerate } from "../../../scripts/typescript/tools/runtime.js";
import { readVmfLint } from "../../../maps/typescript/tools/vmf.js";
import { readDisplacements } from "../../../maps/typescript/bsp/displacements.js";
import { readEntityLump } from "../../../maps/typescript/bsp/entities.js";
import { readItemDensityTool } from "../../../maps/typescript/tools/itemdensity.js";
import { checkMapAssetsTool } from "../../../maps/typescript/tools/mapassets.js";

const KIND = z.enum(["first", "middle", "last", "single"]);
const STAGE = z.enum([
  "campaign",
  "lint",
  "compile",
  "nav",
  "props",
  "audit",
  "anatomy",
  "transition",
  "finale",
  "trouble",
  "test",
]);

const MAP = z.object({
  name: z
    .string()
    .optional()
    .describe("Map name without a path or .bsp. Derived from the source when omitted."),
  vmf: z.string().optional().describe("Source .vmf; enables lint and compile."),
  bsp: z
    .string()
    .optional()
    .describe("Existing compiled .bsp, used when compile is skipped or as a fallback."),
  nav: z
    .string()
    .optional()
    .describe(
      "Existing .nav matching `bsp`, for a gate run that does not regenerate nav. The test " +
        "and trouble stages use it exactly as given.",
    ),
  kind: KIND.default("middle").describe(
    "Chapter role: first/middle need a checkpoint goal, last needs a finale, single may have either.",
  ),
  waitFor: z
    .string()
    .optional()
    .describe(
      "Regex the map test waits for. Default `Loading: [0-9]`. Use the map's own final-stage " +
        "line to prove the end state; the harness cannot start a custom finale for you.",
    ),
  commands: z
    .array(z.string())
    .default([])
    .describe(
      "Console commands written to `listenserver.cfg`, which the engine runs before the map's " +
        "entities exist: a command here cannot find or fire a map trigger. The gate's test stage " +
        "is a load test. Starting a finale is a campaign-menu +use run (`references/campaign/" +
        "finale.md`).",
    ),
  scriptsDir: z
    .string()
    .optional()
    .describe(
      "scripts/vscripts directory installed for the test. Default `<source>/../addon/scripts/vscripts` " +
        "when it exists.",
    ),
  allowMissingSkyFaces: z
    .boolean()
    .default(false)
    .describe(
      "Passed to run_compile. Set it for a map whose chosen sky is HDR-only (L4D2 plays " +
        "HDR) or LDR-only; the compile otherwise refuses a mode with missing faces.",
    ),
});

const LINT = z.object({
  ok: z.boolean(),
  errors: z.number(),
  warnings: z.number(),
  total: z.number(),
});

const COMPILE = z.object({
  ok: z.boolean(),
  bsp: z.string().nullable(),
  bspBytes: z.number().nullable(),
  leaked: z.boolean(),
  toolchain: z.string(),
  failedStage: z.string().nullable(),
});

const NAV = z.object({
  ok: z.boolean(),
  bsp: z.string().nullable(),
  nav: z.string().nullable(),
  dump: z.string().nullable(),
  fresh: z.boolean(),
  stringtableDictionary: z.boolean(),
  areas: z.number().nullable(),
  verdict: z.string().nullable(),
  generator: z.string(),
});

const PROPS = z.object({
  read: z.boolean(),
  ok: z.boolean(),
  /** Props with no .phy that are not wholly decorative: these are the failures listed. */
  missingPhysicsCount: z.number(),
  missingPhysics: z.array(z.object({ model: z.string(), instances: z.number() })),
  /** Instances that are decoration (spawnflags 2) and are not a failure. */
  decorativePhysicsCount: z.number(),
  /** `prop_static` instances the compiler gave solidity 0 despite a model check. */
  nonSolidInstances: z.number(),
});

export type PropsStage = z.infer<typeof PROPS>;

/**
 * One number, one list.
 *
 * The count used to include decorative foliage while the list held only solid models, so a
 * gate could print `3` beside `[]` and send the reader looking for a bug that was not there.
 * A model is decorative only when the source marks every instance `spawnflags 2`.
 */
export function summarizeProps(reply: {
  read?: boolean;
  missingPhysics?: Array<{ model: string; instances: number; decorative?: boolean }>;
  nonSolidNonDecorativeInstances?: number;
}): PropsStage {
  const missing = reply.missingPhysics ?? [];
  const solidMissing = missing.filter((m) => m.decorative !== true);
  const nonSolidInstances = reply.nonSolidNonDecorativeInstances ?? 0;
  return {
    read: reply.read === true,
    ok: solidMissing.length === 0 && nonSolidInstances === 0,
    missingPhysicsCount: solidMissing.length,
    missingPhysics: solidMissing.map((m) => ({ model: m.model, instances: m.instances })),
    decorativePhysicsCount: missing.length - solidMissing.length,
    nonSolidInstances,
  };
}

const FINALE = z.object({
  ok: z.boolean(),
  type: z.number().nullable(),
  scriptName: z.string().nullable(),
  errors: z.number(),
  warnings: z.number(),
  rules: z.array(z.string()),
  contract: z
    .object({
      verdict: z.enum(["pass", "fail", "unknown"]),
      finaleAreas: z.number().nullable(),
      rescueAreas: z.number().nullable(),
      escapeAreas: z.number().nullable(),
      failures: z.array(z.string()),
      warnings: z.array(z.string()),
    })
    .nullable(),
});

const TROUBLE = z.object({
  ok: z.boolean(),
  verdict: z.string(),
  failures: z.array(z.object({ name: z.string(), areas: z.number().nullable() })),
  selectedAreas: z.number().nullable(),
  selectedPoints: z.array(z.array(z.number()).length(3)),
});

const TEST = z.object({
  ok: z.boolean(),
  matched: z.boolean(),
  reason: z.string(),
  screenshotPath: z.string().nullable(),
  navErrors: z.array(z.string()),
});

const AUDIT = z.object({
  ok: z.boolean(),
  items: z.object({
    total: z.number(),
    random: z.number(),
    status: z.enum(["sparse", "in-range", "dense"]),
  }),
  terrain: z.object({ displacements: z.number() }),
  atmosphere: z.object({
    fog: z.number(),
    postprocess: z.number(),
    tonemap: z.number(),
    colourCorrection: z.number(),
  }),
  prefab: z.object({ duplicateTargetnames: z.number(), rules: z.array(z.string()) }),
  /** Ranked asset fixes from check_map_assets; an error here fails the audit. */
  assets: z
    .object({
      errors: z.number(),
      warnings: z.number(),
      missingAssets: z.number(),
      looseAssets: z.number(),
      missingPhysicsSolid: z.number(),
      nonSolidNonDecorative: z.number(),
      findings: z.array(
        z.object({ severity: z.string(), rule: z.string(), message: z.string(), fix: z.string() }),
      ),
    })
    .nullable(),
  warnings: z.array(z.string()),
});

const MAP_RESULT = z.object({
  map: z.string(),
  kind: KIND,
  ok: z.boolean(),
  stoppedAt: z.string().nullable(),
  source: z.string().nullable(),
  shippingBsp: z.string().nullable(),
  shippingNav: z.string().nullable(),
  lint: LINT.nullable(),
  compile: COMPILE.nullable(),
  nav: NAV.nullable(),
  props: PROPS.nullable(),
  finale: FINALE.nullable(),
  audit: AUDIT.nullable(),
  anatomy: z
    .object({
      ok: z.boolean(),
      findings: z.array(
        z.object({ metric: z.string(), value: z.number(), minimum: z.number(), message: z.string() }),
      ),
    })
    .nullable(),
  trouble: TROUBLE.nullable(),
  test: TEST.nullable(),
});

const CAMPAIGN = z.object({
  ok: z.boolean(),
  overall: z.string(),
  errors: z.number(),
  warnings: z.number(),
  findings: z.array(z.object({ severity: z.string(), rule: z.string(), message: z.string() })),
});

const TRANSITION = z.object({
  from: z.string(),
  to: z.string(),
  ok: z.boolean(),
  findings: z.array(
    z.object({ severity: z.string(), rule: z.string(), message: z.string() }),
  ),
});

export const runCampaignGate = defineTool({
  name: "run_campaign_gate",
  description:
    "Runs a campaign through one gate instead of a checklist an agent can forget: mission " +
    "check, VMF lint, compile, nav generation with the string-table dictionary baked, a " +
    "fresh BSP/nav pair, static-prop collision, an offline content audit (item density, " +
    "terrain, atmosphere counts, duplicated targetnames, plus check_map_assets' ranked " +
    "missing/loose asset and ghost-prop fixes), an anatomy gate that holds each chapter to " +
    "the minima of the 55 official chapters (nav areas, height bands, rooms, hidden margin, " +
    "displacements, props, brush models), every chapter transition (door " +
    "class near the landmark, matching landmark, arrival volume), the finale contract (type, " +
    "script shape, FINALE/RESCUE_VEHICLE/ESCAPE_ROUTE nav areas), the " +
    "engine's own `nav_trouble_report`, and a map test that installs the exact pair it just " +
    "produced. " +
    "Every stage reports its own verdict and the gate stops at the first hard failure by " +
    "default, because a compile after a lint error or a nav for a map that did not compile " +
    "is wasted time. `stopOnError: false` runs every stage and collects the whole picture. " +
    "The shipping BSP is the nav-generated one, not the compile output: the engine appends " +
    "the dictionary at nav time, and shipping the compile output makes the pair stale. A map " +
    "whose chosen sky is HDR-only (L4D2 plays HDR) sets `allowMissingSkyFaces` so the compile " +
    "does not refuse the LDR half. " +
    "Long-running and guarded; the full gate on two maps is tens of minutes.",
  realm: "local",
  guarded: true,
  meta: { "anthropic/requiresUserInteraction": true },
  inputSchema: {
    mission: z
      .string()
      .optional()
      .describe("Mission .txt for the campaign check and the add-on identity."),
    vpk: z
      .string()
      .optional()
      .describe("Campaign VPK: used for the mission check and for reading scripts from it."),
    missionEntry: z
      .string()
      .optional()
      .describe("Entry inside `vpk`, e.g. missions/campaign.txt, when the mission is packed."),
    maps: z.array(MAP).min(1),
    stages: z
      .array(STAGE)
      .default(["campaign", "lint", "compile", "nav", "props", "audit", "anatomy", "transition", "finale", "trouble", "test"])
      .describe("Stages to run, in this order. Default: all of them."),
    navDir: z
      .string()
      .optional()
      .describe(
        "Where nav generation writes its BSP/nav/dump. Default `<source dir>/nav`; the " +
          "campaign layout is `<campaign>/src` -> `<campaign>/nav`.",
      ),
    mapsDirs: z.array(z.string()).optional().describe("For the campaign check; defaults from the mission."),
    materialsDirs: z.array(z.string()).optional().describe("For the campaign check; defaults from the mission."),
    scriptsDirs: z
      .array(z.string())
      .optional()
      .describe("For the finale check. Default `<campaign>/addon` and `<campaign>` beside the source."),
    fast: z.boolean().default(true).describe("Passed to run_compile: `-fast` vvis/vrad."),
    hdr: z.boolean().default(true).describe("Passed to run_compile: `-both` lightmaps."),
    navSlopeLimit: z.number().min(0.1).max(1).optional(),
    timeoutMinutes: z.number().int().min(1).max(600).default(60),
    navTimeoutSeconds: z.number().int().min(30).max(900).default(240),
    troubleTimeoutSeconds: z.number().int().min(20).max(300).default(90),
    testTimeoutSeconds: z.number().int().min(10).max(600).default(180),
    screenshot: z.boolean().default(true),
    stopOnError: z.boolean().default(true),
    confirm: z.boolean().default(false),
  },
  outputSchema: {
    ok: z.boolean(),
    stopped: z.boolean(),
    stagesRun: z.array(STAGE),
    campaign: CAMPAIGN.nullable(),
    maps: z.array(MAP_RESULT),
    transitions: z.array(TRANSITION),
    note: z.string(),
  },
  handler: async (args, ctx) => {
    const stages = args.stages ?? [
      "campaign",
      "lint",
      "compile",
      "nav",
      "props",
      "audit",
      "transition",
      "finale",
      "trouble",
      "test",
    ];
    const stagesRun: z.infer<typeof STAGE>[] = [];
    let stopped = false;

    let campaign: z.infer<typeof CAMPAIGN> | null = null;
    if (stages.includes("campaign")) {
      if (args.mission || (args.vpk && args.missionEntry)) {
        stagesRun.push("campaign");
        const missionPath = args.mission ? resolveInput(args.mission, ctx.config) : undefined;
        const base = missionPath ? dirname(missionPath) : undefined;
        const mapsDirs =
          args.mapsDirs ??
          (base ? [join(base, "..", "maps")] : undefined);
        const materialsDirs =
          args.materialsDirs ??
          (base ? [join(base, "..", "materials")] : undefined);
        const vpk = args.vpk ? resolveInput(args.vpk, ctx.config) : undefined;
        const result = (await checkCampaignTool.handler(
          {
            // A mission on disk and a mission inside a VPK are two different sources;
            // check_campaign refuses both at once. The VPK still counts as an entry
            // provider through `vpks`.
            ...(missionPath
              ? { path: missionPath }
              : { vpk: vpk!, entry: args.missionEntry! }),
            ...(mapsDirs ? { mapsDirs: mapsDirs.map((p) => resolveInput(p, ctx.config)) } : {}),
            ...(materialsDirs
              ? { materialsDirs: materialsDirs.map((p) => resolveInput(p, ctx.config)) }
              : {}),
            ...(vpk ? { vpks: [vpk] } : {}),
          },
          ctx,
        )) as {
          overall: string;
          findings: Array<{ severity: string; rule: string; message: string }>;
        };
        const errors = result.findings.filter((f) => f.severity === "error").length;
        const warnings = result.findings.filter((f) => f.severity === "warning").length;
        campaign = {
          ok: result.overall !== "fail",
          overall: result.overall,
          errors,
          warnings,
          findings: result.findings.slice(0, 50),
        };
        if (!campaign.ok && args.stopOnError) {
          stopped = true;
        }
      }
    }

    const results: Array<z.infer<typeof MAP_RESULT>> = [];

    for (const spec of args.maps) {
      if (stopped) break;
      const source = spec.vmf
        ? resolveInput(spec.vmf, ctx.config)
        : spec.bsp
          ? resolveInput(spec.bsp, ctx.config)
          : null;
      if (!source) {
        throw new Error(`map ${spec.name ?? "(unnamed)"}: give a vmf or a bsp`);
      }
      if (!existsSync(source)) throw new Error(`${source} does not exist`);
      const map = spec.name ?? basename(source, extname(source));
      const expected: "finale" | "either" | "checkpoint" =
        spec.kind === "last" ? "finale" : spec.kind === "single" ? "either" : "checkpoint";
      const navDir = args.navDir
        ? resolveInput(args.navDir, ctx.config)
        : join(dirname(source), "nav");

      const result: z.infer<typeof MAP_RESULT> = {
        map,
        kind: spec.kind,
        ok: true,
        stoppedAt: null,
        source,
        shippingBsp: spec.bsp ? resolveInput(spec.bsp, ctx.config) : null,
        shippingNav: spec.nav ? resolveInput(spec.nav, ctx.config) : null,
        lint: null,
        compile: null,
        nav: null,
        props: null,
        finale: null,
        audit: null,
        anatomy: null,
        trouble: null,
        test: null,
      };

      const hardStop = (stage: string): void => {
        result.ok = false;
        result.stoppedAt = stage;
        if (args.stopOnError) stopped = true;
      };

      if (stages.includes("lint") && spec.vmf) {
        stagesRun.push("lint");
        const lint = (await readVmfLint.handler(
          { path: source, collapseInstances: false, limit: 2000 },
          ctx,
        )) as {
          bySeverity: Record<string, number>;
          total: number;
          findings: Array<{ severity: string; rule: string }>;
        };
        const errors = lint.bySeverity["error"] ?? 0;
        const warnings = lint.bySeverity["warning"] ?? 0;
        result.lint = { ok: errors === 0, errors, warnings, total: lint.total };
        if (errors > 0) {
          hardStop("lint");
          results.push(result);
          continue;
        }
      }

      let compiledBsp: string | null = spec.bsp ? resolveInput(spec.bsp, ctx.config) : null;
      if (stages.includes("compile")) {
        if (!spec.vmf) {
          throw new Error(`map ${map}: the compile stage needs a vmf`);
        }
        stagesRun.push("compile");
        const compile = (await runCompile.handler(
          {
            vmf: source,
            fast: args.fast,
            hdr: args.hdr,
            stages: ["vbsp", "vvis", "vrad"],
            toolchain: "plusplus",
            timeoutMinutes: args.timeoutMinutes,
            allowMissingSkyFaces: spec.allowMissingSkyFaces,
            confirm: true,
          },
          ctx,
        )) as {
          ok: boolean;
          bsp: string;
          bspExists: boolean;
          bspBytes: number | null;
          leaked: boolean;
          toolchain: string;
          stages: Array<{ stage: string; clean: boolean; timedOut: boolean }>;
        };
        const failed = compile.stages.find((s) => !s.clean || s.timedOut);
        result.compile = {
          ok: compile.ok,
          bsp: compile.bspExists ? compile.bsp : null,
          bspBytes: compile.bspBytes,
          leaked: compile.leaked,
          toolchain: compile.toolchain,
          failedStage: failed?.stage ?? null,
        };
        compiledBsp = compile.bspExists ? compile.bsp : null;
        if (!compile.ok) {
          hardStop("compile");
          results.push(result);
          continue;
        }
      }

      if (stages.includes("nav")) {
        const from = compiledBsp ?? result.shippingBsp;
        if (!from) {
          throw new Error(`map ${map}: the nav stage needs a compiled bsp`);
        }
        stagesRun.push("nav");
        const nav = (await runNavGenerate.handler(
          {
            maps: [from],
            addonsToHide: [],
            outDir: navDir,
            timeoutSeconds: args.navTimeoutSeconds,
            ...(args.navSlopeLimit !== undefined ? { navSlopeLimit: args.navSlopeLimit } : {}),
            confirm: true,
          },
          ctx,
        )) as {
          maps: Array<{
            generated: boolean;
            bsp: string | null;
            nav: string | null;
            dump: string | null;
            fresh: boolean;
            stringtableDictionary: boolean;
            areas: number | null;
            verdict: string | null;
          }>;
        };
        const one = nav.maps[0];
        if (!one) throw new Error(`map ${map}: nav generation returned nothing`);
        result.nav = {
          ok: one.generated && one.fresh && one.stringtableDictionary,
          bsp: one.bsp,
          nav: one.nav,
          dump: one.dump,
          fresh: one.fresh,
          stringtableDictionary: one.stringtableDictionary,
          areas: one.areas,
          verdict: one.verdict,
          generator: "run_nav_generate",
        };
        result.shippingBsp = one.bsp;
        result.shippingNav = one.nav;
        if (!result.nav.ok) {
          hardStop("nav");
          results.push(result);
          continue;
        }
      }

      if (result.shippingBsp && result.shippingNav) {
        const fresh = checkNavFreshness(result.shippingNav, result.shippingBsp);
        if (fresh.verdict !== "fresh") {
          // A pair that passed nav generation but not the read-back is a contradiction,
          // not a warning: something changed one file after the generator ran.
          result.ok = false;
          result.stoppedAt ??= "nav";
          if (args.stopOnError) stopped = true;
        }
      }

      if (stages.includes("props") && result.shippingBsp) {
        stagesRun.push("props");
        const props = (await readStaticProps.handler(
          {
            path: result.shippingBsp,
            ...(spec.vmf ? { vmf: source } : {}),
            limit: 2000,
          },
          ctx,
        )) as {
          read?: boolean;
          missingPhysicsCount?: number;
          missingPhysicsSolidCount?: number;
          nonSolidNonDecorativeInstances?: number;
          missingPhysics?: Array<{ model: string; instances: number; decorative?: boolean }>;
        };
        result.props = summarizeProps(props);
      }

      if (stages.includes("audit") && result.shippingBsp) {
        stagesRun.push("audit");
        const bsp = result.shippingBsp;
        const density = (await readItemDensityTool.handler(
          {
            path: bsp,
            expected: 150,
            ...(result.shippingNav ? { nav: result.shippingNav } : {}),
          },
          ctx,
        )) as {
          total: number;
          categories: Record<string, number>;
          budget: { expected: number; status: "sparse" | "in-range" | "dense" };
        };
        const displacements = readDisplacements(bsp, 1).count;
        const entities = readEntityLump(bsp).entities;
        const countClass = (test: (classname: string) => boolean): number =>
          entities.filter((entity) => test(entity.classname)).length;
        const atmosphere = {
          fog: countClass((c) => c === "env_fog_controller"),
          postprocess: countClass((c) => c === "postprocess_controller"),
          tonemap: countClass((c) => c.startsWith("env_tonemap_controller")),
          colourCorrection: countClass((c) => c === "color_correction"),
        };
        const names = new Map<string, number>();
        for (const entity of entities) {
          const name = entity.targetname?.trim();
          if (name) names.set(name, (names.get(name) ?? 0) + 1);
        }
        const duplicates = [...names.entries()]
          .filter(([, uses]) => uses > 1)
          .sort((a, b) => b[1] - a[1]);
        const warnings: string[] = [];
        if (density.budget.status !== "in-range") {
          warnings.push(
            `${density.total} weapon spawners is ${density.budget.status} for a ` +
              `~${density.budget.expected} budget`,
          );
        }
        if (duplicates.length > 0) {
          const top = duplicates
            .slice(0, 5)
            .map(([name, uses]) => `${name} x${uses}`)
            .join(", ");
          warnings.push(
            `${duplicates.length} targetnames are shared by more than one entity ` +
              `(${top}); an output to a shared name fires at every copy`,
          );
        }
        if (atmosphere.fog > 1) {
          warnings.push(
            `${atmosphere.fog} env_fog_controller entities; a layered atmosphere is ` +
              "intentional in a multi-zone chapter, but check that each zone has its own " +
              "trigger and none was pasted twice at one origin",
          );
        }
        // The asset sweep is part of the gate, not an optional checklist: a map with a
        // missing texture or a ghost prop must never pass because nobody ran the audit.
        const assets = (await checkMapAssetsTool.handler(
          { bsp, ...(spec.vmf ? { vmf: source } : {}), limit: 50 },
          ctx,
        )) as {
          summary: {
            errors: number;
            warnings: number;
            missingAssets: number;
            looseAssets: number;
            missingPhysicsSolid: number;
            nonSolidNonDecorative: number;
          };
          findings: Array<{
            severity: string;
            rule: string;
            message: string;
            fix: string;
          }>;
        };
        if (assets.summary.errors > 0 || assets.summary.warnings > 0) {
          // Not a hard failure: stock maps themselves ship unresolved textures and foliage
          // without .phy. The findings are reported so the agent cannot skip them, and the
          // map-ready checklist requires them resolved before shipping an addon.
          warnings.push(
            `${assets.summary.errors} asset error(s) and ${assets.summary.warnings} warning(s) ` +
              `from check_map_assets; resolve audit.assets before shipping`,
          );
        }
        result.audit = {
          ok: density.budget.status !== "dense",
          items: {
            total: density.total,
            random: density.categories["random"] ?? 0,
            status: density.budget.status,
          },
          terrain: { displacements },
          atmosphere,
          prefab: {
            duplicateTargetnames: duplicates.length,
            rules: duplicates.slice(0, 20).map(([name, uses]) => `${name} x${uses}`),
          },
          assets: {
            errors: assets.summary.errors,
            warnings: assets.summary.warnings,
            missingAssets: assets.summary.missingAssets,
            looseAssets: assets.summary.looseAssets,
            missingPhysicsSolid: assets.summary.missingPhysicsSolid,
            nonSolidNonDecorative: assets.summary.nonSolidNonDecorative,
            findings: assets.findings,
          },
          warnings,
        };
        if (!result.audit.ok) {
          hardStop("audit");
          results.push(result);
          continue;
        }
      }

      if (stages.includes("anatomy") && result.shippingBsp) {
        stagesRun.push("anatomy");
        const report = (await mapAnatomyTool.handler(
          { path: result.shippingBsp, samples: 400, corpus: true },
          ctx,
        )) as {
          corpus: {
            ok: boolean;
            findings: Array<{ metric: string; value: number; minimum: number; message: string }>;
          } | null;
        };
        result.anatomy = report.corpus ?? {
          ok: false,
          findings: [
            {
              metric: "anatomy",
              value: 0,
              minimum: 0,
              message: "read_map_anatomy did not return a corpus comparison",
            },
          ],
        };
        if (!result.anatomy.ok) {
          hardStop("anatomy");
          results.push(result);
          continue;
        }
      }

      if (stages.includes("finale")) {
        stagesRun.push("finale");
        const defaultScriptDirs = [
          join(dirname(source), "..", "addon"),
          join(dirname(source), ".."),
        ];
        const scriptsDirs = (args.scriptsDirs ?? defaultScriptDirs).map((p) =>
          resolveInput(p, ctx.config),
        );
        const dumpPath = result.nav?.dump ?? join(navDir, `${map}_nav.txt`);
        const finale = (await checkFinaleTool.handler(
          {
            path: spec.vmf ?? (result.shippingBsp ?? source),
            ...(existsSync(dumpPath) ? { navDump: dumpPath } : {}),
            scriptsDirs,
            ...(args.vpk ? { vpk: resolveInput(args.vpk, ctx.config) } : {}),
            expectFinale: spec.kind === "last" || spec.kind === "single",
          },
          ctx,
        )) as {
          ok: boolean;
          type: number | null;
          scriptName: string | null;
          counts: { error: number; warning: number };
          findings: Array<{ rule: string }>;
        };
        result.finale = {
          ok: finale.ok,
          type: finale.type,
          scriptName: finale.scriptName,
          errors: finale.counts.error,
          warnings: finale.counts.warning,
          rules: finale.findings.map((f) => f.rule),
          contract: null,
        };
        if (!finale.ok) {
          hardStop("finale");
          results.push(result);
          continue;
        }
        if (spec.kind === "last" || spec.kind === "single") {
          // The contract adds what the script check cannot see: the FINALE/RESCUE_VEHICLE/
          // ESCAPE_ROUTE nav areas and the gas cans a Scavenge finale needs.
          const contractPath = result.shippingBsp ?? source;
          const contractNav =
            result.shippingNav && existsSync(result.shippingNav)
              ? result.shippingNav
              : undefined;
          const contract = checkFinaleContract(contractPath, {
            ...(contractNav ? { nav: contractNav } : {}),
          });
          result.finale.contract = {
            verdict: contract.verdict,
            finaleAreas: contract.finaleAreas,
            rescueAreas: contract.rescueAreas,
            escapeAreas: contract.escapeAreas,
            failures: contract.failures,
            warnings: contract.warnings,
          };
          if (contract.verdict === "fail") {
            result.finale.ok = false;
            hardStop("finale");
            results.push(result);
            continue;
          }
        }
      }

      if (stages.includes("trouble")) {
        const bsp = result.shippingBsp;
        if (!bsp) {
          throw new Error(`map ${map}: the trouble stage needs a bsp`);
        }
        stagesRun.push("trouble");
        const trouble = (await navTroubleReport.handler(
          {
            map,
            bsp,
            ...(result.shippingNav ? { nav: result.shippingNav } : {}),
            expected,
            addonsToHide: [],
            timeoutSeconds: args.troubleTimeoutSeconds,
            confirm: true,
          },
          ctx,
        )) as {
          verdict: string;
          failures: Array<{ name: string; areas: number | null }>;
          selectedAreas: number | null;
          selectedPoints: Array<[number, number, number]>;
          checks: Array<{ name: string }>;
        };
        result.trouble = {
          // `warn` is the incomplete-analysis case (the engine's async nav analysis reached
          // 0% and called the whole mesh orphan); the other checks are still valid and the
          // offline dump is the orphan oracle. It must not be a hard stop.
          ok: trouble.verdict === "pass" || trouble.verdict === "warn",
          verdict: trouble.verdict,
          failures: trouble.failures.map((f) => ({ name: f.name, areas: f.areas })),
          selectedAreas: trouble.selectedAreas,
          selectedPoints: trouble.selectedPoints,
        };
        if (!result.trouble.ok) {
          hardStop("trouble");
          results.push(result);
          continue;
        }
      }

      if (stages.includes("test")) {
        const bsp = result.shippingBsp;
        if (!bsp) {
          throw new Error(`map ${map}: the test stage needs a bsp`);
        }
        stagesRun.push("test");
        const defaultScripts = join(dirname(source), "..", "addon", "scripts", "vscripts");
        const scriptsDir = spec.scriptsDir
          ? resolveInput(spec.scriptsDir, ctx.config)
          : existsSync(defaultScripts)
            ? defaultScripts
            : undefined;
        const test = (await runMapTest.handler(
          {
            map,
            bsp,
            ...(result.shippingNav ? { nav: result.shippingNav } : {}),
            ...(scriptsDir ? { scriptsDir } : {}),
            waitFor: spec.waitFor ?? "Loading: [0-9]",
            markers: [],
            markerOrder: "ordered",
            schedule: [],
            console: true,
            via: "direct",
            timeoutSeconds: args.testTimeoutSeconds,
            extraArgs: [],
            addonsToHide: [],
            commands: spec.commands ?? [],
            screenshot: args.screenshot,
            confirm: true,
          },
          ctx,
        )) as {
          matched: boolean;
          reason: string;
          screenshotPath: string | null;
          logTail: string[];
          _image?: { data: string; mimeType: string };
        };
        const navErrors = test.logTail.filter((line) =>
          /NAV ERRORS|Map is unplayable|missing stringtable dictionary/i.test(line),
        );
        result.test = {
          ok: test.matched && navErrors.length === 0,
          matched: test.matched,
          reason: test.reason,
          screenshotPath: test.screenshotPath,
          navErrors,
        };
        if (!result.test.ok) {
          hardStop("test");
        }
      }

      results.push(result);
    }

    const transitions: Array<z.infer<typeof TRANSITION>> = [];
    if (stages.includes("transition")) {
      let ran = false;
      for (let index = 0; index + 1 < results.length; index += 1) {
        if (stopped && args.stopOnError) break;
        const from = results[index]!;
        const to = results[index + 1]!;
        if (!from.shippingBsp || !to.shippingBsp || !from.ok || !to.ok) continue;
        ran = true;
        const transition = (await checkTransitionTool.handler(
          {
            first: from.shippingBsp,
            next: to.shippingBsp,
            firstName: from.map,
            nextName: to.map,
          },
          ctx,
        )) as {
          ok: boolean;
          findings: Array<{ severity: string; rule: string; message: string }>;
        };
        transitions.push({
          from: from.map,
          to: to.map,
          ok: transition.ok,
          findings: transition.findings.map((f) => ({
            severity: f.severity,
            rule: f.rule,
            message: f.message,
          })),
        });
        if (!transition.ok) {
          from.ok = false;
          from.stoppedAt ??= "transition";
          if (args.stopOnError) stopped = true;
        }
      }
      if (ran) stagesRun.push("transition");
    }

    const ok =
      (campaign?.ok ?? true) &&
      !stopped &&
      results.length === args.maps.length &&
      results.every((r) => r.ok) &&
      transitions.every((t) => t.ok);
    return {
      ok,
      stopped,
      stagesRun: [...new Set(stagesRun)],
      campaign,
      maps: results,
      transitions,
      note:
        "The shipping BSP is the nav-generated one: the engine appends the string-table " +
        "dictionary at nav time, so the compile output and the tested map are not the same " +
        "file. `stoppedAt` names the first hard failure for each map; the remaining stages " +
        "for that map are reported as null, not as passes. `audit` is the offline content " +
        "check: item density against the chapter budget, displacement count, the four " +
        "atmosphere controllers and duplicated targetnames (a warning unless items are " +
        "dense). `finale.contract` is the nav-area side of the finale (FINALE / " +
        "RESCUE_VEHICLE / ESCAPE_ROUTE), checked when the .nav is available. " +
        "`transitions` checks every " +
        "chapter pair after the maps are built: the door is resolved by class near the " +
        "landmark, so an unnamed stock door passes.",
    };
  },
});

export const gateTools = [runCampaignGate];

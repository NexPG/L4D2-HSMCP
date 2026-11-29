/**
 * Game data files that are neither scripts nor manifests.
 *
 * A Workshop add-on can replace weapon stats, melee registration, infected populations,
 * dialogue response rules, horde music and mode convars purely by shipping a data file at
 * the stock path. These files have their own syntax and their own silent failure modes: a
 * population whose weights do not sum to 100, a melee script that is not in the manifest,
 * a `MusicAutoQueue` pointing at a sound that does not exist. `read_text_file` can open them
 * but cannot say whether the game will use them.
 */
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { parse } from "../../../formats/typescript/kv/parse.js";
import type { KvNode } from "../../../formats/typescript/kv/parse.js";
import { resolveInput } from "../../../core/typescript/tools/paths.js";

export type DataFamily =
  | "melee-manifest"
  | "melee-weapon"
  | "population"
  | "talker"
  | "level-sounds"
  | "gamemodes"
  | "game-sounds"
  | "weapon-data"
  | "color-correction";

export interface DataFinding {
  severity: "error" | "warning" | "info";
  rule: string;
  message: string;
}

const FINDING = z.object({
  severity: z.enum(["error", "warning", "info"]),
  rule: z.string(),
  message: z.string(),
});

/** Family from the in-add-on path, not from a caller-supplied guess. */
export function dataFamily(path: string): DataFamily | null {
  const p = path.replace(/\\/g, "/").toLowerCase();
  if (p.endsWith("melee_manifest.txt")) return "melee-manifest";
  if (p.includes("/scripts/melee/")) return "melee-weapon";
  if (/(^|\/)scripts\/population[^/]*\.txt$/.test(p)) return "population";
  if (p.includes("/scripts/talker/")) return "talker";
  if (/_level_sounds\.txt$/.test(p)) return "level-sounds";
  if (p.endsWith("/scripts/gamemodes.txt")) return "gamemodes";
  if (/scripts\/game_sounds_[^/]*\.txt$/.test(p)) return "game-sounds";
  if (/scripts\/weapon_[^/]*\.txt$/.test(p)) return "weapon-data";
  if (/materials\/correction\/[^/]+\.raw$/.test(p)) return "color-correction";
  return null;
}

function blockNamed(nodes: readonly KvNode[], name: string): Extract<KvNode, { kind: "block" }> | null {
  for (const node of nodes) {
    if (node.kind === "block" && node.name.toLowerCase() === name.toLowerCase()) return node;
  }
  return null;
}

function pairs(node: Extract<KvNode, { kind: "block" }>): Map<string, string> {
  const out = new Map<string, string>();
  for (const entry of node.entries) {
    if (entry.kind === "pair") out.set(entry.key.toLowerCase(), entry.value);
  }
  return out;
}

/** Validates one data file; `root` is the add-on folder used to resolve relative references. */
export function checkGameData(path: string, root: string | null = null): {
  family: DataFamily | null;
  facts: Record<string, unknown>;
  findings: DataFinding[];
} {
  const family = dataFamily(path);
  const findings: DataFinding[] = [];
  const facts: Record<string, unknown> = { family };
  const add = (severity: DataFinding["severity"], rule: string, message: string): void => {
    findings.push({ severity, rule, message });
  };
  if (family === null) return { family, facts, findings };
  const source = readFileSync(path, "utf8");

  if (family === "talker") {
    // Response/Rule files are not KeyValues: `Response Name` / `Rule Name` with bare
    // criteria and `scene ... then orator ...` lines. A line-based read is the honest tool.
    // A `Response Name` followed by `{` defines a response; the same words on their own
    // line inside a Rule block are a reference. Counting both as definitions hid dangling
    // references in real talker files.
    const responses = [...source.matchAll(/^\s*Response\s+([A-Za-z_]\w*)[ \t]*\r?\n[ \t]*\{/gim)].map((m) => m[1]!);
    const rules = [...source.matchAll(/^\s*Rule\s+([A-Za-z_]\w*)/gim)].map((m) => m[1]!);
    const ruleTargets = [...source.matchAll(/^\s*Response\s+([A-Za-z_]\w*)[ \t]*$/gim)].map((m) => m[1]!);
    facts.responses = responses.length;
    facts.rules = rules.length;
    if (rules.length === 0 && responses.length === 0) {
      add("error", "talker-empty", "no Response or Rule blocks found; the file will change nothing");
    }
    if (rules.length > 0 && responses.length === 0) {
      add("warning", "talker-no-response", "Rule blocks exist but no Response blocks are defined");
    }
    for (const name of ruleTargets) {
      if (!responses.includes(name)) add("warning", "talker-unresolved-response", `a Rule points at Response ${name}, which is not defined`);
    }
    return { family, facts, findings };
  }

  if (family === "color-correction") {
    const bytes = readFileSync(path);
    facts.bytes = bytes.length;
    facts.pairedPwl = false;
    // 16^3 look-up table x 3 channels x one byte. Valve's own correction files and every
    // shipped correction add-on use this size; a mismatch makes the engine ignore the LUT.
    if (bytes.length !== 98304) {
      add("error", "color-correction-size", `${basename(path)} is ${bytes.length} bytes; L4D2 correction LUTs are 98304`);
    }
    if (!/\.pwl\.raw$/i.test(path) && root) {
      const paired = path.replace(/\.raw$/i, ".pwl.raw");
      facts.pairedPwl = existsSync(paired);
      if (!facts.pairedPwl) {
        add("warning", "color-correction-pair", `${basename(path)} has no ${basename(paired)} companion; shipped corrections come in pairs`);
      }
    }
    return { family, facts, findings };
  }

  let nodes: KvNode[];
  try {
    nodes = parse(source);
  } catch (error) {
    add("error", "data-parse", `${basename(path)} does not parse as KeyValues: ${(error as Error).message}`);
    return { family, facts, findings };
  }

  if (family === "melee-manifest") {
    const block = blockNamed(nodes, "melee_manifest");
    if (!block) add("error", "melee-manifest-root", "expected a melee_manifest block");
    else {
      const files = block.entries.filter((e): e is Extract<KvNode, { kind: "pair" }> => e.kind === "pair" && e.key.toLowerCase() === "file").map((e) => e.value);
      facts.files = files;
      if (files.length === 0) add("error", "melee-manifest-empty", "no `file` entries; no melee weapon is registered");
      for (const file of files) {
        const target = join(root ?? "", file.replace(/\\/g, "/"));
        if (root && !existsSync(target)) add("error", "melee-manifest-missing", `${file} is not in the add-on folder`);
        if (!file.replace(/\\/g, "/").startsWith("scripts/melee/")) add("warning", "melee-manifest-path", `${file} is not under scripts/melee/`);
      }
    }
  } else if (family === "melee-weapon") {
    const block = nodes.find((n) => n.kind === "block");
    facts.weapon = block?.kind === "block" ? block.name : null;
    if (!block || block.kind !== "block") add("error", "melee-weapon-root", "expected a named melee weapon block");
    else {
      const params = pairs(block);
      if (!params.has("damage") && !params.has("range")) add("warning", "melee-weapon-params", "the weapon block has no damage or range");
    }
  } else if (family === "population") {
    const rootBlock = nodes.find((n) => n.kind === "block");
    if (!rootBlock || rootBlock.kind !== "block") add("error", "population-root", "expected a Population block");
    else {
      const groups = rootBlock.entries.filter((e): e is Extract<KvNode, { kind: "block" }> => e.kind === "block");
      facts.groups = groups.length;
      for (const group of groups) {
        let total = 0;
        for (const entry of group.entries) {
          if (entry.kind !== "pair") continue;
          const value = Number(entry.value);
          if (!Number.isFinite(value)) {
            add("error", "population-weight", `${group.name}/${entry.key} has a non-numeric weight`);
            continue;
          }
          total += value;
          if (/\.mdl$/i.test(entry.key) || entry.key.includes("/") || entry.key.includes("\\")) {
            add("warning", "population-model-name", `${group.name}/${entry.key} should be a model name without .mdl or a directory`);
          }
        }
        if (total <= 0) {
          add("error", "population-sum", `${group.name} has no positive weights; the engine has nothing to choose from`);
        } else if (Math.abs(total - 100) > 0.001) {
          // The keyvalues comment says percentages add to 100, but stock population files
          // total 76 or 105 and the engine normalises them. A wrong warning here would fail
          // a valid campaign, so this is information only.
          add("info", "population-sum", `${group.name} weights total ${total}; the engine normalises relative weights`);
        }
      }
    }
  } else if (family === "level-sounds") {
    const events = nodes.filter((n): n is Extract<KvNode, { kind: "block" }> => n.kind === "block");
    facts.events = events.length;
    if (events.length === 0) add("error", "level-sounds-empty", "no sound events defined");
    for (const event of events) {
      const params = pairs(event);
      const data = event.entries.find((e): e is Extract<KvNode, { kind: "block" }> => e.kind === "block" && e.name.toLowerCase() === "gamedata");
      const music = data ? pairs(data) : new Map<string, string>();
      if (!music.has("musictrack") && !params.has("wave") && !params.has("rndwave")) {
        add("warning", "level-sounds-no-wave", `${event.name} has neither a GameData music track nor a wave`);
      }
      if (params.has("channel") && !/^CHAN_/.test(params.get("channel")!)) {
        add("warning", "level-sounds-channel", `${event.name} has channel ${params.get("channel")}, expected a CHAN_* name`);
      }
    }
  } else if (family === "gamemodes") {
    const root = nodes.find((n): n is Extract<KvNode, { kind: "block" }> => n.kind === "block");
    const modes = root
      ? root.entries.filter((n): n is Extract<KvNode, { kind: "block" }> => n.kind === "block")
      : [];
    facts.modes = modes.length;
    let convars = 0;
    for (const mode of modes) {
      const block = mode.entries.find((e): e is Extract<KvNode, { kind: "block" }> => e.kind === "block" && e.name.toLowerCase() === "convar");
      if (!block) continue;
      convars += block.entries.length;
      for (const entry of block.entries) {
        if (entry.kind === "pair" && !Number.isFinite(Number(entry.value))) {
          add("warning", "gamemode-convar", `${mode.name}.${entry.key} is ${entry.value}, not a number`);
        }
      }
    }
    facts.convars = convars;
  } else if (family === "game-sounds") {
    const events = nodes.filter((n): n is Extract<KvNode, { kind: "block" }> => n.kind === "block");
    facts.events = events.length;
    if (events.length === 0) add("warning", "game-sounds-empty", "no sound events defined");
  } else if (family === "weapon-data") {
    const block = nodes.find((n) => n.kind === "block");
    if (!block || block.kind !== "block") add("error", "weapon-data-root", "expected a WeaponData block");
    else {
      const params = pairs(block);
      facts.parameters = params.size;
      for (const key of ["damage", "bullets", "cyclertime", "clipsize", "range"]) {
        const value = params.get(key);
        if (value !== undefined && !Number.isFinite(Number(value))) {
          add("warning", "weapon-data-number", `${key} is ${value}, not a number`);
        }
      }
    }
  }

  return { family, facts, findings };
}

export const checkGameDataTool = defineTool({
  name: "check_game_data_file",
  description:
    "Validates one L4D2 game data file by its path: melee registration and manifest, infected " +
    "population weights, talker response rules, per-map level sounds, gamemodes convar blocks, " +
    "game soundscripts, weapon scripts and materials/correction LUTs. These ship at stock paths and are read by the engine " +
    "without scripts; their failures are silent. Read-only, no game launch.",
  realm: "map",
  inputSchema: {
    path: z.string().describe("Path to the data file, absolute or relative to the repo root."),
    root: z
      .string()
      .optional()
      .describe("Add-on staging folder used to resolve referenced files, when different from the file's folder."),
  },
  outputSchema: {
    path: z.string(),
    family: z.string().nullable(),
    facts: z.record(z.unknown()),
    findings: z.array(FINDING),
    overall: z.enum(["pass", "warn", "fail"]),
  },
  handler: (args, ctx) => {
    const path = resolveInput(args.path, ctx.config);
    if (!existsSync(path)) throw new Error(`${path} does not exist`);
    const root = args.root !== undefined ? resolveInput(args.root, ctx.config) : join(path, "..", "..");
    const report = checkGameData(path, root);
    return {
      path,
      family: report.family,
      facts: report.facts,
      findings: report.findings,
      overall: report.findings.some((f) => f.severity === "error")
        ? ("fail" as const)
        : report.findings.some((f) => f.severity === "warning")
          ? ("warn" as const)
          : ("pass" as const),
    };
  },
});

export const gameDataTools = [checkGameDataTool];

/**
 * Addon validation. The packer proves the archive matches the folder; this proves the folder
 * is an addon the game can use. It is deliberately a warning-heavy check: a missing referenced
 * file may be stock content, and a script warning is not a compile error. Errors are the things
 * that make the addon disappear from the menu or fail to load.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { checkNut } from "../../../scripts/typescript/vscript/check.js";
import { resolveInput } from "../../../core/typescript/tools/paths.js";
import { parse } from "../../../formats/typescript/kv/parse.js";
import type { KvNode } from "../../../formats/typescript/kv/parse.js";
import { readNav } from "../../../maps/typescript/tools/compile.js";
import { checkGameData, dataFamily } from "./gamedata.js";

const FINDING = z.object({
  severity: z.enum(["error", "warning", "info"]),
  rule: z.string(),
  message: z.string(),
  file: z.string().optional(),
});

function walk(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
}

function findBlock(nodes: readonly KvNode[], name: string): Extract<KvNode, { kind: "block" }> | null {
  for (const node of nodes) {
    if (node.kind === "block" && node.name.toLowerCase() === name.toLowerCase()) return node;
  }
  return null;
}

function keyvalues(file: string): Record<string, string> {
  const block = findBlock(parse(readFileSync(file, "utf8")), "addoninfo");
  if (!block) throw new Error("no addoninfo block");
  return Object.fromEntries(
    block.entries
      .filter((node): node is Extract<KvNode, { kind: "pair" }> => node.kind === "pair")
      .map((pair) => [pair.key.toLowerCase(), pair.value]),
  );
}

/**
 * Which `addonContent_*` flag a file implies.
 *
 * The keys are lower-case because `addoninfo.txt` keys are case-insensitive once parsed, and
 * these are the flags L4D2's add-on browser actually groups by.
 */
const CONTENT_CATEGORIES: Array<{ flag: string; what: string; test: RegExp }> = [
  { flag: "addoncontent_campaign", what: "a mission file", test: /^missions\/.+\.txt$/ },
  { flag: "addoncontent_map", what: "a map", test: /^maps\/.+\.bsp$/ },
  { flag: "addoncontent_model", what: "a model", test: /^models\/.+\.mdl$/ },
  {
    flag: "addoncontent_material",
    what: "a material or texture",
    test: /^materials\/.+\.(vmt|vtf)$/,
  },
  { flag: "addoncontent_sound", what: "a sound", test: /^sound\/.+\.(wav|mp3|ogg)$/ },
  { flag: "addoncontent_particle", what: "a particle system", test: /^particles\/.+\.pcf$/ },
  { flag: "addoncontent_script", what: "a VScript", test: /^scripts\/vscripts\/.+\.nut$/ },
];

export const validateAddonTool = defineTool({
  name: "validate_addon",
  description:
    "Checks an addon staging folder before it is packed: addoninfo.txt parses and names the " +
    "game; every `.nut` under scripts/vscripts is read as Squirrel; the three content " +
    "manifests reference files that exist in the folder or are stock; and a closecaption file " +
    "is UTF-16LE. Errors are the failures that hide an addon from the menu or stop a script; " +
    "missing referenced files and script warnings are warnings. A bundled .nav is also checked " +
    "against its .bsp sibling by default: a published campaign can ship three stale meshes " +
    "with no compiler error. Reads only; does not pack.",
  realm: "map",
  inputSchema: {
    dir: z.string().describe("Addon staging folder, absolute or relative to the repo root."),
    /** Also check bundled .nav meshes against their .bsp siblings. */
    navFreshness: z
      .boolean()
      .default(true)
      .describe("Report a bundled .nav whose saved BSP size differs from the shipped .bsp."),
  },
  outputSchema: {
    dir: z.string(),
    overall: z.enum(["pass", "warn", "fail"]),
    findings: z.array(FINDING),
    counts: z.object({ error: z.number(), warning: z.number(), info: z.number() }),
    checked: z.object({
      files: z.number(),
      scripts: z.number(),
      manifests: z.number(),
      addoninfo: z.boolean(),
    }),
  },
  handler: (args, ctx) => {
    const dir = resolveInput(args.dir, ctx.config);
    if (!existsSync(dir) || !statSync(dir).isDirectory()) {
      throw new Error(`${dir} is not an existing directory`);
    }
    const findings: Array<z.infer<typeof FINDING>> = [];
    const files: string[] = [];
    walk(dir, files);
    let scripts = 0;
    let manifests = 0;
    let addoninfo = false;
    let info: Record<string, string> | null = null;

    const infoPath = join(dir, "addoninfo.txt");
    if (!existsSync(infoPath)) {
      findings.push({
        severity: "error",
        rule: "addoninfo-missing",
        message: "no addoninfo.txt; the game menu has no title, author or tag for this addon",
        file: relative(dir, infoPath).replace(/\\/g, "/"),
      });
    } else {
      addoninfo = true;
      try {
        info = keyvalues(infoPath);
        if (!info["addontitle"]) {
          findings.push({
            severity: "error",
            rule: "addoninfo-title",
            message: "addoninfo.txt has no addonTitle",
            file: "addoninfo.txt",
          });
        }
        const appId = info["addonsteamappid"];
        if (appId === undefined) {
          findings.push({
            severity: "warning",
            rule: "addoninfo-appid",
            message: "addoninfo.txt has no addonSteamAppID; 550 is the L4D2 id",
            file: "addoninfo.txt",
          });
        } else if (appId !== "550") {
          findings.push({
            severity: "warning",
            rule: "addoninfo-appid",
            message: `addonSteamAppID is ${appId}, not 550`,
            file: "addoninfo.txt",
          });
        }
        if (!info["addonaicredit"]) {
          findings.push({
            severity: "info",
            rule: "addoninfo-ai-credit",
            message:
              "no addonAICredit entry; add `Created by AI via L4D2-HSMCP <version>` when " +
              "this addon was generated by the toolkit",
            file: "addoninfo.txt",
          });
        }
      } catch (error) {
        findings.push({
          severity: "error",
          rule: "addoninfo-parse",
          message: `addoninfo.txt does not parse as KeyValues: ${(error as Error).message}`,
          file: "addoninfo.txt",
        });
      }
    }

    for (const file of files) {
      if (!file.toLowerCase().endsWith(".nut")) continue;
      scripts += 1;
      const report = checkNut(readFileSync(file, "utf8"), file);
      for (const diagnostic of report.diagnostics) {
        if (diagnostic.severity === "info") continue;
        findings.push({
          severity: diagnostic.severity,
          rule: `nut-${diagnostic.rule}`,
          message: diagnostic.message,
          file: relative(dir, file).replace(/\\/g, "/"),
        });
      }
    }

    const manifestPaths = [
      "particles/particles_manifest.txt",
      "scripts/game_sounds_manifest.txt",
      "scripts/soundscapes_manifest.txt",
    ];
    for (const manifest of manifestPaths) {
      const path = join(dir, manifest);
      if (!existsSync(path)) continue;
      manifests += 1;
      try {
        const nodes = parse(readFileSync(path, "utf8"));
        const block =
          findBlock(
            nodes,
            manifest.includes("particles")
              ? "particles_manifest"
              : manifest.includes("game_sounds")
                ? "game_sounds_manifest"
                : "soundscaples_manifest",
          ) ?? findBlock(nodes, "soundscapes_manifest");
        if (!block) {
          findings.push({
            severity: "warning",
            rule: "manifest-block",
            message: `${manifest} has no manifest block`,
            file: manifest,
          });
          continue;
        }
        for (const entry of block.entries) {
          if (entry.kind !== "pair") continue;
          const value = entry.value.replace(/^!/, "").replace(/\\/g, "/");
          if (!/\.(pcf|txt)$/i.test(value)) continue;
          if (!existsSync(join(dir, value))) {
            findings.push({
              severity: "warning",
              rule: "manifest-missing-file",
              message: `${manifest} lists ${value}, which is not in this addon (it may be stock)`,
              file: manifest,
            });
          }
        }
      } catch (error) {
        findings.push({
          severity: "warning",
          rule: "manifest-parse",
          message: `${manifest} does not parse: ${(error as Error).message}`,
          file: manifest,
        });
      }
    }

    const caption = join(dir, "resource/closecaption_english.txt");    if (existsSync(caption)) {
      const bytes = readFileSync(caption);
      if (!(bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe)) {
        findings.push({
          severity: "warning",
          rule: "closecaption-encoding",
          message:
            "resource/closecaption_english.txt is not UTF-16LE with a BOM; the engine reads " +
            "Close Caption that way",
          file: "resource/closecaption_english.txt",
        });
      }
    }

    // The add-on browser groups an add-on by its `addonContent_*` flags, not by what is inside
    // it. A model pack with no `addonContent_Model` installs and works, and is still listed as
    // an add-on with no category -- a support question, not a crash a mapper can see.
    const relativeFiles = files.map((file) => relative(dir, file).replace(/\\/g, "/").toLowerCase());
    const categories = CONTENT_CATEGORIES.filter((category) =>
      relativeFiles.some((file) => category.test.test(file)),
    );
    for (const category of categories) {
      if (info === null || !info[category.flag] || info[category.flag] === "0") {
        findings.push({
          severity: "warning",
          rule: "addon-content-flag",
          message:
            `this add-on ships ${category.what} but \`${category.flag}\` is not set; the ` +
            "add-on browser lists it without that category",
          file: "addoninfo.txt",
        });
      }
    }
    if (args.navFreshness !== false) {
      for (const file of files) {
        if (!file.toLowerCase().endsWith(".nav")) continue;
        const reported = readNav.handler({ path: file }, ctx) as {
          verdict: string;
          savedBspSize: number;
          actualBspSize: number | null;
        };
        const name = relative(dir, file).replace(/\\/g, "/");
        if (reported.verdict === "stale") {
          findings.push({
            severity: "error",
            rule: "nav-stale",
            message:
              `${name} was saved against a ${reported.savedBspSize}-byte BSP but the shipped ` +
              `map is ${reported.actualBspSize ?? "unknown"} bytes; the engine will ignore the mesh`,
            file: name,
          });
        } else if (reported.verdict === "unknown") {
          findings.push({
            severity: "info",
            rule: "nav-unverified",
            message: `${name} has no .bsp beside it, so its freshness cannot be checked`,
            file: name,
          });
        }
      }
    }

    for (const file of files) {
      const relativePath = relative(dir, file).replace(/\\/g, "/");
      if (dataFamily(relativePath) === null) continue;
      try {
        const report = checkGameData(file, dir);
        for (const finding of report.findings) {
          findings.push({
            severity: finding.severity,
            rule: `data-${finding.rule}`,
            message: finding.message,
            file: relativePath,
          });
        }
      } catch (error) {
        findings.push({
          severity: "error",
          rule: "data-read",
          message: `${relativePath} could not be checked: ${(error as Error).message}`,
          file: relativePath,
        });
      }
    }

    const mapsPresent = relativeFiles.filter((file) => /^maps\/.+\.bsp$/.test(file));
    const missionPresent = relativeFiles.some((file) => /^missions\/.+\.txt$/.test(file));
    if (mapsPresent.length > 0 && !missionPresent) {
      findings.push({
        severity: "info",
        rule: "addon-single-map",
        message:
          `${mapsPresent.length} map(s) and no missions/ file: this is a single-map add-on, ` +
          "not a campaign. That is supported; use addonContent_Map so the browser groups it",
        file: "addoninfo.txt",
      });
    }

    const counts = {
      error: findings.filter((finding) => finding.severity === "error").length,
      warning: findings.filter((finding) => finding.severity === "warning").length,
      info: findings.filter((finding) => finding.severity === "info").length,
    };
    return {
      dir,
      overall: counts.error > 0 ? ("fail" as const) : counts.warning > 0 ? ("warn" as const) : ("pass" as const),
      findings,
      counts,
      checked: { files: files.length, scripts, manifests, addoninfo },
    };
  },
});

export const addonCheckTools = [validateAddonTool];

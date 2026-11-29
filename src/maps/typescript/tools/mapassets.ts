/**
 * `check_map_assets`: one ordered answer to "did I miss any asset in this map?".
 *
 * A finished map has several independent audits -- dependency resolution, static-prop
 * collision, source lint -- and each speaks a different vocabulary. An agent that runs only
 * one of them ships a map with a purple checkerboard or a ghost prop. This tool calls those
 * same readers (no second parser) and returns one ranked list of findings with the fix tool
 * for each, so nothing is left for the agent to remember.
 */
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { gameBlock, gameFor } from "../../../core/typescript/games/resolve.js";
import {
  GAME,
  GAME_BLOCK,
  resolveInput,
  resolveVmfInput,
} from "../../../core/typescript/tools/paths.js";
import { readMapDependenciesTool } from "./deps.js";
import { readStaticProps } from "./measure.js";
import { readVmfLint } from "./vmf.js";

const FINDING = z.object({
  severity: z.enum(["error", "warning", "info"]),
  rule: z.string(),
  message: z.string(),
  fix: z.string().describe("The tool or action that resolves this finding."),
});

type Report = Record<string, unknown>;
type Row = Record<string, unknown>;

const text = (row: Row, key: string): string =>
  typeof row[key] === "string" ? (row[key] as string) : "<unknown>";
const number = (report: Report, key: string): number =>
  typeof report[key] === "number" ? (report[key] as number) : 0;
const rows = (report: Report, key: string): Row[] =>
  Array.isArray(report[key]) ? (report[key] as Row[]) : [];

/** Pure combination of the three reader results, exported so the ranking can be tested. */
export function mapAssetFindings(
  deps: Report,
  props: Report,
  lint: Report | null,
): Array<z.infer<typeof FINDING>> {
  const out: Array<z.infer<typeof FINDING>> = [];
  for (const missing of rows(deps, "missing")) {
    out.push({
      severity: "error",
      rule: "asset-missing",
      message: `${text(missing, "kind")} ${text(missing, "path")} is referenced by ${text(missing, "referencedBy")} but not installed`,
      fix: "name an installed asset from read_game_content, or ship this file in the addon VPK",
    });
  }
  for (const loose of rows(deps, "loose")) {
    out.push({
      severity: "warning",
      rule: "asset-loose",
      message: `${text(loose, "path")} resolves only from a loose file on this disk`,
      fix: "run_vpk_pack with auto: true so the player receives it too",
    });
  }
  for (const prop of rows(props, "missingPhysics")) {
    if (prop.decorative === true) continue;
    // Only the VMF knows spawnflags 2. Without it, foliage and gore props on stock maps
    // look like solid walls; call that a warning, not a false hard failure.
    const proven = prop.decorative === false;
    out.push({
      severity: proven ? "error" : "warning",
      rule: "prop-missing-physics",
      message: `${text(prop, "model")} has no .phy (${String(prop.instances ?? 0)} instance(s))${
        proven ? " and is not decoration" : "; no VMF supplied to prove it is solid"
      }`,
      fix: "give it a clip brush, or use write_prop with collision: clip/hull",
    });
  }
  for (const prop of rows(props, "nonSolidModels")) {
    if (prop.decorative === true) continue;
    const proven = prop.decorative === false;
    out.push({
      severity: proven ? "error" : "warning",
      rule: "prop-zero-solidity",
      message: `${text(prop, "model")} compiled with solidity 0 (${String(prop.instances ?? 0)} instance(s))${
        proven ? "" : "; no VMF supplied to prove it is solid"
      }`,
      fix: "write solid 6 with write_prop or edit_vmf; an omitted solid key compiles to 0",
    });
  }
  if (lint !== null) {
    for (const finding of rows(lint, "findings")) {
      const severity = finding.severity;
      if (severity !== "error" && severity !== "warning") continue;
      out.push({
        severity,
        rule: `lint:${text(finding, "rule")}`,
        message: text(finding, "message"),
        fix: "read_vmf_lint names the entity/solid; edit_vmf or the matching writer resolves it",
      });
    }
  }
  const order: Record<string, number> = { error: 0, warning: 1, info: 2 };
  return out.sort((a, b) => order[a.severity]! - order[b.severity]! || a.rule.localeCompare(b.rule));
}

export const checkMapAssetsTool = defineTool({
  name: "check_map_assets",
  description:
    "Orchestrates the three asset audits of a finished map into one ranked fix list: " +
    "read_map_dependencies (missing or game-loose materials/models/textures), read_static_props " +
    "(.phy, solid 6, decoration) and, with a VMF, read_vmf_lint. Each finding names the tool " +
    "that resolves it; the result is a checklist, not three separate reports to reconcile. " +
    "Read-only. Needs the Python sidecar for the dependency and prop readers.",
  realm: "map",
  inputSchema: {
    bsp: z.string().describe("Compiled .bsp to audit."),
    vmf: z.string().optional().describe("Source .vmf, for prop decoration flags and lint."),
    game: GAME,
    limit: z.number().int().min(1).max(500).default(100).describe("Cap on returned findings."),
  },
  outputSchema: {
    game: GAME_BLOCK,
    bsp: z.string(),
    vmf: z.string().nullable(),
    summary: z.object({
      errors: z.number(),
      warnings: z.number(),
      models: z.number(),
      missingAssets: z.number(),
      looseAssets: z.number(),
      missingPhysicsSolid: z.number(),
      nonSolidNonDecorative: z.number(),
    }),
    findings: z.array(FINDING),
    truncated: z.boolean(),
    nextStep: z.string(),
    note: z.string(),
  },
  handler: async (args, ctx) => {
    const { game, from } = gameFor(ctx.config, args.game);
    // The VMF argument goes through the shared refusal: #97 says a compiled map handed to a
    // `.vmf` reader must be named at the door, not read whole and failed in the KV lexer.
    const vmf = args.vmf === undefined ? null : resolveVmfInput(args.vmf, ctx.config);
    if (!args.bsp) throw new Error("`bsp` is required: the compiled .bsp to audit");
    const bsp = resolveInput(args.bsp, ctx.config);

    const deps = (await readMapDependenciesTool.handler(
      { path: bsp, limit: 500 } as never,
      ctx,
    )) as unknown as Report;
    const props = (await readStaticProps.handler(
      { path: bsp, ...(vmf === null ? {} : { vmf }), limit: 500 } as never,
      ctx,
    )) as unknown as Report;
    const lint =
      vmf === null
        ? null
        : ((await readVmfLint.handler({ path: vmf, limit: 500 } as never, ctx)) as unknown as Report);

    const all = mapAssetFindings(deps, props, lint);
    const findings = all.slice(0, args.limit ?? 100);
    const summary = {
      errors: all.filter((finding) => finding.severity === "error").length,
      warnings: all.filter((finding) => finding.severity === "warning").length,
      models: number(deps, "modelCount"),
      missingAssets: number(deps, "missingCount"),
      looseAssets: number(deps, "looseCount"),
      missingPhysicsSolid: number(props, "missingPhysicsSolidCount"),
      nonSolidNonDecorative: number(props, "nonSolidNonDecorativeInstances"),
    };
    return {
      game: gameBlock(game, from),
      bsp,
      vmf,
      summary,
      findings,
      truncated: findings.length < all.length,
      nextStep:
        summary.errors > 0
          ? "fix every error here, recompile, then run this tool again"
          : "run run_campaign_gate for nav, contracts and the live map test",
      note:
        "Missing assets are a checkerboard on a player's machine; loose assets work only on " +
        "this disk. A prop without .phy or with solidity 0 is a wall the player walks through. " +
        "This tool does not judge geometry, nav flow or finale wiring.",
    };
  },
});

export const mapAssetTools = [checkMapAssetsTool];

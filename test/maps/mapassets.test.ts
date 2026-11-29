/**
 * The asset orchestrator must turn three different reader vocabularies into one ranked fix
 * list, and must not call decoration a collision failure. The pure ranking is tested with
 * fixtures; one stock map proves the handler wiring.
 */
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { checkMapAssetsTool, mapAssetFindings } from "../../src/maps/typescript/tools/mapassets.js";
import { config, ctx as sharedCtx, has } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;

describe("mapAssetFindings", () => {
  it("ranks errors before warnings and names the fix for each", () => {
    const findings = mapAssetFindings(
      {
        modelCount: 3,
        missingCount: 1,
        looseCount: 1,
        missing: [{ kind: "material", path: "materials/brick/bad.vmt", referencedBy: "worldspawn" }],
        loose: [{ path: "materials/brick/local.vmt", diskPath: "D:/local" }],
      },
      {
        missingPhysicsSolidCount: 1,
        nonSolidNonDecorativeInstances: 1,
        missingPhysics: [
          { model: "models/props_a.mdl", instances: 2, decorative: false },
          { model: "models/grass.mdl", instances: 9, decorative: true },
        ],
        nonSolidModels: [{ model: "models/props_b.mdl", instances: 3, decorative: false }],
      },
      {
        findings: [
          { severity: "error", rule: "prop-static-not-static-prop", message: "bad static prop" },
          { severity: "info", rule: "note", message: "ignored" },
        ],
      },
    );
    expect(findings.map((f) => f.rule)).toEqual([
      "asset-missing",
      "lint:prop-static-not-static-prop",
      "prop-missing-physics",
      "prop-zero-solidity",
      "asset-loose",
    ]);
    expect(findings[0]!.fix).toContain("read_game_content");
    expect(findings.every((f) => f.fix.length > 0)).toBe(true);
    expect(JSON.stringify(findings)).not.toContain("grass.mdl");
  });
});

describe.skipIf(!has.gameContent || !has.sidecar)("check_map_assets on a stock map", () => {
  it("combines the real dependency and static-prop reports", async () => {
    const bsp = join(config.gameDir!, "maps", "c1m1_hotel.bsp");
    const result = (await checkMapAssetsTool.handler({ bsp } as never, ctx)) as unknown as {
      bsp: string;
      vmf: string | null;
      summary: { models: number; errors: number; warnings: number };
      findings: Array<{ rule: string; severity: string; fix: string }>;
      truncated: boolean;
      nextStep: string;
    };
    expect(result.bsp).toBe(bsp);
    expect(result.vmf).toBeNull();
    expect(result.summary.models).toBeGreaterThan(0);
    expect(Array.isArray(result.findings)).toBe(true);
    expect(result.nextStep.length).toBeGreaterThan(0);
    for (const finding of result.findings) expect(finding.fix.length).toBeGreaterThan(0);
  }, 180_000);
});

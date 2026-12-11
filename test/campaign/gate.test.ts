import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { existsSync } from "node:fs";
import { runCampaignGate, summarizeProps } from "../../src/campaigns/typescript/tools/gate.js";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { config, ctx as sharedCtx, has } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;

describe("the gate's props stage", () => {
  it("counts exactly the models it lists", () => {
    // The defect: two decorative models made the count 3 while the list held 1, so the gate
    // printed a non-zero count beside an empty-looking list.
    const r = summarizeProps({
      read: true,
      missingPhysics: [
        { model: "models/tree.mdl", instances: 4, decorative: true },
        { model: "models/grass.mdl", instances: 9, decorative: true },
        { model: "models/car.mdl", instances: 2, decorative: false },
      ],
    });
    expect(r.ok).toBe(false);
    expect(r.missingPhysicsCount).toBe(1);
    expect(r.missingPhysics).toEqual([{ model: "models/car.mdl", instances: 2 }]);
    expect(r.decorativePhysicsCount).toBe(2);
  });

  it("passes a map whose only physics-less props are decoration", () => {
    const r = summarizeProps({
      read: true,
      missingPhysics: [
        { model: "models/tree.mdl", instances: 4, decorative: true },
        { model: "models/grass.mdl", instances: 9, decorative: true },
      ],
    });
    expect(r.ok).toBe(true);
    expect(r.missingPhysicsCount).toBe(0);
    expect(r.missingPhysics).toEqual([]);
    expect(r.decorativePhysicsCount).toBe(2);
  });

  it("fails a map whose compiled props are solidity 0", () => {
    // The bug measured on Santa Monica: the VMF model check says every bench/car has a
    // `.phy`, but vbsp wrote solidity 0 because the `solid` key was absent.
    const r = summarizeProps({ read: true, nonSolidNonDecorativeInstances: 12 });
    expect(r.ok).toBe(false);
    expect(r.nonSolidInstances).toBe(12);
  });
});

describe.skipIf(!has.gameContent)("the gate's transition stage", () => {  it("passes a stock pair from its compiled BSPs", async () => {
    const maps = join(config.gameDir!, "maps");
    const first = join(maps, "c1m1_hotel.bsp");
    const second = join(maps, "c1m2_streets.bsp");
    if (!existsSync(first) || !existsSync(second)) return;
    const r = (await runCampaignGate.handler(
      {
        maps: [
          { name: "c1m1_hotel", kind: "first", bsp: first },
          { name: "c1m2_streets", kind: "last", bsp: second },
        ],
        stages: ["transition"],
        confirm: true,
      } as never,
      ctx,
    )) as unknown as {
      ok: boolean;
      transitions: Array<{ from: string; to: string; ok: boolean }>;
    };
    expect(r.ok).toBe(true);
    expect(r.transitions).toHaveLength(1);
    expect(r.transitions[0]).toMatchObject({
      from: "c1m1_hotel",
      to: "c1m2_streets",
      ok: true,
    });
  });
});

describe.skipIf(!has.gameContent)("the gate's audit stage", () => {
  it("reports the item layer, terrain, atmosphere and shared names of an official map", async () => {
    const bsp = join(config.gameDir!, "maps", "c2m1_highway.bsp");
    if (!existsSync(bsp)) return;
    const r = (await runCampaignGate.handler(
      {
        maps: [{ name: "c2m1_highway", kind: "first", bsp }],
        stages: ["audit"],
        confirm: true,
      } as never,
      ctx,
    )) as unknown as {
      ok: boolean;
      maps: Array<{
        audit: {
          ok: boolean;
          items: { total: number; random: number; status: string };
          terrain: { displacements: number };
          atmosphere: {
            fog: number;
            postprocess: number;
            tonemap: number;
            colourCorrection: number;
          };
          prefab: { duplicateTargetnames: number };
          assets: {
            errors: number;
            warnings: number;
            missingAssets: number;
            looseAssets: number;
            findings: Array<{ rule: string; fix: string }>;
          } | null;
          warnings: string[];
        } | null;
      }>;
    };
    expect(r.ok).toBe(true);
    const audit = r.maps[0]!.audit!;
    // Measured: c2m1_highway has 187 spawners, 60 of them the random layer.
    expect(audit.items.total).toBe(187);
    expect(audit.items.random).toBe(60);
    expect(audit.items.status).toBe("in-range");
    expect(audit.terrain.displacements).toBeGreaterThan(0);
    expect(audit.atmosphere.fog).toBeGreaterThan(0);
    expect(audit.atmosphere.colourCorrection).toBeGreaterThan(0);
    expect(audit.prefab.duplicateTargetnames).toBeGreaterThanOrEqual(0);
    // The asset sweep is inside the gate now; a map with asset errors cannot report ok.
    expect(audit.assets).not.toBeNull();
    expect(audit.assets!.errors).toBeGreaterThanOrEqual(0);
    expect(audit.assets!.findings.every((finding) => finding.fix.length > 0)).toBe(true);
  });
});

describe.skipIf(!has.gameContent)("the gate's anatomy stage", () => {
  it("passes an official chapter against the corpus minima", async () => {
    const bsp = join(config.gameDir!, "maps", "c1m1_hotel.bsp");
    if (!existsSync(bsp)) return;
    const r = (await runCampaignGate.handler(
      {
        maps: [{ name: "c1m1_hotel", kind: "first", bsp }],
        stages: ["anatomy"],
        confirm: true,
      } as never,
      ctx,
    )) as unknown as {
      ok: boolean;
      maps: Array<{
        anatomy: {
          ok: boolean;
          findings: Array<{ metric: string; value: number; minimum: number; message: string }>;
        } | null;
      }>;
    };
    expect(r.ok).toBe(true);
    expect(r.maps[0]!.anatomy).not.toBeNull();
    expect(r.maps[0]!.anatomy!.findings).toEqual([]);
  }, 120_000);
});

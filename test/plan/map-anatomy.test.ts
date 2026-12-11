/**
 * The anatomy tool reads a compiled chapter the way the study did.
 *
 * The point of the test is not a snapshot: it is that the numbers that were missing from the
 * survey are present on a real map — rooms, height bands, detail brushes, headroom and the
 * hidden margin beyond the playable nav.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mapAnatomyTool } from "../../src/plan/typescript/tools/mapanatomy.js";
import { config, has, ctx } from "../support/env.js";

const hotel = config.gameDir ? join(config.gameDir, "maps", "c1m1_hotel.bsp") : null;
const present = has.gameContent && hotel !== null && existsSync(hotel);

describe("read_map_anatomy", () => {
  it.skipIf(!present)("measures the hotel, not just its bounds", async () => {
    const report = (await mapAnatomyTool.handler({ path: hotel, samples: 400 } as never, ctx as never)) as {
      nav: { areas: number; bands: unknown[]; rooms: { count: number }; vertical: { upEdges: number } };
      headroom: { coveredPct: number };
      architecture: { detailBrushes: number; propStatic: number };
      world: { margin: Record<string, number> };
    };
    expect(report.nav.areas).toBeGreaterThan(1_000);
    expect(report.nav.bands.length).toBeGreaterThan(8);
    expect(report.nav.rooms.count).toBeGreaterThan(20);
    expect(report.nav.vertical.upEdges).toBeGreaterThan(0);
    expect(report.headroom.coveredPct).toBeGreaterThan(0);
    expect(report.architecture.detailBrushes).toBeGreaterThan(0);
    expect(report.architecture.propStatic).toBeGreaterThan(1_000);
    expect(report.world.margin.east).toBeGreaterThan(1_000);
  });

  it.skipIf(!present)("passes an official chapter against the corpus minima", async () => {
    const report = (await mapAnatomyTool.handler(
      { path: hotel, samples: 200, corpus: true } as never,
      ctx as never,
    )) as { corpus: { ok: boolean; findings: unknown[] } | null };
    expect(report.corpus).not.toBeNull();
    expect(report.corpus!.findings).toEqual([]);
    expect(report.corpus!.ok).toBe(true);
  });
});

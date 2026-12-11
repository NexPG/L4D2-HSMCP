/**
 * A heightfield from the plan grid.
 *
 * Each cell is two triangular prisms sharing a bottom, so the surface is exact at every corner
 * and the patch seals. The test checks the slope report and that every brush is valid; a
 * heightfield that leaks would make the terrain a hole in the hull.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { writeVmf } from "../../src/maps/typescript/tools/vmfedit.js";
import { writeTerrainProfileTool } from "../../src/maps/typescript/tools/terrainprofile.js";
import { checkVmfSolids } from "../../src/maps/typescript/vmf/solid.js";
import { ctx } from "../support/env.js";

const root = mkdtempSync(join(tmpdir(), "l4d2-terrain-profile-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("write_terrain_profile", () => {
  it("imports a grid, seals it and reports the slope", async () => {
    const path = join(root, "terrain.vmf");
    await writeVmf.handler({ path, skyname: "sky_l4d_rural02_hdr", gridSpacing: 64, confirm: true }, ctx as never);
    const result = (await writeTerrainProfileTool.handler(
      {
        path,
        origin: [0, 0],
        cols: 3,
        rows: 3,
        cell: 256,
        heights: [0, 32, 64, 32, 64, 96, 64, 96, 128],
        thickness: 64,
        confirm: true,
      } as never,
      ctx as never,
    )) as { solidIds: number[]; cells: number; maxSlopeDegrees: number; minHeight: number; maxHeight: number };
    expect(result.cells).toBe(4);
    expect(result.solidIds).toHaveLength(8);
    expect(result.minHeight).toBe(0);
    expect(result.maxHeight).toBe(128);
    expect(result.maxSlopeDegrees).toBeGreaterThan(0);
    const report = checkVmfSolids(path, readFileSync(path, "utf8"));
    expect(report.solids.every((solid) => solid.valid)).toBe(true);
  });
});

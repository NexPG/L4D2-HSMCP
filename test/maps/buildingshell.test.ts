/**
 * A storeyed shell in one call.
 *
 * The point is not the brush count: it is that the floors, the door lintel and the stair
 * opening exist as valid solids, so a design with a multi-storey building does not start with
 * an afternoon of hand-placed slabs.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { writeVmf } from "../../src/maps/typescript/tools/vmfedit.js";
import { writeBuildingShellTool } from "../../src/maps/typescript/tools/buildingshell.js";
import { checkVmfSolids } from "../../src/maps/typescript/vmf/solid.js";
import { ctx } from "../support/env.js";

const root = mkdtempSync(join(tmpdir(), "l4d2-building-shell-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("write_building_shell", () => {
  it("builds two storeys, a door lintel and a stair opening", async () => {
    const path = join(root, "shell.vmf");
    await writeVmf.handler({ path, skyname: "sky_l4d_rural02_hdr", gridSpacing: 64, confirm: true }, ctx as never);
    const result = (await writeBuildingShellTool.handler(
      {
        path,
        x: 0,
        y: 0,
        width: 512,
        depth: 512,
        baseZ: 0,
        floors: 2,
        floorHeight: 256,
        doors: [{ side: "south", floor: 1, offset: 0, width: 128, height: 112 }],
        windows: [{ side: "east", floor: 1, offset: 0, width: 96, height: 64, sill: 96 }],
        stairOpenings: [{ floor: 1, x: 0, y: 0, width: 128, depth: 128 }],
        confirm: true,
      } as never,
      ctx as never,
    )) as { solidIds: number[]; warnings: string[] };
    expect(result.solidIds.length).toBeGreaterThan(10);
    expect(result.warnings).toEqual([]);
    const report = checkVmfSolids(path, readFileSync(path, "utf8"));
    expect(report.solids.every((solid) => solid.valid)).toBe(true);
    // Four walls per storey minus the south door, plus the lintel, plus slabs and a roof.
    expect(report.solids.length).toBe(result.solidIds.length);
  });

  it("reads a door floor as a storey number, so F2 is the upper storey", async () => {
    const path = join(root, "shell-f2.vmf");
    await writeVmf.handler({ path, skyname: "sky_l4d_rural02_hdr", gridSpacing: 64, confirm: true }, ctx as never);
    const result = (await writeBuildingShellTool.handler(
      {
        path,
        x: 0,
        y: 0,
        width: 512,
        depth: 512,
        baseZ: 0,
        floors: 2,
        floorHeight: 256,
        doors: [{ side: "north", floor: 2, offset: 0, width: 128, height: 112 }],
        confirm: true,
      } as never,
      ctx as never,
    )) as { warnings: string[] };
    expect(result.warnings.filter((warning) => /above the roof/.test(warning))).toEqual([]);
  });
});

/**
 * The boundary is cheap, so it gets built.
 *
 * A chapter with no fog, no portals and no clip volumes reads as a box. This writes the whole
 * boundary from the plan's site.boundary: fog, the sky camera, portals/occluders, playerclip
 * and hurt volumes. The test proves the entities and the tool-textured brushes reach the file.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { writeVmf } from "../../src/maps/typescript/tools/vmfedit.js";
import { writeBoundaryTool } from "../../src/maps/typescript/tools/boundary.js";
import { checkVmfSolids } from "../../src/maps/typescript/vmf/solid.js";
import { ctx } from "../support/env.js";

const root = mkdtempSync(join(tmpdir(), "l4d2-boundary-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("write_boundary", () => {
  it("writes fog, a sky camera, clip and hurt volumes", async () => {
    const path = join(root, "boundary.vmf");
    await writeVmf.handler({ path, skyname: "sky_l4d_rural02_hdr", gridSpacing: 64, confirm: true }, ctx as never);
    const result = (await writeBoundaryTool.handler(
      {
        path,
        device: "fog-doors",
        fog: { start: 1, end: 500, farz: 2000, color: "0 0 0" },
        skyCamera: { origin: [0, 0, -1008], scale: 32 },
        clip: [{ mins: [-512, -16, -64], maxs: [512, 16, 0] }],
        hurt: [{ mins: [-512, -64, -64], maxs: [512, -16, 0], damage: 20 }],
        confirm: true,
      } as never,
      ctx as never,
    )) as {
      fogId: number | null;
      skyCameraId: number | null;
      clipSolids: number;
      hurtIds: number[];
      warnings: string[];
    };
    expect(result.fogId).not.toBeNull();
    expect(result.skyCameraId).not.toBeNull();
    expect(result.clipSolids).toBe(1);
    expect(result.hurtIds).toHaveLength(1);
    const source = readFileSync(path, "utf8");
    expect(source).toContain("env_fog_controller");
    expect(source).toContain("sky_camera");
    expect(source).toContain("trigger_hurt");
    expect(source).toContain("TOOLS/TOOLSPLAYERCLIP");
    expect(checkVmfSolids(path, source).solids.every((solid) => solid.valid)).toBe(true);
  });
});

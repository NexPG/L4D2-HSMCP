/**
 * A heightfield from the plan's `terrain.heights`.
 *
 * The plan carries a coarse height grid (cell 128–512). `write_vmf_terrain` builds one displaced
 * patch with a slope or a profile; it cannot import an arbitrary grid. This writes each cell as
 * two triangular prisms sharing a flat bottom, so the surface is exact at every grid corner and
 * the patch is watertight: a displacement would be smoother, and the build pass can still
 * displace or sculpt on top, but a heightfield that leaks is worse than a faceted one that does
 * not.
 *
 * A cell whose corner slope is steeper than 45 degrees is reported: nav will not cross it, and
 * the plan should have made it a cliff or a stair, not terrain.
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { writeGuarded } from "../../../core/typescript/fs/write.js";
import { BACKUP, BACKUP_PATH, CONFIRM, DRY_RUN, resolveVmfInput } from "../../../core/typescript/tools/paths.js";
import { insertSolids } from "../vmf/build.js";
import type { FaceInfo, SolidSpec } from "../vmf/build.js";

const VEC2 = z.tuple([z.number(), z.number()]);
const FACING = Math.SQRT1_2;
type Vec3 = [number, number, number];

const prism = (a: Vec3, b: Vec3, c: Vec3, bottom: number): SolidSpec => {
  const below = (p: Vec3): Vec3 => [p[0], p[1], bottom];
  const ba = below(a);
  const bb = below(b);
  const bc = below(c);
  return {
    shape: "convex",
    faces: [
      [a, b, c],
      [ba, bb, bc],
      [a, b, bb, ba],
      [b, c, bc, bb],
      [c, a, ba, bc],
    ],
  };
};

export const writeTerrainProfileTool = defineTool({
  name: "write_terrain_profile",
  description:
    "Imports a plan's terrain heightfield: a cols×rows grid of cells, each split into two " +
    "triangular prisms, sharing a flat bottom so the surface is exact at every corner and the " +
    "patch seals. Reports the steepest corner slope; above 45 degrees nav will not cross it. " +
    "The shared bottom is solid, so this cannot leave a basement open: a plan with " +
    "`excavated: true` needs the room at grade and stacked above, or the hole cut as solids " +
    "after this call. Use write_vmf_terrain when a smooth displaced patch with a " +
    "slope/profile is the right shape; this is for an arbitrary grid from plan.json. Guarded.",
  realm: "map",
  guarded: true,
  meta: { "anthropic/requiresUserInteraction": true },
  inputSchema: {
    path: z.string().describe("Path to the .vmf, absolute or relative to the repo root."),
    origin: VEC2.describe("World x/y of the grid's low corner."),
    cols: z.number().int().min(2).max(128),
    rows: z.number().int().min(2).max(128),
    cell: z.number().positive().describe("Cell size in units."),
    heights: z.array(z.number()).describe("cols*rows heights, row-major from the origin."),
    thickness: z.number().positive().default(64).describe("Solid depth under the lowest corner."),
    material: z.string().default("NATURE/BLENDSWAMPMUDROOTS01").describe("Top surface."),
    sideMaterial: z.string().default("TOOLS/TOOLSNODRAW").describe("Sides and underside."),
    dryRun: DRY_RUN,
    backup: BACKUP,
    confirm: CONFIRM,
  },
  outputSchema: {
    path: z.string(),
    written: z.boolean(),
    backupPath: BACKUP_PATH,
    solidIds: z.array(z.number()),
    cells: z.number(),
    minHeight: z.number(),
    maxHeight: z.number(),
    maxSlopeDegrees: z.number(),
    warnings: z.array(z.string()),
    nextStep: z.string(),
  },
  handler: async (args, ctx) => {
    const path = resolveVmfInput(args.path, ctx.config);
    const cols = args.cols;
    const rows = args.rows;
    const heights = args.heights;
    if (heights.length !== cols * rows) {
      throw new Error(`heights has ${heights.length} values; cols*rows is ${cols * rows}`);
    }
    const minHeight = Math.min(...heights);
    const maxHeight = Math.max(...heights);
    const bottom = minHeight - (args.thickness ?? 64);
    const specs: SolidSpec[] = [];
    let maxSlope = 0;
    const at = (col: number, row: number): number => heights[row * cols + col]!;
    for (let row = 0; row < rows - 1; row += 1) {
      for (let col = 0; col < cols - 1; col += 1) {
        const x0 = args.origin[0] + col * args.cell;
        const x1 = x0 + args.cell;
        const y0 = args.origin[1] + row * args.cell;
        const y1 = y0 + args.cell;
        const h00 = at(col, row);
        const h10 = at(col + 1, row);
        const h01 = at(col, row + 1);
        const h11 = at(col + 1, row + 1);
        specs.push(
          prism([x0, y0, h00], [x1, y0, h10], [x1, y1, h11], bottom),
          prism([x0, y0, h00], [x1, y1, h11], [x0, y1, h01], bottom),
        );
        const maxDiff = Math.max(Math.abs(h00 - h11), Math.abs(h10 - h01), Math.abs(h00 - h10), Math.abs(h00 - h01));
        maxSlope = Math.max(maxSlope, (Math.atan(maxDiff / args.cell) * 180) / Math.PI);
      }
    }
    const warnings: string[] = [];
    if (maxSlope > 45) {
      warnings.push(
        `the steepest cell is ${maxSlope.toFixed(1)} degrees; nav stops at 45, so make it a cliff or a stair`,
      );
    }
    const before = readFileSync(path, "utf8");
    const result = insertSolids(before, specs, {
      material: args.material,
      materialForFace: (face: FaceInfo) =>
        face.normal[2] > FACING ? args.material ?? "NATURE/BLENDSWAMPMUDROOTS01" : args.sideMaterial ?? "TOOLS/TOOLSNODRAW",
    });
    const write = writeGuarded(path, result.text, ctx.config, { dryRun: args.dryRun, backup: args.backup });
    return {
      path,
      written: write.written,
      backupPath: write.backupPath ?? null,
      solidIds: result.solidIds,
      cells: (cols - 1) * (rows - 1),
      minHeight,
      maxHeight,
      maxSlopeDegrees: Number(maxSlope.toFixed(1)),
      warnings,
      nextStep:
        "The surface is exact at every corner and sealed by its prisms. Keep the route, doors and " +
        "props on flat terrain; a cell above 45 degrees is not walkable.",
    };
  },
});

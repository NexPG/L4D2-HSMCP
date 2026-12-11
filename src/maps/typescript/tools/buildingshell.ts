/**
 * A building shell in one call: floor slabs, perimeter walls with door openings, a roof and
 * stair openings. The corpus has a height-changing route in all 55 chapters, and a multi-storey
 * interior was the expensive thing to build by hand: this is the cheap path.
 *
 * It is a shell, not decoration. The build pass still adds interior walls, stairs, doors and
 * props; the shell gives it a sealed, storeyed volume with the openings already cut.
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { writeGuarded } from "../../../core/typescript/fs/write.js";
import { BACKUP, BACKUP_PATH, CONFIRM, DRY_RUN, resolveVmfInput } from "../../../core/typescript/tools/paths.js";
import { insertSolids } from "../vmf/build.js";
import type { FaceInfo, SolidSpec } from "../vmf/build.js";
import { checkVmfSolids } from "../vmf/solid.js";

const FACING = Math.SQRT1_2;
const SIDE = z.enum(["north", "east", "south", "west"]);

type Side = z.infer<typeof SIDE>;
type Rect = { minX: number; maxX: number; minY: number; maxY: number };

const box = (mins: [number, number, number], maxs: [number, number, number]): SolidSpec => ({
  shape: "box",
  mins,
  maxs,
});

function subtract(base: Rect, holes: Rect[]): Rect[] {
  let rects = [base];
  for (const hole of holes) {
    const next: Rect[] = [];
    for (const rect of rects) {
      const overlapX = Math.min(rect.maxX, hole.maxX) - Math.max(rect.minX, hole.minX);
      const overlapY = Math.min(rect.maxY, hole.maxY) - Math.max(rect.minY, hole.minY);
      if (overlapX <= 0 || overlapY <= 0) {
        next.push(rect);
        continue;
      }
      if (hole.minX > rect.minX) next.push({ ...rect, maxX: hole.minX });
      if (hole.maxX < rect.maxX) next.push({ ...rect, minX: hole.maxX });
      const midY = { minY: rect.minY, maxY: rect.maxY };
      if (hole.minY > rect.minY) next.push({ minX: Math.max(rect.minX, hole.minX), maxX: Math.min(rect.maxX, hole.maxX), minY: rect.minY, maxY: hole.minY });
      if (hole.maxY < rect.maxY) next.push({ minX: Math.max(rect.minX, hole.minX), maxX: Math.min(rect.maxX, hole.maxX), minY: hole.maxY, maxY: rect.maxY });
      void midY;
    }
    rects = next.filter((rect) => rect.maxX - rect.minX > 1 && rect.maxY - rect.minY > 1);
  }
  return rects;
}

export const writeBuildingShellTool = defineTool({
  name: "write_building_shell",
  description:
    "Builds a storeyed building shell: a ground slab, perimeter walls per floor with door and " +
    "window openings (sill and head), lintels, a slab above every floor with stair openings " +
    "cut out, and a roof. The plan's multi-storey building stops being a stack of hand-placed " +
    "brushes; the build pass adds interior walls, stairs, doors, window models, trim and props " +
    "inside it. Guarded.",
  realm: "map",
  guarded: true,
  meta: { "anthropic/requiresUserInteraction": true },
  inputSchema: {
    path: z.string().describe("The .vmf, absolute or relative to the repo root."),
    x: z.number().describe("Centre X."),
    y: z.number().describe("Centre Y."),
    width: z.number().positive().describe("Outside width along X."),
    depth: z.number().positive().describe("Outside depth along Y."),
    baseZ: z.number().describe("Floor height of the ground storey."),
    floors: z.number().int().min(1).max(32).describe("Total number of storeys; the ground storey is 1."),
    floorHeight: z.number().min(96).default(256),
    wallThickness: z.number().positive().default(16),
    slabThickness: z.number().positive().default(16),
    roofThickness: z.number().positive().default(16),
    material: z.string().default("BUILDINGS/CONCRETE01").describe("Perimeter wall material."),
    floorMaterial: z.string().default("CONCRETE/CONCRETE01").describe("Top of each slab."),
    ceilingMaterial: z.string().default("BUILDINGS/CONCRETE01").describe("Underside of each slab."),
    groundSlab: z.boolean().default(true).describe("Write a slab under baseZ."),
    doors: z
      .array(
        z.object({
          side: SIDE,
          floor: z.number().int().min(1).default(1).describe("Storey number; the ground storey is 1."),
          offset: z.number().default(0).describe("Along the side from its centre."),
          width: z.number().positive().default(96),
          height: z.number().positive().default(112),
        }),
      )
      .default([])
      .describe("Openings cut through the perimeter walls, with a lintel above each."),
    windows: z
      .array(
        z.object({
          side: SIDE,
          floor: z.number().int().min(1).default(1).describe("Storey number; the ground storey is 1."),
          offset: z.number().default(0).describe("Along the side from its centre."),
          width: z.number().positive().default(96),
          height: z.number().positive().default(64),
          sill: z.number().positive().default(96).describe("Wall below the opening."),
        }),
      )
      .default([])
      .describe(
        "Window openings cut through the perimeter walls, with a sill below and a head above. " +
          "Use them with a window model and a light; a shell with no openings reads as a box.",
      ),
    stairOpenings: z
      .array(
        z.object({
          floor: z.number().int().min(1),
          x: z.number().default(0).describe("Building-local X from the centre."),
          y: z.number().default(0).describe("Building-local Y from the centre."),
          width: z.number().positive().default(128),
          depth: z.number().positive().default(128),
        }),
      )
      .default([])
      .describe("A hole in the slab of that floor, for the flight from the floor below."),
    dryRun: DRY_RUN,
    backup: BACKUP,
    confirm: CONFIRM,
  },
  outputSchema: {
    path: z.string(),
    written: z.boolean(),
    backupPath: BACKUP_PATH,
    solidIds: z.array(z.number()),
    solidsBefore: z.number(),
    solidsAfter: z.number(),
    warnings: z.array(z.string()),
    nextStep: z.string(),
  },
  handler: async (args, ctx) => {
    const path = resolveVmfInput(args.path, ctx.config);
    if (args.width <= (args.wallThickness ?? 16) * 2 || args.depth <= (args.wallThickness ?? 16) * 2) {
      throw new Error("the footprint is narrower than two walls; no room would be left inside");
    }
    if (args.floors > 1 && (args.floorHeight ?? 256) < 128) {
      throw new Error("a storey below 128 u leaves no headroom for a player");
    }
    const before = readFileSync(path, "utf8");
    const beforeReport = checkVmfSolids(path, before);
    const warnings: string[] = [];
    const floorHeight = args.floorHeight ?? 256;
    const t = args.wallThickness ?? 16;
    const slabT = args.slabThickness ?? 16;
    const roofT = args.roofThickness ?? 16;
    const material = args.material ?? "BUILDINGS/CONCRETE01";
    const floorMaterial = args.floorMaterial ?? "CONCRETE/CONCRETE01";
    const ceilingMaterial = args.ceilingMaterial ?? "BUILDINGS/CONCRETE01";
    const groundSlab = args.groundSlab ?? true;
    const doors = args.doors ?? [];
    const windows = args.windows ?? [];
    const stairOpenings = args.stairOpenings ?? [];
    const halfW = args.width / 2;
    const halfD = args.depth / 2;
    const x0 = args.x - halfW;
    const x1 = args.x + halfW;
    const y0 = args.y - halfD;
    const y1 = args.y + halfD;
    const walls: SolidSpec[] = [];

    for (const door of doors) {
      if (door.floor > args.floors) warnings.push(`door on storey ${door.floor} is above the roof; skipped`);
      if (door.height >= floorHeight) warnings.push(`door on ${door.side} F${door.floor} is as tall as the storey; no lintel`);
    }
    for (const window of windows) {
      if (window.floor > args.floors) warnings.push(`window on storey ${window.floor} is above the roof; skipped`);
      if (window.sill + window.height >= floorHeight) {
        warnings.push(
          `window on ${window.side} F${window.floor} leaves no head: sill ${window.sill} plus ` +
            `height ${window.height} reaches the storey`,
        );
      }
    }

    for (let floor = 0; floor < args.floors; floor += 1) {
      const level = floor + 1;
      const z0 = args.baseZ + floor * floorHeight;
      const z1 = z0 + floorHeight;
      const levelDoors = doors.filter((door) => door.floor === level);
      const levelWindows = windows.filter((window) => window.floor === level);
      const sides: Array<{
        side: Side;
        alongX: boolean;
        a0: number;
        a1: number;
        fixedLo: number;
        fixedHi: number;
      }> = [
        { side: "west", alongX: false, a0: y0, a1: y1, fixedLo: x0, fixedHi: x0 + t },
        { side: "east", alongX: false, a0: y0, a1: y1, fixedLo: x1 - t, fixedHi: x1 },
        { side: "south", alongX: true, a0: x0, a1: x1, fixedLo: y0, fixedHi: y0 + t },
        { side: "north", alongX: true, a0: x0, a1: x1, fixedLo: y1 - t, fixedHi: y1 },
      ];
      for (const side of sides) {
        const centre = (side.alongX ? args.x : args.y);
        const cuts = [
          ...levelDoors
            .filter((door) => door.side === side.side)
            .map((door) => ({ start: centre + door.offset - door.width / 2, end: centre + door.offset + door.width / 2, bottom: 0, top: door.height })),
          ...levelWindows
            .filter((window) => window.side === side.side)
            .map((window) => ({ start: centre + window.offset - window.width / 2, end: centre + window.offset + window.width / 2, bottom: window.sill, top: window.sill + window.height })),
        ]
          .map((cut) => ({ ...cut, start: Math.max(side.a0, cut.start), end: Math.min(side.a1, cut.end) }))
          .filter((cut) => cut.end - cut.start > 1)
          .sort((a, b) => a.start - b.start);

        const wall = (a: number, b: number, za: number, zb: number) => {
          walls.push(
            side.alongX
              ? box([a, side.fixedLo, za], [b, side.fixedHi, zb])
              : box([side.fixedLo, a, za], [side.fixedHi, b, zb]),
          );
        };
        let cursor = side.a0;
        for (const cut of cuts) {
          if (cut.start > cursor) wall(cursor, cut.start, z0, z1);
          cursor = Math.max(cursor, cut.end);
        }
        if (cursor < side.a1) wall(cursor, side.a1, z0, z1);
        for (const cut of cuts) {
          if (cut.bottom > 0) wall(cut.start, cut.end, z0, z0 + cut.bottom);
          if (cut.top < floorHeight) wall(cut.start, cut.end, z0 + cut.top, z1);
        }
      }
    }

    const slabs: SolidSpec[] = [];
    const addSlab = (zTop: number, floor: number | null) => {
      if (floor !== null && stairOpenings.some((opening) => opening.floor === floor && (opening.width >= args.width || opening.depth >= args.depth))) {
        warnings.push(`stair opening on F${floor} covers the whole footprint; skipped`);
      }
      const holes = floor === null
        ? []
        : stairOpenings
            .filter((opening) => opening.floor === floor)
            .map((opening) => ({
              minX: args.x + opening.x - opening.width / 2,
              maxX: args.x + opening.x + opening.width / 2,
              minY: args.y + opening.y - opening.depth / 2,
              maxY: args.y + opening.y + opening.depth / 2,
            }));
      for (const rect of subtract({ minX: x0, maxX: x1, minY: y0, maxY: y1 }, holes)) {
        slabs.push(box([rect.minX, rect.minY, zTop - slabT], [rect.maxX, rect.maxY, zTop]));
      }
    };
    if (groundSlab) addSlab(args.baseZ, null);
    for (let floor = 1; floor < args.floors; floor += 1) addSlab(args.baseZ + floor * floorHeight, floor);
    slabs.push(box([x0, y0, args.baseZ + args.floors * floorHeight], [x1, y1, args.baseZ + args.floors * floorHeight + roofT]));

    const wallResult = insertSolids(before, walls, { material: material });
    const slabResult = insertSolids(wallResult.text, slabs, {
      material: "TOOLS/TOOLSNODRAW",
      materialForFace: (face: FaceInfo) =>
        face.normal[2] > FACING ? floorMaterial : face.normal[2] < -FACING ? ceilingMaterial : "TOOLS/TOOLSNODRAW",
    });
    const write = writeGuarded(path, slabResult.text, ctx.config, {
      dryRun: args.dryRun,
      backup: args.backup,
    });
    const solidIds = [...wallResult.solidIds, ...slabResult.solidIds];
    return {
      path,
      written: write.written,
      backupPath: write.backupPath ?? null,
      solidIds,
      solidsBefore: beforeReport.solids.length,
      solidsAfter: beforeReport.solids.length + solidIds.length,
      warnings,
      nextStep:
        "Walls, slabs and roof are in. Add the stairs, interior walls, doors and lights; run " +
        "read_vmf_leak: an open doorway is a hole until a door entity or a clip fills it.",
    };
  },
});

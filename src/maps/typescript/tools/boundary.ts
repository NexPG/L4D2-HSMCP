/**
 * The chapter boundary in one call: fog, a 3D-skybox camera, areaportals/occluders, playerclip
 * and hurt volumes. The corpus has one dominant boundary device per chapter and a median of
 * 33 areaportals and 28 clip volumes; hand-placing them is the step an agent skips when it is
 * expensive, and a skipped boundary is a box.
 *
 * The sky_camera is placed, not the skybox geometry: `build_skybox` / `write_skybox_copy` own
 * the copied room. A portal is written through the same `writePortal` path as `write_portal`,
 * which keeps the tool material and the door-thickness rule.
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { writeGuarded } from "../../../core/typescript/fs/write.js";
import { BACKUP, BACKUP_PATH, CONFIRM, DRY_RUN, resolveVmfInput } from "../../../core/typescript/tools/paths.js";
import { applyVmfOps } from "../vmf/edit.js";
import { insertSolids } from "../vmf/build.js";
import { writePortal } from "../vmf/portals.js";

const VEC3 = z.tuple([z.number(), z.number(), z.number()]);
const BOX = z.object({ mins: VEC3, maxs: VEC3 });

const DEVICE = z.enum([
  "fog-doors",
  "distance-skyline",
  "ceiling-density",
  "height-dark",
  "water-vegetation",
  "night-foliage",
  "distance-landmarks",
  "rooftop-occluders",
]);

export const writeBoundaryTool = defineTool({
  name: "write_boundary",
  description:
    "Writes a chapter's boundary in one pass: env_fog_controller (start/end/farz/colour), a " +
    "sky_camera, areaportals and occluders, playerclip volumes (world brushes with the " +
    "TOOLS/TOOLSCLIP texture) and trigger_hurt volumes. The device is recorded in the " +
    "reply; the geometry is what the plan's site.boundary names. The skybox room itself is " +
    "build_skybox's job. Guarded.",
  realm: "map",
  guarded: true,
  meta: { "anthropic/requiresUserInteraction": true },
  inputSchema: {
    path: z.string().describe("The .vmf, absolute or relative to the repo root."),
    device: DEVICE.describe("The dominant boundary device, for the reply and the audit trail."),
    fog: z
      .object({
        start: z.number().default(1),
        end: z.number().positive(),
        farz: z.number().positive().optional(),
        color: z.string().default("32 40 48"),
        color2: z.string().optional(),
        maxdensity: z.number().min(0).max(1).optional(),
        targetname: z.string().optional(),
      })
      .optional(),
    skyCamera: z.object({ origin: VEC3, scale: z.number().positive().default(32) }).optional(),
    areaportals: z.array(BOX).default([]).describe("A thin brush filling a sealed doorway."),
    occluders: z
      .array(BOX)
      .default([])
      .describe(
        "A thin slab inside a wall or opening. A room-sized volume is solid geometry for nav " +
          "and blocks the floor above it.",
      ),
    clip: z
      .array(BOX)
      .default([])
      .describe(
        "A playerclip volume: blocks the player, draws nothing. A wall does not stop nav " +
          "generation; to keep nav off a surface, make it a `TOOLS/TOOLSCLIP` slab less than " +
          "72 u above that surface (`references/nav/generation.md`).",
      ),
    hurt: z.array(BOX.extend({ damage: z.number().positive().default(10), damagetype: z.string().default("0") })).default([]),
    dryRun: DRY_RUN,
    backup: BACKUP,
    confirm: CONFIRM,
  },
  outputSchema: {
    path: z.string(),
    written: z.boolean(),
    backupPath: BACKUP_PATH,
    device: DEVICE,
    fogId: z.number().nullable(),
    skyCameraId: z.number().nullable(),
    areaportalIds: z.array(z.number()),
    occluderIds: z.array(z.number()),
    clipSolids: z.number(),
    hurtIds: z.array(z.number()),
    warnings: z.array(z.string()),
    nextStep: z.string(),
  },
  handler: async (args, ctx) => {
    const path = resolveVmfInput(args.path, ctx.config);
    let text = readFileSync(path, "utf8");
    const warnings: string[] = [];
    const areaportals = args.areaportals ?? [];
    const occluders = args.occluders ?? [];
    const clipBoxes = args.clip ?? [];
    const hurtBoxes = args.hurt ?? [];
    let fogId: number | null = null;
    let skyCameraId: number | null = null;
    const areaportalIds: number[] = [];
    const occluderIds: number[] = [];
    const hurtIds: number[] = [];
    let clipSolids = 0;

    if (args.fog) {
      const fog = args.fog;
      const added = applyVmfOps(text, [
        {
          op: "add",
          keyvalues: {
            classname: "env_fog_controller",
            ...(fog.targetname ? { targetname: fog.targetname } : {}),
            fogstart: String(fog.start),
            fogend: String(fog.end),
            ...(fog.farz !== undefined ? { farz: String(fog.farz) } : {}),
            fogcolor: fog.color,
            ...(fog.color2 ? { fogcolor2: fog.color2 } : {}),
            ...(fog.maxdensity !== undefined ? { fogmaxdensity: String(fog.maxdensity) } : {}),
          },
        },
      ]);
      text = added.text;
      fogId = added.outcomes[0]?.ids[0] ?? null;
    }

    if (args.skyCamera) {
      const added = applyVmfOps(text, [
        {
          op: "add",
          keyvalues: {
            classname: "sky_camera",
            origin: args.skyCamera.origin.join(" "),
            scale: String(args.skyCamera.scale ?? 32),
          },
        },
      ]);
      text = added.text;
      skyCameraId = added.outcomes[0]?.ids[0] ?? null;
      warnings.push("sky_camera placed; the copied 3D-skybox room is build_skybox's job");
    }

    for (const box of areaportals) {
      const portal = writePortal(text, "func_areaportal", box.mins, box.maxs);
      text = portal.text;
      areaportalIds.push(portal.entityId);
      warnings.push(...portal.warnings);
    }
    for (const box of occluders) {
      const occluder = writePortal(text, "func_occluder", box.mins, box.maxs);
      text = occluder.text;
      occluderIds.push(occluder.entityId);
    }

    if (clipBoxes.length > 0) {
      const clip = insertSolids(
        text,
        clipBoxes.map((box) => ({ shape: "box" as const, mins: box.mins, maxs: box.maxs })),
        { material: "TOOLS/TOOLSCLIP" },
      );
      text = clip.text;
      clipSolids = clip.solidIds.length;
    }

    for (const box of hurtBoxes) {
      const added = applyVmfOps(text, [
        {
          op: "add",
          keyvalues: {
            classname: "trigger_hurt",
            damage: String(box.damage ?? 10),
            damagetype: box.damagetype ?? "0",
          },
        },
      ]);
      const id = added.outcomes[0]?.ids[0];
      if (id === null || id === undefined) {
        warnings.push("trigger_hurt was not created; the volume is skipped");
        continue;
      }
      const brush = insertSolids(added.text, [{ shape: "box", mins: box.mins, maxs: box.maxs }], {
        entityId: id,
        material: "TOOLS/TOOLSTRIGGER",
      });
      text = brush.text;
      hurtIds.push(id);
    }

    const write = writeGuarded(path, text, ctx.config, { dryRun: args.dryRun, backup: args.backup });
    return {
      path,
      written: write.written,
      backupPath: write.backupPath ?? null,
      device: args.device,
      fogId,
      skyCameraId,
      areaportalIds,
      occluderIds,
      clipSolids,
      hurtIds,
      warnings,
      nextStep:
        "Run check_areaportals: every portal rim must land in a world brush. Then compile and " +
        "read the pointfile; an open doorway is a hole until its door or clip exists.",
    };
  },
});

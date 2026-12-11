/**
 * The PVS behind vvis: cluster count, each cluster's compressed byte vector, and the list of
 * clusters one cluster can see.
 *
 * `read_visleaf_stats` reports leaves and the cluster header; this reads the `dvis_t` offset
 * table and the bit vectors themselves. That is what Hammer++'s "visleaf" view and a mapper's
 * "why can the infected see me from there" question actually need.
 */
import { existsSync, readFileSync } from "node:fs";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { resolveInput } from "../../../core/typescript/tools/paths.js";
import { BspFormatError, readAt, readHeader } from "../bsp/header.js";
import { readVisleafStats } from "../bsp/visleaf.js";
import { checkVmfSolids } from "../vmf/solid.js";
import type { SolidCheck, Vec3 } from "../vmf/solid.js";

const LUMP_VISIBILITY = 4;

export const readBspVisTool = defineTool({
  name: "read_bsp_vis",
  description:
    "Reads a vis'd .bsp's PVS: cluster count, the compressed byte-vector size of every " +
    "cluster, the leaves with no cluster, and — for a selected `cluster` — the clusters it " +
    "can see. An unvised map is named, not guessed. Use read_visleaf_stats for leaf bounds " +
    "and the cluster header alone.",
  realm: "map",
  inputSchema: {
    path: z.string().describe("Path to the .bsp, absolute or relative to the repo root."),
    cluster: z.number().int().min(0).optional().describe("Decode this cluster's PVS."),
    maxVisible: z.number().int().min(1).max(100_000).default(10_000),
  },
  outputSchema: {
    path: z.string(),
    leafCount: z.number(),
    clusterCount: z.number(),
    noClusterLeafCount: z.number(),
    visibilityBytes: z.number(),
    pvs: z.object({
      minBytes: z.number(),
      averageBytes: z.number(),
      maxBytes: z.number(),
      totalBytes: z.number(),
    }),
    cluster: z.number().nullable(),
    visibleClusters: z.array(z.number()),
    visibleCount: z.number(),
    truncated: z.boolean(),
    nextStep: z.string(),
  },
  handler: async (args, ctx) => {
    const path = resolveInput(args.path, ctx.config);
    const stats = readVisleafStats(path);
    const header = readHeader(path);
    const lump = header.lumps[LUMP_VISIBILITY];
    if (!lump || lump.length < 8) {
      throw new Error(`${path} has no VISIBILITY lump; run vvis on this map`);
    }
    if (lump.compressed) {
      throw new BspFormatError(
        `${path}: VISIBILITY lump is LZMA-compressed; refusing to decode it as dvis_t`,
      );
    }
    const bytes = readAt(path, lump.offset, lump.length);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const clusterCount = view.getInt32(0, true);
    if (clusterCount <= 0) {
      throw new Error(`${path}: VISIBILITY header says ${clusterCount} clusters; this map is unvised`);
    }
    if (4 + clusterCount * 4 > bytes.length) {
      throw new BspFormatError(
        `${path}: ${clusterCount} cluster offsets need ${4 + clusterCount * 4} bytes, ` +
          `but the VISIBILITY lump is ${bytes.length}`,
      );
    }
    const offsets: number[] = [];
    for (let i = 0; i < clusterCount; i += 1) {
      offsets.push(view.getInt32(4 + i * 4, true));
    }
    const vectorBytes = Math.ceil(clusterCount / 8);
    for (let i = 0; i < clusterCount; i += 1) {
      const start = offsets[i]!;
      if (start < 0 || start + vectorBytes > bytes.length) {
        throw new BspFormatError(
          `${path}: cluster ${i} PVS starts at ${start} and needs ${vectorBytes} bytes, ` +
            `outside the ${bytes.length}-byte lump`,
        );
      }
    }
    const total = vectorBytes * clusterCount;

    const wanted = args.cluster;
    const visibleClusters: number[] = [];
    let truncated = false;
    if (wanted !== undefined) {
      if (wanted >= clusterCount) {
        throw new Error(`cluster ${wanted} does not exist; this map has ${clusterCount}`);
      }
      const start = offsets[wanted]!;
      const max = args.maxVisible ?? 10_000;
      for (let index = 0; index < clusterCount; index += 1) {
        const bit = start + (index >> 3);
        if ((bytes[bit]! & (1 << (index & 7))) === 0) continue;
        if (visibleClusters.length >= max) {
          truncated = true;
          break;
        }
        visibleClusters.push(index);
      }
    }

    return {
      path,
      leafCount: stats.leafCount,
      clusterCount,
      noClusterLeafCount: stats.noClusterLeafCount,
      visibilityBytes: bytes.length,
      pvs: {
        minBytes: vectorBytes,
        averageBytes: vectorBytes,
        maxBytes: vectorBytes,
        totalBytes: total,
      },
      cluster: wanted ?? null,
      visibleClusters,
      visibleCount: visibleClusters.length,
      truncated,
      nextStep:
        "A PVS is a set of clusters, not a guarantee: OBSCURED and BATTLEFIELD nav attributes " +
        "change what the Director does with the same visibility.",
    };
  },
});

const dot3 = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const insideSolid = (solid: SolidCheck, point: Vec3): boolean => {
  for (const side of solid.sides) {
    if (!side.plane) continue;
    if (dot3(side.plane.normal, point) - side.plane.dist > 0.5) return false;
  }
  return true;
};

const sideCentre = (side: SolidCheck["sides"][number]): Vec3 | null => {
  const points = side.vertices.length >= 3 ? side.vertices : side.points;
  if (!points || points.length === 0) return null;
  const sum = points.reduce<Vec3>((acc, point) => [acc[0] + point[0], acc[1] + point[1], acc[2] + point[2]], [0, 0, 0]);
  const n = points.length;
  return [sum[0] / n, sum[1] / n, sum[2] / n];
};

export const checkAreaportalsTool = defineTool({
  name: "check_areaportals",
  description:
    "Checks every func_areaportal and func_areaportalwindow in a .vmf before the compile: each " +
    "rim face is sampled 2 u outward, and that point must land inside a **world** brush. A " +
    "func_detail or func_wall edge does not seal, and vbsp's `Areaportal leak !` is the " +
    "compile that stops. Both faces must also look into air: a portal buried in a solid block " +
    "passes the rim test but is not in an opening, which is vbsp's `doesn't touch two areas`. " +
    "Also reports the portal thickness. The compile is still the oracle; this is the shape " +
    "check that catches the gap while it is cheap to fix.",
  realm: "map",
  inputSchema: { path: z.string().describe("Path to the .vmf, absolute or relative to the repo root.") },
  outputSchema: {
    path: z.string(),
    portalCount: z.number(),
    sealedCount: z.number(),
    gapCount: z.number(),
    portals: z.array(
      z.object({
        index: z.number(),
        owner: z.string(),
        thickness: z.number().nullable(),
        sealed: z.boolean(),
        gaps: z.array(z.object({ side: z.string(), point: z.array(z.number()) })),
      }),
    ),
    findings: z.array(
      z.object({ severity: z.enum(["error", "warning", "info"]), rule: z.string(), message: z.string() }),
    ),
    note: z.string(),
  },
  handler: async (args, ctx) => {
    const path = resolveInput(args.path, ctx.config);
    if (!existsSync(path)) throw new Error(`${path} does not exist`);
    const bytes = readFileSync(path);
    if (bytes.subarray(0, 4).toString("latin1") === "VBSP") {
      throw new Error(
        `${path} is a compiled map (.bsp), not a .vmf; use read_bsp_entities/read_bsp_vis for the ` +
          "compiled map, or check_areaportals on the source .vmf before the compile",
      );
    }
    const report = checkVmfSolids(path, bytes.toString("utf8"));
    const world = report.solids.filter((solid) => solid.owner === "world" && solid.valid);
    const portals = report.solids.filter(
      (solid) => solid.owner === "func_areaportal" || solid.owner === "func_areaportalwindow",
    );
    const findings: Array<{ severity: "error" | "warning" | "info"; rule: string; message: string }> = [];
    if (portals.length > 0 && world.length === 0) {
      findings.push({ severity: "error", rule: "no-world-solids", message: "there are portals but no world brushes to seal against" });
    }
    const results = [];
    for (const portal of portals) {
      const sides = portal.sides.filter((side) => side.plane && side.area > 0).sort((a, b) => b.area - a.area);
      let first: (typeof sides)[number] | null = null;
      let second: (typeof sides)[number] | null = null;
      for (let i = 0; i < sides.length && !second; i += 1) {
        for (let j = i + 1; j < sides.length; j += 1) {
          if (dot3(sides[i]!.plane!.normal, sides[j]!.plane!.normal) < -0.9) {
            first = sides[i]!;
            second = sides[j]!;
            break;
          }
        }
      }
      if (!first || !second) {
        findings.push({
          severity: "error",
          rule: "portal-not-a-slab",
          message: `portal ${portal.index} (${portal.owner}) has no pair of opposing faces; it is not a thin portal brush`,
        });
        results.push({ index: portal.index, owner: portal.owner, thickness: null, sealed: false, gaps: [] });
        continue;
      }
      const thickness = Math.abs(first.plane!.dist + second.plane!.dist);
      if (thickness > 16) {
        findings.push({
          severity: "warning",
          rule: "portal-too-thick",
          message: `portal ${portal.index} is ${thickness.toFixed(1)} u thick; keep a portal thinner than the door it links`,
        });
      }
      // A portal sealed into a solid block passes the rim test but is not in an opening:
      // both faces must look into air. vbsp's "doesn't touch two areas" is the compile-side
      // version of this check.
      const centre: Vec3 =
        portal.vertices.length > 0
          ? [
              portal.vertices.reduce((sum, point) => sum + point[0], 0) / portal.vertices.length,
              portal.vertices.reduce((sum, point) => sum + point[1], 0) / portal.vertices.length,
              portal.vertices.reduce((sum, point) => sum + point[2], 0) / portal.vertices.length,
            ]
          : [
              (portal.mins[0] + portal.maxs[0]) / 2,
              (portal.mins[1] + portal.maxs[1]) / 2,
              (portal.mins[2] + portal.maxs[2]) / 2,
            ];
      const axis = first.plane!.normal;
      const probe = thickness / 2 + 2;
      const plus: Vec3 = [centre[0] + axis[0] * probe, centre[1] + axis[1] * probe, centre[2] + axis[2] * probe];
      const minus: Vec3 = [centre[0] - axis[0] * probe, centre[1] - axis[1] * probe, centre[2] - axis[2] * probe];
      const blocked = [plus, minus].filter((point) => world.some((solid) => insideSolid(solid, point)));
      if (blocked.length > 0) {
        findings.push({
          severity: "error",
          rule: "portal-not-in-opening",
          message:
            `portal ${portal.index} (${portal.owner}) has a face buried in world geometry; ` +
            "it is not in an opening, and vbsp will stop with \"doesn't touch two areas\"",
        });
      }
      const gaps: Array<{ side: string; point: number[] }> = [];
      const rim = sides.filter((side) => side !== first && side !== second);
      for (const side of rim) {
        const centre = sideCentre(side);
        if (!centre || !side.plane) continue;
        const sample: Vec3 = [
          centre[0] + side.plane.normal[0] * 2,
          centre[1] + side.plane.normal[1] * 2,
          centre[2] + side.plane.normal[2] * 2,
        ];
        if (!world.some((solid) => insideSolid(solid, sample))) {
          gaps.push({ side: side.material || `side ${side.id ?? "?"}`, point: sample.map((n) => Number(n.toFixed(1))) });
        }
      }
      if (gaps.length > 0) {
        findings.push({
          severity: "error",
          rule: "portal-gap",
          message: `portal ${portal.index} (${portal.owner}) does not touch solid world geometry on ${gaps.length} rim face(s); the compile stops with "Areaportal leak !"`,
        });
      }
      results.push({ index: portal.index, owner: portal.owner, thickness: Number(thickness.toFixed(1)), sealed: gaps.length === 0, gaps });
    }
    return {
      path,
      portalCount: portals.length,
      sealedCount: results.filter((result) => result.sealed).length,
      gapCount: results.filter((result) => !result.sealed).length,
      portals: results,
      findings,
      note:
        "Each gap point is 2 u outside a rim face and inside no world brush. func_detail and " +
        "func_wall do not seal; the compile's pointfile is still the final answer.",
    };
  },
});

export const visTools = [readBspVisTool, checkAreaportalsTool];

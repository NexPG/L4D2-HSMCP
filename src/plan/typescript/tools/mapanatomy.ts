/**
 * A compiled chapter's anatomy, for studying a reference map or auditing our own.
 *
 * The survey (`plan_from_map`) answers "where is the route and what are the rooms"; this answers
 * "how is the chapter built": the world box against the playable nav, height bands, rooms split
 * at height steps, vertical edges, headroom by ray, the detail-brush layer vbsp strips from the
 * entity lump, props, boundary entities, fog/sun/sky, materials and vis. It is the instrument the
 * official-campaign study used, promoted so a production agent can point it at any `.bsp`.
 *
 * What it cannot say, and does not pretend to: prefab identity (vbSP collapses func_instance),
 * the original brush grouping, or the designer's intent. Ceiling height is a ray sample per nav
 * area, not a scan of every brush.
 */
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { resolveInput } from "../../../core/typescript/tools/paths.js";
import { readBrushes } from "../../../maps/typescript/bsp/brushes.js";
import { readDisplacements } from "../../../maps/typescript/bsp/displacements.js";
import { readEntityLump } from "../../../maps/typescript/bsp/entities.js";
import type { MapEntity } from "../../../maps/typescript/entity/model.js";
import { readGeometry } from "../../../maps/typescript/bsp/geometry.js";
import { readMaterials } from "../../../maps/typescript/bsp/materials.js";
import { readModels } from "../../../maps/typescript/bsp/models.js";
import { readStaticProps } from "../../../maps/typescript/bsp/staticprops.js";
import { readTree, traceRay } from "../../../maps/typescript/bsp/trace.js";
import { readVisleafStats } from "../../../maps/typescript/bsp/visleaf.js";
import { readNavFile } from "../../../nav/typescript/formats/navfile.js";
import type { NavArea } from "../../../nav/typescript/formats/navfile.js";

const band = (z0: number): number => Math.round(z0 / 64);
const keyvalue = (entity: MapEntity, name: string): string | undefined =>
  entity.keyvalues.find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];
const countClass = (entities: MapEntity[], classname: string): number =>
  entities.filter((entity) => entity.classname === classname).length;

export function navAnatomy(navPath: string) {
  const nav = readNavFile(readFileSync(navPath), navPath);
  const areas: NavArea[] = nav.areas;
  const byId = new Map(areas.map((area) => [area.id, area]));
  const bounds = {
    minX: Math.min(...areas.map((area) => area.minX)),
    minY: Math.min(...areas.map((area) => area.minY)),
    minZ: Math.min(...areas.map((area) => area.minZ)),
    maxX: Math.max(...areas.map((area) => area.maxX)),
    maxY: Math.max(...areas.map((area) => area.maxY)),
    maxZ: Math.max(...areas.map((area) => area.maxZ)),
  };
  const bands = new Map<number, typeof areas>();
  for (const area of areas) {
    const b = band((area.minZ + area.maxZ) / 2);
    bands.set(b, [...(bands.get(b) ?? []), area]);
  }
  const bandRows = [...bands.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([b, list]) => ({
      band: b,
      z: Math.round(list.reduce((sum, area) => sum + (area.minZ + area.maxZ) / 2, 0) / list.length),
      areas: list.length,
      floorArea: Math.round(list.reduce((sum, area) => sum + (area.maxX - area.minX) * (area.maxY - area.minY), 0)),
    }));

  const neighbours = (id: number): number[] => {
    const area = byId.get(id);
    return area
      ? [...area.connections.north, ...area.connections.east, ...area.connections.south, ...area.connections.west]
      : [];
  };
  const visited = new Set<number>();
  const rooms: Array<{
    areas: number;
    minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number;
    floorArea: number; band: number;
  }> = [];
  for (const start of areas) {
    if (visited.has(start.id)) continue;
    const stack = [start.id];
    const members: typeof areas = [];
    while (stack.length > 0) {
      const id = stack.pop()!;
      if (visited.has(id)) continue;
      const area = byId.get(id);
      if (!area) continue;
      visited.add(id);
      members.push(area);
      for (const next of neighbours(id)) {
        const other = byId.get(next);
        if (!other) continue;
        const dz = Math.abs((other.minZ + other.maxZ) / 2 - (area.minZ + area.maxZ) / 2);
        if (dz > 48) continue;
        if (!visited.has(next)) stack.push(next);
      }
    }
    if (members.length === 0) continue;
    rooms.push({
      areas: members.length,
      minX: Math.min(...members.map((area) => area.minX)),
      minY: Math.min(...members.map((area) => area.minY)),
      minZ: Math.min(...members.map((area) => area.minZ)),
      maxX: Math.max(...members.map((area) => area.maxX)),
      maxY: Math.max(...members.map((area) => area.maxY)),
      maxZ: Math.max(...members.map((area) => area.maxZ)),
      floorArea: Math.round(members.reduce((sum, area) => sum + (area.maxX - area.minX) * (area.maxY - area.minY), 0)),
      band: band((Math.min(...members.map((area) => area.minZ)) + Math.max(...members.map((area) => area.maxZ))) / 2),
    });
  }
  let up = 0;
  let down = 0;
  for (const area of areas) {
    for (const id of neighbours(area.id)) {
      const other = byId.get(id);
      if (!other) continue;
      const dz = (other.minZ + other.maxZ) / 2 - (area.minZ + area.maxZ) / 2;
      if (dz > 32) up += 1;
      if (dz < -32) down += 1;
    }
  }
  return {
    areas: areas.length,
    bounds,
    bands: bandRows,
    rooms: {
      count: rooms.length,
      large: rooms.filter((room) => room.floorArea > 100_000).length,
      top: rooms.sort((a, b) => b.floorArea - a.floorArea).slice(0, 12),
    },
    vertical: {
      upEdges: Math.round(up / 2),
      downEdges: Math.round(down / 2),
      stairsAreas: areas.filter((area) => (area.flags & 0x0000_1000) !== 0).length,
      ladders: nav.ladders.length,
    },
    attributes: {
      checkpoint: areas.filter((area) => (area.spawnAttributes & 0x800) !== 0).length,
      finale: areas.filter((area) => (area.spawnAttributes & 0x40) !== 0).length,
      playerStart: areas.filter((area) => (area.spawnAttributes & 0x80) !== 0).length,
      battlefield: areas.filter((area) => (area.spawnAttributes & 0x100) !== 0).length,
      rescueCloset: areas.filter((area) => (area.spawnAttributes & 0x1_0000) !== 0).length,
      rescueVehicle: areas.filter((area) => (area.spawnAttributes & 0x8000) !== 0).length,
      noMobs: areas.filter((area) => (area.spawnAttributes & 0x2000) !== 0).length,
    },
    zombiePopulation: nav.zombiePopulation,
  };
}

function headroom(bspPath: string, navPath: string, sampleLimit: number) {
  const nav = readNavFile(readFileSync(navPath), navPath);
  const tree = readTree(bspPath);
  const step = Math.max(1, Math.floor(nav.areas.length / sampleLimit));
  const samples = nav.areas.filter((_: unknown, index: number) => index % step === 0);
  let covered = 0;
  let tall = 0;
  let open = 0;
  let sum = 0;
  const perBand = new Map<number, { samples: number; covered: number }>();
  for (const area of samples) {
    const cx = (area.minX + area.maxX) / 2;
    const cy = (area.minY + area.maxY) / 2;
    const z = area.minZ;
    const trace = traceRay(tree, [cx, cy, z + 8], [cx, cy, z + 1024]);
    const height = trace.hit ? Math.round(trace.fraction * 1024) : 1024;
    sum += height;
    if (height < 256) covered += 1;
    else if (height < 512) tall += 1;
    else open += 1;
    const b = band((area.minZ + area.maxZ) / 2);
    const entry = perBand.get(b) ?? { samples: 0, covered: 0 };
    entry.samples += 1;
    if (height < 512) entry.covered += 1;
    perBand.set(b, entry);
  }
  const n = samples.length;
  return {
    samples: n,
    covered,
    tall,
    open,
    coveredPct: n ? Math.round((covered * 100) / n) : 0,
    coveredOrTallPct: n ? Math.round(((covered + tall) * 100) / n) : 0,
    avgHeadroom: n ? Math.round(sum / n) : 0,
    bands: [...perBand.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([b, entry]) => ({ band: b, samples: entry.samples, coveredPct: Math.round((entry.covered * 100) / entry.samples) })),
  };
}

function entityAnatomy(entities: MapEntity[]) {
  const fog = entities.find((entity) => entity.classname === "env_fog_controller");
  const sun = entities.find((entity) => entity.classname === "light_environment");
  const camera = entities.find((entity) => entity.classname === "sky_camera");
  const worldspawn = entities.find((entity) => entity.classname === "worldspawn");
  return {
    total: entities.length,
    classes: new Set(entities.map((entity) => entity.classname)).size,
    sky: {
      skyname: worldspawn ? keyvalue(worldspawn, "skyname") ?? null : null,
      skyCamera: camera ? { origin: camera.origin ?? null, scale: keyvalue(camera, "scale") ?? null } : null,
    },
    fog: fog
      ? {
          start: keyvalue(fog, "fogstart") ?? null,
          end: keyvalue(fog, "fogend") ?? null,
          maxdensity: keyvalue(fog, "fogmaxdensity") ?? null,
          color: keyvalue(fog, "fogcolor") ?? null,
          color2: keyvalue(fog, "fogcolor2") ?? null,
          farz: keyvalue(fog, "farz") ?? null,
        }
      : null,
    sun: sun
      ? {
          angles: sun.angles ?? null,
          light: keyvalue(sun, "_light") ?? null,
          ambient: keyvalue(sun, "_ambient") ?? null,
          pitch: keyvalue(sun, "pitch") ?? null,
        }
      : null,
    boundary: {
      areaportals: countClass(entities, "func_areaportal") + countClass(entities, "func_areaportalwindow"),
      occluders: countClass(entities, "func_occluder"),
      playerclip:
        countClass(entities, "func_playerclip") +
        countClass(entities, "func_clip_vphysics") +
        countClass(entities, "func_brush"),
      hurt: countClass(entities, "trigger_hurt"),
      water: countClass(entities, "func_water_analog") + countClass(entities, "water_lod_control"),
      cubemaps: countClass(entities, "env_cubemap"),
    },
    atmosphere: {
      tonemap: countClass(entities, "env_tonemap_controller"),
      colorCorrection: countClass(entities, "color_correction") + countClass(entities, "env_color_correction"),
      sunEntity: countClass(entities, "env_sun"),
      shadowControl: countClass(entities, "shadow_control"),
      projected: countClass(entities, "env_projectedtexture"),
      lights: countClass(entities, "light") + countClass(entities, "light_spot"),
      spotlights: countClass(entities, "point_spotlight") + countClass(entities, "beam_spotlight"),
    },
    gameplay: {
      finaleTriggers: countClass(entities, "trigger_finale"),
      director: countClass(entities, "info_director"),
      playerStarts: countClass(entities, "info_player_start"),
      checkpoints: countClass(entities, "info_changelevel"),
      doors: countClass(entities, "prop_door_rotating") + countClass(entities, "prop_door_rotating_checkpoint"),
      ladders: countClass(entities, "func_simpleladder"),
    },
  };
}

function architecture(
  entities: MapEntity[],
  models: ReturnType<typeof readModels>,
  props: ReturnType<typeof readStaticProps>,
  brushes: ReturnType<typeof readBrushes>,
) {
  const byModel = new Map<string, number>();
  for (const prop of props.props) byModel.set(prop.model, (byModel.get(prop.model) ?? 0) + 1);
  const families = new Map<string, number>();
  for (const [model, n] of byModel) {
    const family = model.split("/").slice(0, 3).join("/");
    families.set(family, (families.get(family) ?? 0) + n);
  }
  return {
    brushModels: models.models.length,
    brushTotal: brushes.total,
    detailBrushes: brushes.detail,
    structuralBrushes: brushes.structural,
    funcDetailEntities: countClass(entities, "func_detail"),
    funcBrush: countClass(entities, "func_brush"),
    funcInstance: countClass(entities, "func_instance"),
    propStatic: props.props.length,
    propDynamic: countClass(entities, "prop_dynamic") + countClass(entities, "prop_dynamic_override"),
    propPhysics: countClass(entities, "prop_physics") + countClass(entities, "prop_physics_override"),
    propFamilies: [...families.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18),
    topModels: [...byModel.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12),
  };
}

function materials(path: string) {
  const report = readMaterials(path);
  const families = new Map<string, { count: number; faces: number }>();
  for (const material of report.materials) {
    const name = material.name.replace(/^materials\//i, "").replace(/\.vmt$/i, "");
    const family = name.split("/").slice(0, /^(buildings|props|nature|concrete|metal|wood|brick|tile|de_|cs_)/.test(name) ? 1 : 2).join("/");
    const entry = families.get(family) ?? { count: 0, faces: 0 };
    entry.count += 1;
    entry.faces += material.usageCount ?? 0;
    families.set(family, entry);
  }
  return [...families.entries()].sort((a, b) => b[1].faces - a[1].faces).slice(0, 20);
}

export function mapAnatomy(bsp: string, nav: string, samples = 1200) {
  const entities = readEntityLump(bsp).entities;
  const models = readModels(bsp);
  const props = readStaticProps(bsp);
  const world = models.models[0]!;
  const navReport = navAnatomy(nav);
  const geometry = readGeometry(bsp);
  const vis = readVisleafStats(bsp);
  const displacements = readDisplacements(bsp, 4000);
  const brushReport = readBrushes(bsp);
  const margin = {
    west: Math.round(navReport.bounds.minX - world.mins[0]),
    south: Math.round(navReport.bounds.minY - world.mins[1]),
    east: Math.round(world.maxs[0] - navReport.bounds.maxX),
    north: Math.round(world.maxs[1] - navReport.bounds.maxY),
    down: Math.round(navReport.bounds.minZ - world.mins[2]),
    up: Math.round(world.maxs[2] - navReport.bounds.maxZ),
  };
  return {
    map: basename(bsp, ".bsp"),
    bsp,
    navPath: nav,
    fileSize: geometry.header.fileSize,
    world: { mins: world.mins, maxs: world.maxs, margin },
    nav: navReport,
    headroom: headroom(bsp, nav, samples),
    entities: entityAnatomy(entities),
    architecture: architecture(entities, models, props, brushReport),
    terrain: {
      displacements: displacements.count,
      powers: displacements.powerCounts,
      bbox: displacements.bbox,
      vertices: displacements.dispVertRecords,
    },
    vis: {
      clusters: vis.clusterCount,
      leaves: vis.leafCount,
      avgPvsBytes: vis.clusterCount ? Math.round(vis.visibilityBytes / vis.clusterCount) : null,
    },
    materials: materials(bsp),
  };
}

/**
 * The floor of the official corpus, measured across 55 chapters.
 *
 * These are **minima**, not medians: a chapter below one of them is doing something no stock
 * L4D2 chapter does. That makes it a bar a build can be held to without chasing a median that
 * describes a different size of map. The numbers are from
 * `docs/reference/l4d2-official-anatomy.md`; update both together.
 */
const CORPUS_MINIMA = {
  navAreas: 1_045,
  heightBands: 7,
  rooms: 12,
  hiddenMarginPct: 19,
  displacements: 1,
  props: 193,
  brushModels: 45,
} as const;

function corpusCheck(report: ReturnType<typeof mapAnatomy>): {
  ok: boolean;
  findings: Array<{ metric: string; value: number; minimum: number; message: string }>;
} {
  const nav = report.nav as {
    areas: number;
    bands: unknown[];
    rooms: { count: number };
    vertical: { upEdges: number; downEdges: number };
    bounds: { minX: number; maxX: number; minY: number; maxY: number };
  };
  const architecture = report.architecture as {
    brushModels: number;
    propStatic: number;
    propDynamic: number;
    propPhysics: number;
  };
  const world = report.world;
  const worldW = Math.max(1, world.maxs[0]! - world.mins[0]!);
  const worldD = Math.max(1, world.maxs[1]! - world.mins[1]!);
  const navW = Math.max(0, nav.bounds.maxX - nav.bounds.minX);
  const navD = Math.max(0, nav.bounds.maxY - nav.bounds.minY);
  const hidden = Math.round((1 - (navW * navD) / (worldW * worldD)) * 100);
  const props = architecture.propStatic + architecture.propDynamic + architecture.propPhysics;

  const findings: Array<{ metric: string; value: number; minimum: number; message: string }> = [];
  const below = (metric: string, value: number, minimum: number, text: string) => {
    if (value < minimum) findings.push({ metric, value, minimum, message: text });
  };
  below(
    "navAreas",
    nav.areas,
    CORPUS_MINIMA.navAreas,
    `${nav.areas} nav areas; the smallest official chapter has ${CORPUS_MINIMA.navAreas}`,
  );
  below(
    "heightBands",
    nav.bands.length,
    CORPUS_MINIMA.heightBands,
    `${nav.bands.length} 64-u height bands; every official chapter has at least ${CORPUS_MINIMA.heightBands}`,
  );
  below(
    "rooms",
    nav.rooms.count,
    CORPUS_MINIMA.rooms,
    `${nav.rooms.count} rooms; the smallest official chapter has ${CORPUS_MINIMA.rooms}`,
  );
  below(
    "hiddenMarginPct",
    hidden,
    CORPUS_MINIMA.hiddenMarginPct,
    `${hidden}% of the world box is hidden beyond the nav; the tightest official chapter hides ${CORPUS_MINIMA.hiddenMarginPct}%`,
  );
  below(
    "displacements",
    report.terrain.displacements,
    CORPUS_MINIMA.displacements,
    `${report.terrain.displacements} displacement patches; every official chapter has at least one`,
  );
  below(
    "props",
    props,
    CORPUS_MINIMA.props,
    `${props} static/dynamic/physics props; the sparsest official chapter has ${CORPUS_MINIMA.props}`,
  );
  below(
    "brushModels",
    architecture.brushModels,
    CORPUS_MINIMA.brushModels,
    `${architecture.brushModels} brush models; the sparsest official chapter has ${CORPUS_MINIMA.brushModels}`,
  );
  if (nav.vertical.upEdges < 1 || nav.vertical.downEdges < 1) {
    findings.push({
      metric: "verticalEdges",
      value: nav.vertical.upEdges + nav.vertical.downEdges,
      minimum: 2,
      message: `nav changes height ${nav.vertical.upEdges}x up and ${nav.vertical.downEdges}x down; every official chapter has both`,
    });
  }
  return { ok: findings.length === 0, findings };
}

export const mapAnatomyTool = defineTool({
  name: "read_map_anatomy",
  description:
    "Measures a compiled chapter the way the official-campaign study did: world box against the " +
    "playable nav and its hidden margin, 64 u height bands, rooms split at height steps, vertical " +
    "nav edges, headroom by a ray per sampled area, the detail-brush layer (CONTENTS_DETAIL) that " +
    "vbsp strips from the entity lump, props by family, boundary entities, fog/sun/sky, materials " +
    "and vis. Point it at an official map to learn from it, or at our own to audit it. With " +
    "`corpus: true` it also holds the chapter to the minimum of the 55 official chapters (nav " +
    "areas, height bands, rooms, hidden margin, displacements, props, brush models). It cannot " +
    "name a prefab (func_instance is collapsed), the original brush grouping or the intent.",
  realm: "map",
  inputSchema: {
    path: z.string().describe("Path to the .bsp, absolute or relative to the repo root."),
    nav: z.string().optional().describe("Path to the .nav; defaults to the .bsp beside it."),
    samples: z.number().int().min(64).max(8000).default(1200).describe("Headroom ray samples."),
    corpus: z
      .boolean()
      .default(false)
      .describe(
        "Also compare the chapter to the minima of the 55 official chapters: nav areas, height " +
          "bands, rooms, hidden world margin, displacements, props and brush models.",
      ),
  },
  outputSchema: {
    map: z.string(),
    bsp: z.string(),
    navPath: z.string(),
    fileSize: z.number(),
    world: z.object({
      mins: z.array(z.number()),
      maxs: z.array(z.number()),
      margin: z.record(z.string(), z.number()),
    }),
    nav: z.record(z.string(), z.unknown()),
    headroom: z.record(z.string(), z.unknown()),
    entities: z.record(z.string(), z.unknown()),
    architecture: z.record(z.string(), z.unknown()),
    terrain: z.record(z.string(), z.unknown()),
    vis: z.object({ clusters: z.number().nullable(), leaves: z.number(), avgPvsBytes: z.number().nullable() }),
    materials: z.array(z.tuple([z.string(), z.object({ count: z.number(), faces: z.number() })])),
    corpus: z
      .object({
        ok: z.boolean(),
        findings: z.array(
          z.object({
            metric: z.string(),
            value: z.number(),
            minimum: z.number(),
            message: z.string(),
          }),
        ),
      })
      .nullable(),
    note: z.string(),
  },
  handler: async (args, ctx) => {
    const bsp = resolveInput(args.path, ctx.config);
    if (!existsSync(bsp)) throw new Error(`${bsp} does not exist`);
    const nav = args.nav ? resolveInput(args.nav, ctx.config) : bsp.replace(/\.bsp$/i, ".nav");
    if (!existsSync(nav)) {
      throw new Error(`${nav} does not exist; read_map_anatomy needs the nav beside the compiled map`);
    }
    const report = mapAnatomy(bsp, nav, args.samples ?? 1200);
    return {
      ...report,
      corpus: args.corpus ? corpusCheck(report) : null,
      note:
        "The world box is not the playable area: the corpus median hides 77% of it. Detail " +
        "brushes are counted by CONTENTS_DETAIL, but the func_detail entity is gone. Headroom is " +
        "a ray sample per nav area, not a brush scan.",
    };
  },
});

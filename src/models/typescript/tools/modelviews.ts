/**
 * Model orientation and size, measured on the spot.
 *
 * A compiled model stores bounds, not a facing: `$sequence` frames and the skeleton decide it,
 * and the hull is usually symmetric. So "which way does this prop face" has exactly one honest
 * answer, and every tool before this one gave it the same way — render the model and look.
 *
 * `render_model_views` does that render in-process from the geometry we already parse
 * (VVD/VTX/VMT/VTF). It is instant, needs no HLMV, no compile, no game and no Python, so a
 * model that arrived five seconds ago in a downloaded add-on can be measured the same way as a
 * stock one. `read_model_orientation` returns the numbers that decide placement; the sheet
 * answers the direction.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import type { ToolContext } from "../../../core/typescript/mcp/registry.js";
import type { Config } from "../../../core/typescript/config.js";
import { GAME, resolveInput } from "../../../core/typescript/tools/paths.js";
import { gameFor } from "../../../core/typescript/games/resolve.js";
import {
  chainContent,
  openGameVpk,
  openVpkContent,
} from "../../../assets/typescript/game/vpkcontent.js";
import { loadGameModel, loadModelTextures } from "../../../assets/typescript/game/models.js";
import { colourFor } from "../../../maps/typescript/render/raster.js";
import {
  MODEL_VIEWS,
  renderModelSheet,
  type ModelViewName,
  type ViewMesh,
} from "../render/modelviews.js";

export const MODEL_VIEW_NAMES: readonly ModelViewName[] = ["front", "back", "left", "right", "top"];

/** `models/x/y.mdl` from a name with or without prefix and extension. */
export function normalizeModelPath(model: string): string {
  let path = model.replace(/\\/g, "/").trim();
  if (!path.toLowerCase().startsWith("models/")) path = `models/${path}`;
  if (!path.toLowerCase().endsWith(".mdl")) path = `${path}.mdl`;
  return path;
}

/** Mounts the add-on (when given) in front of the game, so a reskin's VMT/VTF wins. */
function contentFor(
  vpk: string | undefined,
  config: Config,
): { content: ReturnType<typeof chainContent>; mounted: string[] } {
  const addon = vpk !== undefined ? openVpkContent(resolveInput(vpk, config)) : null;
  const { game } = gameFor(config);
  const gameVpk = game.gameDir ? openGameVpk(game.gameDir) : null;
  const mounted: string[] = [];
  if (addon) mounted.push(addon.path);
  if (gameVpk) mounted.push(gameVpk.path);
  return { content: chainContent([addon, gameVpk]), mounted };
}

interface LoadedModel {
  model: string;
  meshes: ViewMesh[];
  hullMin: [number, number, number];
  hullMax: [number, number, number];
  triangles: number;
  materials: string[];
  mounted: string[];
  missing: string | null;
}

function loadForViews(
  args: { model: string; vpk?: string; skin: number },
  ctx: Pick<ToolContext, "config">,
): LoadedModel {
  const model = normalizeModelPath(args.model);
  const { content, mounted } = contentFor(args.vpk, ctx.config);
  const empty = {
    model,
    meshes: [] as ViewMesh[],
    hullMin: [0, 0, 0] as [number, number, number],
    hullMax: [0, 0, 0] as [number, number, number],
    triangles: 0,
    materials: [] as string[],
    mounted,
  };
  if (!content) return { ...empty, missing: "no content mounted: the game directory was not resolved" };
  const geometry = loadGameModel(content, model);
  if (!geometry) {
    // Say which of the three files is absent: "not found" for a model that is present but
    // carries no vertex data sends the agent looking for the wrong problem.
    const base = model.replace(/\.mdl$/i, "");
    const have = [".mdl", ".vvd", ".vtx"].filter((ext) => {
      if (ext !== ".vtx") return content.entry(`${base}${ext}`) !== null;
      return [".dx90.vtx", ".dx80.vtx", ".sw.vtx", ".vtx"].some(
        (suffix) => content.entry(`${base}${suffix}`) !== null,
      );
    });
    const absent = [".mdl", ".vvd", ".vtx"].filter((ext) => !have.includes(ext));
    const where = mounted.join(", ") || "no archive";
    return {
      ...empty,
      missing:
        absent.includes(".mdl")
          ? `${model} is not in ${where}`
          : `${model} exists but has no ${absent.join("/")} in ${where}; an animation-only model has no geometry to draw`,
    };
  }
  const textures = loadModelTextures(content, model, args.skin);
  const lod = geometry.lods[0];
  const meshes: ViewMesh[] = [];
  for (const [index, mesh] of (lod?.meshes ?? geometry.meshes).entries()) {
    const materialIndex = mesh.materialIndex;
    const material = geometry.materials[materialIndex] ?? "";
    const texture = textures?.textures[index] ?? null;
    meshes.push({
      vertices: mesh.vertices.map((vertex) => ({
        position: vertex.position,
        normal: vertex.normal,
        uv: vertex.uv,
      })),
      triangles: mesh.triangles,
      texture: texture
        ? {
            width: texture.width,
            height: texture.height,
            rgb: texture.rgb,
            alpha: texture.alpha,
            alphaTest: texture.alphaTest,
          }
        : null,
      colour: colourFor(material),
      material,
    });
  }
  return {
    model,
    meshes,
    hullMin: geometry.hullMin as [number, number, number],
    hullMax: geometry.hullMax as [number, number, number],
    triangles: lod?.triangleCount ?? geometry.triangleCount,
    materials: geometry.materials,
    mounted,
    missing: null,
  };
}

export const renderModelViewsTool = defineTool({
  name: "render_model_views",
  description:
    "Renders a compiled model as a labelled contact sheet: front/back/left/right/top plus an " +
    "info tile, so the agent can see which way the model faces and how big it is. Every tile " +
    "carries an axis cross at the origin (+X red, +Y green, +Z blue); `FRONT` means the camera " +
    "sat on -X looking toward +X, so a face visible there is the model's -X side. Renders in " +
    "process from the parsed VVD/VTX geometry and VMT/VTF textures: no HLMV, no compile, no " +
    "game, and it works for a model that just arrived in a downloaded add-on (`vpk`). " +
    "Returns one image block plus the hull numbers.",
  realm: "map",
  inputSchema: {
    model: z.string().describe("Model path, with or without `models/` and `.mdl`."),
    vpk: z
      .string()
      .optional()
      .describe("Add-on .vpk to mount in front of the game, for a model that is not stock."),
    skin: z.number().int().min(0).max(31).default(0).describe("Skin family, 0 = default."),
    size: z.number().int().min(160).max(640).default(320).describe("Tile size in pixels."),
    out: z
      .string()
      .optional()
      .describe("Where to write the PNG. Defaults to the state directory's `renders/`."),
    game: GAME,
  },
  outputSchema: {
    model: z.string(),
    found: z.boolean(),
    mounted: z.array(z.string()),
    hullMin: z.array(z.number()),
    hullMax: z.array(z.number()),
    size: z.array(z.number()).describe("Hull size, x y z."),
    triangles: z.number(),
    materials: z.array(z.string()),
    views: z.array(
      z.object({ view: z.string(), cameraOn: z.string(), meaning: z.string() }),
    ),
    sheetPath: z.string().nullable(),
    width: z.number(),
    height: z.number(),
    missing: z.string().nullable(),
    note: z.string(),
    _image: z.object({ data: z.string(), mimeType: z.string() }).optional(),
  },
  handler: (args, ctx) => {
    const loaded = loadForViews(args, ctx);
    const views = MODEL_VIEW_NAMES.map((view) => ({
      view,
      cameraOn: cameraAxis(view),
      meaning: MODEL_VIEWS[view].note,
    }));
    if (loaded.missing !== null || loaded.meshes.length === 0) {
      return {
        model: loaded.model,
        found: false,
        mounted: loaded.mounted,
        hullMin: loaded.hullMin,
        hullMax: loaded.hullMax,
        size: [0, 0, 0],
        triangles: 0,
        materials: loaded.materials,
        views,
        sheetPath: null,
        width: 0,
        height: 0,
        missing: loaded.missing ?? "the model has no LOD 0 geometry to draw",
        note: "nothing to render; check the path, the add-on VPK and that the model ships .vvd/.vtx",
      };
    }

    const size = args.size ?? 320;
    const sheet = renderModelSheet(loaded.meshes, {
      size,
      title: basename(loaded.model, ".mdl"),
      infoLines: [
        `size  ${fmt(loaded.hullMax[0] - loaded.hullMin[0])} x ${fmt(loaded.hullMax[1] - loaded.hullMin[1])} x ${fmt(loaded.hullMax[2] - loaded.hullMin[2])}`,
        `mins  ${loaded.hullMin.map(fmt).join(" ")}`,
        `maxs  ${loaded.hullMax.map(fmt).join(" ")}`,
        `origin to -X ${fmt(-loaded.hullMin[0])}  to +X ${fmt(loaded.hullMax[0])}`,
        `origin to -Y ${fmt(-loaded.hullMin[1])}  to +Y ${fmt(loaded.hullMax[1])}`,
        `below origin ${fmt(-loaded.hullMin[2])}  above ${fmt(loaded.hullMax[2])}`,
        `tris ${loaded.triangles}  materials ${loaded.materials.length}`,
        `forward is not stored; read the tiles`,
      ],
    });

    const target =
      args.out !== undefined
        ? resolveInput(args.out, ctx.config)
        : join(ctx.config.stateDir, "renders", `${basename(loaded.model, ".mdl")}-views.png`);
    mkdirSync(join(target, ".."), { recursive: true });
    writeFileSync(target, sheet.png);

    return {
      model: loaded.model,
      found: true,
      mounted: loaded.mounted,
      hullMin: loaded.hullMin,
      hullMax: loaded.hullMax,
      size: [
        loaded.hullMax[0] - loaded.hullMin[0],
        loaded.hullMax[1] - loaded.hullMin[1],
        loaded.hullMax[2] - loaded.hullMin[2],
      ],
      triangles: loaded.triangles,
      materials: loaded.materials,
      views,
      sheetPath: target,
      width: sheet.width,
      height: sheet.height,
      missing: null,
      note:
        "Each tile is an orthographic view; the axis cross shows +X red, +Y green, +Z blue. " +
        "The view that shows the model's front tells you its forward axis: front tile => x-, " +
        "back => x+, left => y-, right => y+, top => plan view for footprint and long axis.",
      _image: { data: sheet.png.toString("base64"), mimeType: "image/png" },
    };
  },
});

function cameraAxis(view: ModelViewName): string {
  return (
    {
      front: "-X",
      back: "+X",
      left: "-Y",
      right: "+Y",
      top: "+Z",
    } as const
  )[view];
}

function fmt(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export const readModelOrientationTool = defineTool({
  name: "read_model_orientation",
  description:
    "Numbers that decide how a model is placed, without any claim about direction: hull size, " +
    "footprint, long horizontal axis, and how far the origin sits from each face (so a prop " +
    "can be put on a floor or against a wall without arithmetic). Facing is not stored in a " +
    "compiled model: call `render_model_views` for that and read the tiles. Works for stock " +
    "models and for a model in an add-on VPK.",
  realm: "map",
  inputSchema: {
    model: z.string().describe("Model path, with or without `models/` and `.mdl`."),
    vpk: z.string().optional().describe("Add-on .vpk to mount in front of the game."),
    game: GAME,
  },
  outputSchema: {
    model: z.string(),
    found: z.boolean(),
    mounted: z.array(z.string()),
    hullMin: z.array(z.number()),
    hullMax: z.array(z.number()),
    size: z.array(z.number()),
    footprint: z.object({ x: z.number(), y: z.number() }),
    longAxis: z.enum(["x", "y", "square"]),
    longAxisRatio: z.number(),
    originToFace: z.object({
      minusX: z.number().describe("Distance from the origin to the -X face."),
      plusX: z.number(),
      minusY: z.number(),
      plusY: z.number(),
      below: z
        .number()
        .describe("Distance below the origin to the lowest point; the lift a floor needs."),
      above: z.number().describe("Distance above the origin to the highest point."),
    }),
    triangles: z.number(),
    materials: z.array(z.string()),
    missing: z.string().nullable(),
    note: z.string(),
  },
  handler: (args, ctx) => {
    const loaded = loadForViews({ ...args, skin: 0 }, ctx);
    const [x0, y0, z0] = loaded.hullMin;
    const [x1, y1, z1] = loaded.hullMax;
    const sizeX = x1 - x0;
    const sizeY = y1 - y0;
    const ratio = Math.max(sizeX, sizeY) / Math.max(1, Math.min(sizeX, sizeY));
    const longAxis = ratio < 1.1 ? "square" : sizeX > sizeY ? "x" : "y";
    return {
      model: loaded.model,
      found: loaded.missing === null,
      mounted: loaded.mounted,
      hullMin: loaded.hullMin,
      hullMax: loaded.hullMax,
      size: [sizeX, sizeY, z1 - z0],
      footprint: { x: sizeX, y: sizeY },
      longAxis,
      longAxisRatio: Math.round(ratio * 100) / 100,
      // `below` is a distance, not a coordinate: positive when the geometry reaches under the
      // origin, which is the amount a prop must be lifted to stand on a floor. `write_prop`
      // computes the same thing as `floorZ - mins.z`, and mins.z is `-below`.
      originToFace: { minusX: x0, plusX: x1, minusY: y0, plusY: y1, below: -z0, above: z1 },
      triangles: loaded.triangles,
      materials: loaded.materials,
      missing: loaded.missing,
      note:
        "Facing is not stored: compiled models carry bounds, and the hull is usually symmetric. " +
        "Call render_model_views and read which tile shows the front. `below` is the distance " +
        "from the origin down to the lowest point; write_prop `floorZ` uses it.",
    };
  },
});

export const modelViewTools = [renderModelViewsTool, readModelOrientationTool];

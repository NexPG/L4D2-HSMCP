/**
 * Offline model views: the agent's eyes for a `.mdl`, without HLMV and without the game.
 *
 * A compiled model does **not** store which way is "front". Every existing tool answers the
 * question the same way: show a picture and let a human look. HLMV needs a desktop and a GPU
 * surface; the in-engine preview needs a compile, a nav and a launch. This module takes the
 * geometry we already parse (VVD + VTX + VMT/VTF) and rasterises labelled orthographic views
 * in-process, so a newly downloaded model can be measured on the spot, in any environment.
 *
 * The views are labelled with the world axis the camera sits on, and every tile carries an
 * axis cross at the model's origin (+X red, +Y green, +Z blue). That is what turns "a picture"
 * into a fact: a front-facing surface in the `front` tile means the model's forward is `x-`.
 */
import { encodePng } from "../../../maps/typescript/render/png.js";
import { glyphPixels } from "../../../maps/typescript/render/font.js";

export type ModelViewName = "front" | "back" | "left" | "right" | "top";

export interface ViewBasis {
  /** Screen right, in model space. */
  right: readonly [number, number, number];
  /** Screen up, in model space. */
  up: readonly [number, number, number];
  /** Camera forward: larger dot = farther from the camera. */
  forward: readonly [number, number, number];
  /** What the tile means, in the words the skill uses. */
  note: string;
}

/**
 * The five views. They match `preview_model`'s room views on purpose, so a statement measured
 * with either tool means the same thing: `front` puts the camera on -X looking toward +X.
 */
export const MODEL_VIEWS: Record<ModelViewName, ViewBasis> = {
  front: {
    // right = forward x up, the way a real camera resolves it. Using +Y here would mirror the
    // image, and a mirrored render makes any text or logo on the model unreadable.
    right: [0, -1, 0],
    up: [0, 0, 1],
    forward: [1, 0, 0],
    note: "camera on -X looking +X; a face seen here is the model's -X side",
  },
  back: {
    right: [0, 1, 0],
    up: [0, 0, 1],
    forward: [-1, 0, 0],
    note: "camera on +X looking -X; a face seen here is the model's +X side",
  },
  left: {
    right: [1, 0, 0],
    up: [0, 0, 1],
    forward: [0, 1, 0],
    note: "camera on -Y looking +Y; a face seen here is the model's -Y side",
  },
  right: {
    right: [-1, 0, 0],
    up: [0, 0, 1],
    forward: [0, -1, 0],
    note: "camera on +Y looking -Y; a face seen here is the model's +Y side",
  },
  top: {
    right: [1, 0, 0],
    up: [0, 1, 0],
    forward: [0, 0, -1],
    note: "camera above +Z looking down; +X is right and +Y is up on screen",
  },
};

export const MODEL_VIEW_ORDER: readonly ModelViewName[] = ["front", "back", "left", "right", "top"];

export interface ViewVertex {
  position: readonly [number, number, number];
  normal?: readonly [number, number, number];
  uv?: readonly [number, number];
}

export interface ViewTexture {
  width: number;
  height: number;
  rgb: Uint8Array;
  alpha?: Uint8Array;
  alphaTest?: boolean;
}

export interface ViewMesh {
  vertices: readonly ViewVertex[];
  /** Three indices per triangle, into `vertices`. */
  triangles: readonly number[];
  texture?: ViewTexture | null;
  /** Flat colour when there is no texture, 0-255. */
  colour: readonly [number, number, number];
  /** Name for the info tile; not drawn on the geometry. */
  material?: string;
}

export interface ViewExtents {
  minRight: number;
  maxRight: number;
  minUp: number;
  maxUp: number;
  minForward: number;
  maxForward: number;
}

const PAD = 0.08;

/** Projected extents of every vertex, in the view's own axes. */
export function viewExtents(meshes: readonly ViewMesh[], view: ModelViewName): ViewExtents {
  const basis = MODEL_VIEWS[view];
  let minRight = Infinity;
  let maxRight = -Infinity;
  let minUp = Infinity;
  let maxUp = -Infinity;
  let minForward = Infinity;
  let maxForward = -Infinity;
  for (const mesh of meshes) {
    for (const vertex of mesh.vertices) {
      const r = dot(vertex.position, basis.right);
      const u = dot(vertex.position, basis.up);
      const f = dot(vertex.position, basis.forward);
      if (r < minRight) minRight = r;
      if (r > maxRight) maxRight = r;
      if (u < minUp) minUp = u;
      if (u > maxUp) maxUp = u;
      if (f < minForward) minForward = f;
      if (f > maxForward) maxForward = f;
    }
  }
  if (!Number.isFinite(minRight)) {
    return { minRight: -1, maxRight: 1, minUp: -1, maxUp: 1, minForward: -1, maxForward: 1 };
  }
  return { minRight, maxRight, minUp, maxUp, minForward, maxForward };
}

function dot(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** `stride` is the buffer's row width in pixels; a tile passes its size, a sheet passes its width. */
function put(
  fb: Uint8Array,
  stride: number,
  x: number,
  y: number,
  rgb: readonly [number, number, number],
): void {
  if (x < 0 || y < 0 || x >= stride || (y + 1) * stride * 3 > fb.length) return;
  const at = (y * stride + x) * 3;
  fb[at] = rgb[0];
  fb[at + 1] = rgb[1];
  fb[at + 2] = rgb[2];
}

function fill(fb: Uint8Array, size: number, rgb: readonly [number, number, number]): void {
  for (let i = 0; i < size * size; i++) {
    fb[i * 3] = rgb[0];
    fb[i * 3 + 1] = rgb[1];
    fb[i * 3 + 2] = rgb[2];
  }
}

/** Draws a straight line; used for the axis cross and ticks only. */
function line(
  fb: Uint8Array,
  stride: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rgb: readonly [number, number, number],
): void {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    put(fb, stride, Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), rgb);
  }
}

/** Blits text with the renderer's own 5x7 font, so a tile is readable without an image model. */
export function drawText(
  fb: Uint8Array,
  stride: number,
  text: string,
  x: number,
  y: number,
  rgb: readonly [number, number, number],
  scale = 1,
): void {
  // The 5x7 font is upper-case only; a lower-case glyph would render as a box.
  for (const [px, py] of glyphPixels(text.toUpperCase(), x, y, scale)) put(fb, stride, px, py, rgb);
}

/**
 * Rasterises one view into an RGB buffer.
 *
 * Orthographic on purpose: a perspective view would make the near face bigger and the agent
 * would read the silhouette wrong. Depth is affine in an orthographic projection, so the
 * barycentric interpolation below is exact rather than approximate.
 */
export function rasterizeView(
  meshes: readonly ViewMesh[],
  view: ModelViewName,
  size: number,
): Uint8Array {
  const basis = MODEL_VIEWS[view];
  const extents = viewExtents(meshes, view);
  const fb = new Uint8Array(size * size * 3);
  fill(fb, size, [22, 24, 28]);

  const span = Math.max(extents.maxRight - extents.minRight, extents.maxUp - extents.minUp, 1);
  const scale = (size * (1 - PAD * 2)) / span;
  const centreRight = (extents.minRight + extents.maxRight) / 2;
  const centreUp = (extents.minUp + extents.maxUp) / 2;
  const half = size / 2;
  const toX = (r: number): number => half + (r - centreRight) * scale;
  const toY = (u: number): number => half - (u - centreUp) * scale;

  // Light in view space: from upper-left-front. `abs` because VTX winding is not guaranteed.
  const light = normalize([-0.45, 0.55, 0.7]);
  const depth = new Float32Array(size * size).fill(Infinity);

  for (const mesh of meshes) {
    const count = mesh.triangles.length;
    for (let t = 0; t + 2 < count; t += 3) {
      const a = mesh.vertices[mesh.triangles[t]!]!;
      const b = mesh.vertices[mesh.triangles[t + 1]!]!;
      const c = mesh.vertices[mesh.triangles[t + 2]!]!;
      drawTriangle(fb, depth, size, basis, a, b, c, mesh, { toX, toY, light, scale });
    }
  }

  drawAxisCross(fb, size, meshes, basis, toX, toY);
  return fb;
}

interface Projector {
  toX: (right: number) => number;
  toY: (up: number) => number;
  light: readonly [number, number, number];
  scale: number;
}

function drawTriangle(
  fb: Uint8Array,
  depth: Float32Array,
  size: number,
  basis: ViewBasis,
  a: ViewVertex,
  b: ViewVertex,
  c: ViewVertex,
  mesh: ViewMesh,
  proj: Projector,
): void {
  const pa = projectPoint(a, basis);
  const pb = projectPoint(b, basis);
  const pc = projectPoint(c, basis);
  const ax = proj.toX(pa.r);
  const ay = proj.toY(pa.u);
  const bx = proj.toX(pb.r);
  const by = proj.toY(pb.u);
  const cx = proj.toX(pc.r);
  const cy = proj.toY(pc.u);

  const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (area === 0) return;

  let minX = Math.floor(Math.min(ax, bx, cx));
  let maxX = Math.ceil(Math.max(ax, bx, cx));
  let minY = Math.floor(Math.min(ay, by, cy));
  let maxY = Math.ceil(Math.max(ay, by, cy));
  minX = Math.max(0, minX);
  minY = Math.max(0, minY);
  maxX = Math.min(size - 1, maxX);
  maxY = Math.min(size - 1, maxY);

  const normal = faceNormal(a, b, c, basis, proj.light);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area;
      const w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const d = pa.f * w0 + pb.f * w1 + pc.f * w2;
      const at = y * size + x;
      if (d >= depth[at]!) continue;

      const rgb = sample(mesh, a, b, c, w0, w1, w2, normal);
      if (rgb === null) continue;
      depth[at] = d;
      fb[at * 3] = rgb[0];
      fb[at * 3 + 1] = rgb[1];
      fb[at * 3 + 2] = rgb[2];
    }
  }
}

function projectPoint(
  vertex: ViewVertex,
  basis: ViewBasis,
): { r: number; u: number; f: number } {
  return {
    r: dot(vertex.position, basis.right),
    u: dot(vertex.position, basis.up),
    f: dot(vertex.position, basis.forward),
  };
}

/** Two-sided Lambert with the normal turned into view space. */
function faceNormal(
  a: ViewVertex,
  b: ViewVertex,
  c: ViewVertex,
  basis: ViewBasis,
  light: readonly [number, number, number],
): number {
  const n = a.normal
    ? a.normal
    : normalize([
        (b.position[1] - a.position[1]) * (c.position[2] - a.position[2]) -
          (b.position[2] - a.position[2]) * (c.position[1] - a.position[1]),
        (b.position[2] - a.position[2]) * (c.position[0] - a.position[0]) -
          (b.position[0] - a.position[0]) * (c.position[2] - a.position[2]),
        (b.position[0] - a.position[0]) * (c.position[1] - a.position[1]) -
          (b.position[1] - a.position[1]) * (c.position[0] - a.position[0]),
      ]);
  const view = [dot(n, basis.right), dot(n, basis.up), -dot(n, basis.forward)] as const;
  const lambert = Math.abs(dot(view, light));
  return 0.32 + 0.68 * lambert;
}

function sample(
  mesh: ViewMesh,
  a: ViewVertex,
  b: ViewVertex,
  c: ViewVertex,
  w0: number,
  w1: number,
  w2: number,
  shade: number,
): [number, number, number] | null {
  const texture = mesh.texture;
  if (!texture) {
    return [shadeByte(mesh.colour[0], shade), shadeByte(mesh.colour[1], shade), shadeByte(mesh.colour[2], shade)];
  }
  const uvA = a.uv ?? [0, 0];
  const uvB = b.uv ?? [0, 0];
  const uvC = c.uv ?? [0, 0];
  const u = uvA[0] * w0 + uvB[0] * w1 + uvC[0] * w2;
  const v = uvA[1] * w0 + uvB[1] * w1 + uvC[1] * w2;
  const tx = Math.min(texture.width - 1, Math.max(0, Math.floor(wrap(u) * texture.width)));
  const ty = Math.min(texture.height - 1, Math.max(0, Math.floor(wrap(v) * texture.height)));
  const at = ty * texture.width + tx;
  if (texture.alphaTest && texture.alpha && texture.alpha[at]! < 128) return null;
  return [
    shadeByte(texture.rgb[at * 3]!, shade),
    shadeByte(texture.rgb[at * 3 + 1]!, shade),
    shadeByte(texture.rgb[at * 3 + 2]!, shade),
  ];
}

function wrap(value: number): number {
  const fract = value - Math.floor(value);
  return fract < 0 ? fract + 1 : fract;
}

function shadeByte(value: number, shade: number): number {
  return Math.max(0, Math.min(255, Math.round(value * shade)));
}

function normalize(v: readonly [number, number, number]): [number, number, number] {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

/**
 * The axis cross at the model origin. Without it the agent sees a shape but cannot map a
 * surface to a world direction, which is the whole question.
 */
function drawAxisCross(
  fb: Uint8Array,
  size: number,
  meshes: readonly ViewMesh[],
  basis: ViewBasis,
  toX: (right: number) => number,
  toY: (up: number) => number,
): void {
  const span = axisLength(meshes);
  const origin = [0, 0, 0] as const;
  const axes: Array<{ dir: [number, number, number]; rgb: [number, number, number]; label: string }> = [
    { dir: [1, 0, 0], rgb: [230, 70, 70], label: "X" },
    { dir: [0, 1, 0], rgb: [70, 210, 100], label: "Y" },
    { dir: [0, 0, 1], rgb: [80, 130, 240], label: "Z" },
  ];
  for (const axis of axes) {
    const tip: [number, number, number] = [
      origin[0] + axis.dir[0] * span,
      origin[1] + axis.dir[1] * span,
      origin[2] + axis.dir[2] * span,
    ];
    const from = projectPoint({ position: origin }, basis);
    const to = projectPoint({ position: tip }, basis);
    line(fb, size, toX(from.r), toY(from.u), toX(to.r), toY(to.u), axis.rgb);
    drawText(fb, size, axis.label, toX(to.r) + 2, toY(to.u) - 4, axis.rgb, 1);
  }
}

function cameraAxis(view: ModelViewName): string {
  return { front: "-X", back: "+X", left: "-Y", right: "+Y", top: "+Z" }[view];
}

function axisLength(meshes: readonly ViewMesh[]): number {
  let max = 1;
  for (const mesh of meshes) {
    for (const vertex of mesh.vertices) {
      max = Math.max(max, Math.abs(vertex.position[0]), Math.abs(vertex.position[1]), Math.abs(vertex.position[2]));
    }
  }
  return max * 0.35;
}

export interface SheetOptions {
  size?: number;
  columns?: number;
  title?: string;
  infoLines?: readonly string[];
}

/**
 * A labelled contact sheet: five views plus an info tile. The info tile carries the numbers
 * that decide placement (size, origin offsets) so one image answers "how big" and "which way".
 */
export function renderModelSheet(
  meshes: readonly ViewMesh[],
  options: SheetOptions = {},
): { png: Buffer; width: number; height: number; tiles: Array<{ view: ModelViewName | "info"; x: number; y: number }> } {
  const tile = options.size ?? 320;
  const columns = options.columns ?? 3;
  const views: Array<ModelViewName | "info"> = [...MODEL_VIEW_ORDER, "info"];
  const rows = Math.ceil(views.length / columns);
  const width = tile * columns;
  const height = tile * rows;
  const sheet = new Uint8Array(width * height * 3).fill(18);

  const tiles: Array<{ view: ModelViewName | "info"; x: number; y: number }> = [];
  for (let index = 0; index < views.length; index++) {
    const view = views[index]!;
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = col * tile;
    const y = row * tile;
    tiles.push({ view, x, y });

    const body =
      view === "info"
        ? drawInfoTile(tile, options.title ?? "model", options.infoLines ?? [])
        : rasterizeView(meshes, view, tile);
    blit(sheet, width, x, y, body, tile);
    if (view !== "info") {
      // Short and unambiguous: the tile name plus the world axis the camera sat on. The long
      // sentence lives in the tool's JSON, where it is not clipped by a 240 px tile.
      drawText(sheet, width, `${view} (cam ${cameraAxis(view)})`, x + 6, y + 6, [240, 240, 240], 2);
      drawText(sheet, width, "red +x  green +y  blue +z", x + 6, y + tile - 12, [150, 156, 168], 1);
    }
  }
  return { png: encodePng(sheet, width, height), width, height, tiles };
}

function drawInfoTile(size: number, title: string, lines: readonly string[]): Uint8Array {
  const tile = new Uint8Array(size * size * 3);
  fill(tile, size, [26, 28, 34]);
  drawText(tile, size, title.slice(0, Math.floor((size - 12) / 6)), 6, 6, [240, 240, 240], 2);
  let y = 26;
  for (const text of lines) {
    drawText(tile, size, text.slice(0, Math.floor((size - 12) / 6)), 6, y, [200, 206, 216], 1);
    y += 10;
    if (y > size - 12) break;
  }
  return tile;
}

function blit(
  sheet: Uint8Array,
  sheetWidth: number,
  x0: number,
  y0: number,
  body: Uint8Array,
  size: number,
): void {
  for (let y = 0; y < size; y++) {
    const from = y * size * 3;
    const to = ((y0 + y) * sheetWidth + x0) * 3;
    sheet.set(body.subarray(from, from + size * 3), to);
  }
}

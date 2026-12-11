/**
 * The model-view renderer: projection, depth and the axis convention.
 *
 * The point of these tests is the part that can be wrong invisibly: which world axis ends up
 * on screen, and which of two faces wins the depth test. A picture that "looks like a chair"
 * proves nothing; a red face at +X that must appear in the `back` tile proves the basis.
 */
import { describe, expect, it } from "vitest";
import {
  MODEL_VIEWS,
  MODEL_VIEW_ORDER,
  rasterizeView,
  renderModelSheet,
  viewExtents,
  type ViewMesh,
} from "../../src/models/typescript/render/modelviews.js";

/** A quad on the plane x = at, spanning y and z, with a flat colour. */
function quadX(at: number, colour: [number, number, number]): ViewMesh {
  return {
    vertices: [
      { position: [at, -10, -10] },
      { position: [at, 10, -10] },
      { position: [at, 10, 10] },
      { position: [at, -10, 10] },
    ],
    triangles: [0, 1, 2, 0, 2, 3],
    colour,
    texture: null,
  };
}

/** Average colour of the drawn pixels, ignoring the background. */
function drawnColour(fb: Uint8Array, background: [number, number, number]): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i < fb.length; i += 3) {
    if (fb[i] === background[0] && fb[i + 1] === background[1] && fb[i + 2] === background[2]) continue;
    r += fb[i]!;
    g += fb[i + 1]!;
    b += fb[i + 2]!;
    n += 1;
  }
  return n === 0 ? [0, 0, 0] : [r / n, g / n, b / n];
}

describe("model views", () => {
  it("keeps every basis orthonormal and right-handed", () => {
    for (const view of MODEL_VIEW_ORDER) {
      const { right, up, forward } = MODEL_VIEWS[view];
      const dot = (a: readonly number[], b: readonly number[]): number =>
        a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
      expect(dot(right, up)).toBe(0);
      expect(dot(right, forward)).toBe(0);
      expect(dot(up, forward)).toBe(0);
      expect(Math.hypot(...right)).toBeCloseTo(1);
      expect(Math.hypot(...up)).toBeCloseTo(1);
      expect(Math.hypot(...forward)).toBeCloseTo(1);
    }
  });

  it("projects extents in the view's own axes", () => {
    const meshes = [quadX(0, [255, 255, 255])];
    // The quad is 20 wide on Y and 20 tall on Z, flat on X.
    const back = viewExtents(meshes, "back");
    expect(back.maxRight - back.minRight).toBe(20);
    expect(back.maxUp - back.minUp).toBe(20);
    expect(back.maxForward - back.minForward).toBe(0);
    // Looking down from +Z: screen right is +X, screen up is +Y. The quad is flat on X, so
    // the horizontal extent is zero and the vertical is its 20 units of Y.
    const top = viewExtents(meshes, "top");
    expect(top.maxRight - top.minRight).toBe(0);
    expect(top.maxUp - top.minUp).toBe(20);
  });

  it("draws the +X face in `back` and the -X face in `front`", () => {
    // Two parallel quads: red at +X, blue at -X. `back` looks down -X from +X, so the red
    // quad is nearer and must win; `front` looks down +X, so blue wins.
    const meshes = [quadX(10, [240, 40, 40]), quadX(-10, [40, 60, 240])];
    const background: [number, number, number] = [22, 24, 28];

    const back = drawnColour(rasterizeView(meshes, "back", 120), background);
    expect(back[0]).toBeGreaterThan(back[2]);

    const front = drawnColour(rasterizeView(meshes, "front", 120), background);
    expect(front[2]).toBeGreaterThan(front[0]);
  });

  it("puts a feature at -Y on the right of the front tile", () => {
    // The mirror test. A backrest at -Y must appear on the right when the camera sits on -X:
    // screen right = forward x up = -Y. The engine's measured bench row says the same
    // ("backrest at -Y, screen right"), so a flip here would silently invert every facing
    // conclusion the agent draws.
    // A panel in the plane x = 0, so it is face-on to the front camera, sitting at -Y.
    const backrest: ViewMesh = {
      vertices: [
        { position: [0, -15, 20] },
        { position: [0, -9, 20] },
        { position: [0, -9, 40] },
        { position: [0, -15, 40] },
      ],
      triangles: [0, 1, 2, 0, 2, 3],
      colour: [230, 230, 230],
      texture: null,
    };
    const seat: ViewMesh = {
      vertices: [
        { position: [0, -15, 0] },
        { position: [0, 15, 0] },
        { position: [0, 15, 4] },
        { position: [0, -15, 4] },
      ],
      triangles: [0, 1, 2, 0, 2, 3],
      colour: [90, 90, 90],
      texture: null,
    };
    const size = 120;
    const fb = rasterizeView([seat, backrest], "front", size);
    // Top quarter = the backrest only; the seat is a thin plane at z = 0.
    let sumX = 0;
    let n = 0;
    for (let y = 0; y < size * 0.3; y++) {
      for (let x = 0; x < size; x++) {
        const at = (y * size + x) * 3;
        if (fb[at]! > 120 && fb[at + 1]! > 120 && fb[at + 2]! > 120) {
          sumX += x;
          n += 1;
        }
      }
    }
    expect(n).toBeGreaterThan(0);
    expect(sumX / n).toBeGreaterThan(size / 2);
  });

  it("composes a labelled sheet with one tile per view plus info", () => {
    const meshes = [quadX(0, [200, 200, 200])];
    const sheet = renderModelSheet(meshes, {
      size: 100,
      title: "probe",
      infoLines: ["size 20 20 0"],
    });
    expect(sheet.width).toBe(300);
    expect(sheet.height).toBe(200);
    expect(sheet.tiles.map((tile) => tile.view)).toEqual([...MODEL_VIEW_ORDER, "info"]);
    expect(sheet.png.length).toBeGreaterThan(1000);
  });
});

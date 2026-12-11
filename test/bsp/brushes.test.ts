/**
 * The detail layer survives compiled, as a brush flag.
 *
 * `func_detail` entities are removed by vbsp, which is why an entity census of a BSP shows
 * zero. The brushes keep `CONTENTS_DETAIL`, so the layer is still countable. This is the
 * cross-check for the VDC dissection tables: they report entities from decompiled sources,
 * this reports brushes in the shipped map.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readBrushes, CONTENTS_DETAIL } from "../../src/maps/typescript/bsp/brushes.js";
import { config, has } from "../support/env.js";

const hotel = config.gameDir ? join(config.gameDir, "maps", "c1m1_hotel.bsp") : null;
const present = has.gameContent && hotel !== null && existsSync(hotel);

describe("brush census", () => {
  it("defines the detail bit vbsp sets on a merged func_detail brush", () => {
    expect(CONTENTS_DETAIL).toBe(0x0800_0000);
  });

  it.skipIf(!present)("counts the detail layer the entity lump has lost", () => {
    const report = readBrushes(hotel!);
    expect(report.total).toBeGreaterThan(1_000);
    expect(report.detail).toBeGreaterThan(0);
    expect(report.structural).toBeGreaterThan(0);
    expect(report.detail + report.structural).toBe(report.total);
    expect(report.contents.length).toBeGreaterThan(0);
  });
});

/**
 * A survey of a real hotel must show the hotel, not one box.
 *
 * Before this test, `plan_from_map` hardcoded `enterable: false`, split rooms only at nav door
 * tags (which stock meshes often lack) and never filled entrances: c1m1 came back as one
 * enterable building, one floor, no doors. The survey now splits rooms at height steps, stacks
 * overlapping footprints into one building, and turns door entities into entrances.
 */
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { planFromMapTool } from "../../src/plan/typescript/tools/planfrommap.js";
import { MapPlanSchema, checkMapPlan } from "../../src/plan/typescript/tools/mapplan.js";
import { config, has, ctx } from "../support/env.js";

const scratch = mkdtempSync(join(tmpdir(), "l4d2-plan-survey-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const hotel = config.gameDir ? join(config.gameDir, "maps", "c1m1_hotel.bsp") : null;
const present = has.gameContent && hotel !== null && existsSync(hotel);

describe("a survey of a compiled chapter", () => {
  it.skipIf(!present)("keeps the floors and the entrances the hotel has", async () => {
    const out = join(scratch, "survey-c1m1.test.json");
    await planFromMapTool.handler({ bsp: hotel, out, confirm: true } as never, ctx as never);
    const parsed = MapPlanSchema.parse(JSON.parse(readFileSync(out, "utf8")));
    const enterable = parsed.buildings.filter((building) => building.enterable);
    expect(parsed.buildings.length).toBeGreaterThan(20);
    expect(enterable.length).toBeGreaterThan(0);
    expect(parsed.buildings.some((building) => building.floors >= 2)).toBe(true);
    expect(parsed.buildings.reduce((sum, building) => sum + building.entrances.length, 0)).toBeGreaterThan(0);
    const check = checkMapPlan(out, parsed);
    expect(check.ok, check.findings.map((finding) => finding.message).join(" | ")).toBe(true);
  });
});

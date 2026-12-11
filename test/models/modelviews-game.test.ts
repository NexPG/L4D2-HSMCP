/**
 * A model whose `.mdl` and its `.vvd`/`.vtx` live in different mounted archives.
 *
 * `model-1.mdl` is in the base game, but the renderer used to read only `left4dead2/pak01_dir.vpk`
 * and reported "nothing to render" for a model that is installed and drawable. The game mounts
 * the `left4dead2_dlc*` archives too; the renderer's content chain now does the same.
 */
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderModelViewsTool } from "../../src/models/typescript/tools/modelviews.js";
import { has, ctx } from "../support/env.js";

describe.skipIf(!has.gameContent)("a model from the DLC content chain", () => {
  it("renders the lamp and the truck that the base archive alone could not", async () => {
    for (const model of ["models/props_misc/lamp-1.mdl", "models/props_vehicles/semi_truck3.mdl"]) {
      const out = join(tmpdir(), `modelviews-test-${model.includes("lamp") ? "lamp" : "truck"}.png`);
      const r = (await renderModelViewsTool.handler(
        { model, size: 160, out } as never,
        ctx as never,
      )) as { found: boolean; size: number[]; triangles: number };
      expect(r.found, model).toBe(true);
      expect(r.size.every((n) => n > 0), model).toBe(true);
      expect(r.triangles, model).toBeGreaterThan(0);
    }
  }, 120_000);
});

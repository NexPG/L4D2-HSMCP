/**
 * Material sets: the six-face skybox and reskin packs that are hundreds of nearly identical
 * VMTs. The guard, the dry run and per-file parse validation are the assertions that matter.
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { writeMaterialSetTool } from "../../src/textures/typescript/tools/materialset.js";
import { ctx as sharedCtx } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;
const scratch = mkdtempSync(join(tmpdir(), "hammer-materialset-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const TEMPLATE = '"UnlitGeneric"\n{\n\t"$basetexture" "skybox/{name}_hdrbk"\n}\n';

describe("write_material_set", () => {
  it("dry-runs, then writes parsed files and refuses an existing path", async () => {
    const template = join(scratch, "template.vmt");
    writeFileSync(template, TEMPLATE);
    const outDir = join(scratch, "out");

    const dry = (await writeMaterialSetTool.handler(
      { template, names: ["sky_a", "sky_b"], outDir, pattern: "{name}.vmt", dryRun: true } as never,
      ctx,
    )) as { written: string[]; dryRun: boolean };
    expect(dry.dryRun).toBe(true);
    expect(dry.written).toEqual(["sky_a.vmt", "sky_b.vmt"]);
    expect(existsSync(join(outDir, "sky_a.vmt"))).toBe(false);

    const written = (await writeMaterialSetTool.handler(
      { template, names: ["sky_a", "sky_b"], outDir, pattern: "{name}.vmt", confirm: true } as never,
      ctx,
    )) as { written: string[]; skipped: Array<{ path: string; why: string }> };
    expect(written.written).toEqual(["sky_a.vmt", "sky_b.vmt"]);
    expect(readFileSync(join(outDir, "sky_b.vmt"), "utf8")).toContain("skybox/sky_b_hdrbk");

    const again = (await writeMaterialSetTool.handler(
      { template, names: ["sky_a"], outDir, pattern: "{name}.vmt", confirm: true } as never,
      ctx,
    )) as { skipped: Array<{ path: string; why: string }> };
    expect(again.skipped[0]?.why).toMatch(/exists/);
  });

  it("refuses a name that would escape the output directory", async () => {
    const template = join(scratch, "template.vmt");
    const r = (await writeMaterialSetTool.handler(
      { template, names: ["../escape"], outDir: join(scratch, "out2"), confirm: true } as never,
      ctx,
    )) as { skipped: Array<{ path: string; why: string }> };
    expect(r.skipped[0]?.why).toMatch(/path separator/);
  });
});

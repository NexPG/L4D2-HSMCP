/**
 * Renaming a compiled map, and the reason the oracle is not the tool's own output.
 *
 * `bsp_rename` prints `Done!` and exits 0 on a run where it renamed nothing at all. That is
 * not hypothetical: it is what the first working version of this wrapper did, for a full
 * afternoon, because it handed the tool an absolute path. So the assertion here is on the
 * pakfile read back by `read_pakfile` -- a different reader, on the bytes that were written.
 */
import { copyFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { runBspRename } from "../../src/maps/typescript/tools/rename.js";
import { readPakfile } from "../../src/maps/typescript/tools/measure.js";
import { ctx as sharedCtx, has } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;
const scratch = mkdtempSync(join(tmpdir(), "hammer-rename-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const PROBE = join(process.cwd(), "test", "fixtures", "hmcp_probe.bsp");

/** The packed paths of a .bsp, read by a tool that had nothing to do with writing them. */
const packedIn = async (bsp: string): Promise<string[]> => {
  const r = (await readPakfile.handler({ path: bsp, limit: 50 } as never, ctx)) as unknown as {
    largest: Array<{ name: string }>;
  };
  return r.largest.map((f) => f.name);
};

const rename = async (
  bsp: string,
  newName: string,
  engine: "native" | "external" = "native",
): Promise<Record<string, unknown>> =>
  (await runBspRename.handler({ bsp, newName, engine, confirm: true } as never, ctx)) as never;

describe.skipIf(!has.sidecar)("run_bsp_rename without an external binary", () => {
  it("rewrites the packed map paths with the bundled reader", async () => {
    const dir = mkdtempSync(join(scratch, "native-"));
    const bsp = join(dir, "hmcp_probe.bsp");
    copyFileSync(PROBE, bsp);
    const before = await packedIn(bsp);
    expect(before.length).toBeGreaterThan(0);
    expect(before.every((name) => name.startsWith("materials/maps/hmcp_probe/"))).toBe(true);

    const r = await rename(bsp, "native_probe");
    expect(r.ok).toBe(true);
    expect(r.tool).toBe("native-pakfile");
    expect(r.renamed).toBe(join(dir, "native_probe.bsp"));
    const after = await packedIn(r.renamed as string);
    expect(after).toHaveLength(before.length);
    expect(after.every((name) => name.startsWith("materials/maps/native_probe/"))).toBe(true);
    // The input is never overwritten.
    expect(existsSync(bsp)).toBe(true);
  });
});

describe("run_bsp_rename", () => {
  it("refuses a name Source could not resolve", async () => {
    // The name is not decoration: it is what the engine looks packed content up by, and
    // what a console command has to be able to say.
    const bsp = join(scratch, "hmcp_probe.bsp");
    copyFileSync(PROBE, bsp);
    await expect(rename(bsp, "rp bronx/day")).rejects.toThrow(/not a usable map name/);
  });

  it("refuses to overwrite a map that is already there", async () => {
    const bsp = join(scratch, "source.bsp");
    copyFileSync(PROBE, bsp);
    writeFileSync(join(scratch, "taken.bsp"), "hours of work\n");
    await expect(rename(bsp, "taken")).rejects.toThrow(/already exists/);
  });

  it.skipIf(!has.bspRename)("renames the map and the content packed inside it", async () => {
    const dir = mkdtempSync(join(scratch, "run-"));
    const bsp = join(dir, "hmcp_probe.bsp");
    copyFileSync(PROBE, bsp);

    // The probe's packed content carries the map's name. The fixture has both the LDR and
    // HDR cubemap; the assertion is about the path, not the count.
    const before = await packedIn(bsp);
    expect(before.length).toBeGreaterThan(0);
    expect(before.every((name) => name.startsWith("materials/maps/hmcp_probe/"))).toBe(true);

    const r = await rename(bsp, "rp_probe_renamed");
    expect(r.ok).toBe(true);
    expect(r.renamed).toBe(join(dir, "rp_probe_renamed.bsp"));

    // The whole point, checked by a different reader: the packed path moved with the map.
    const renamedPacked = await packedIn(r.renamed as string);
    expect(renamedPacked).toHaveLength(before.length);
    expect(renamedPacked.every((name) => name.startsWith("materials/maps/rp_probe_renamed/"))).toBe(
      true,
    );

    // And the source is untouched -- this creates, it does not rename in place.
    expect(existsSync(bsp)).toBe(true);
    expect(await packedIn(bsp)).toEqual(before);
  }, 120_000);
});

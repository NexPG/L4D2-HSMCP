/**
 * Bulk binary audit: one call must see every binary family in a VPK and surface a parse
 * failure that a header-only reader misses.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { writeVpk } from "../../src/formats/typescript/formats/vpk.js";
import { checkAddonBinariesTool } from "../../src/packages/typescript/tools/binaries.js";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { ctx as sharedCtx, has } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;
const scratch = mkdtempSync(join(tmpdir(), "hammer-binaries-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

function wav(): Buffer {
  const data = Buffer.alloc(4410);
  const head = Buffer.alloc(44);
  head.write("RIFF", 0, "latin1");
  head.writeUInt32LE(36 + data.length, 4);
  head.write("WAVEfmt ", 8, "latin1");
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(22050, 24);
  head.writeUInt32LE(44100, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36, "latin1");
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

describe.skipIf(!has.sidecar)("check_addon_binaries", () => {
  it("counts each family and reports a VTF whose resource table is corrupt", async () => {
    const badVtf = readFileSync(join(process.cwd(), "test", "fixtures", "hmcp_bad_sheet.vtf"));
    const built = writeVpk(new Map<string, Buffer>([
      ["materials/particle/bad.vtf", badVtf],
      ["sound/test/click.wav", wav()],
    ]));
    const path = join(scratch, "binaries.vpk");
    writeFileSync(path, built.dir);

    const r = (await checkAddonBinariesTool.handler({ path, details: true }, ctx)) as {
      entries: number;
      totals: Record<string, number>;
      problems: Array<{ path: string; error: string }>;
      details: { sounds: Array<{ gameReady: boolean; sampleRate: number }> };
    };
    expect(r.entries).toBe(2);
    expect(r.totals.textures).toBe(1);
    expect(r.totals.sounds).toBe(1);
    expect(r.details.sounds[0]).toMatchObject({ gameReady: true, sampleRate: 22050 });
    expect(r.problems.some((p) => /Duplicate sequence number/.test(p.error))).toBe(true);
  });
});

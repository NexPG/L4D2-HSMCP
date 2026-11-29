/**
 * Lump patches: an add-on can replace one compiled lump of a stock map without shipping a
 * BSP. The header fields and the map-revision match are the facts that decide whether the
 * engine applies the patch.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { readLumpPatchTool, writeLumpPatchTool } from "../../src/maps/typescript/tools/lumppatch.js";
import { readHeader } from "../../src/maps/typescript/bsp/header.js";
import { ctx as sharedCtx } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;
const scratch = mkdtempSync(join(tmpdir(), "hammer-lumppatch-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const PROBE = join(process.cwd(), "test", "fixtures", "hmcp_probe.bsp");

describe("lump patch", () => {
  it("reads the five header fields and previews the entity payload", async () => {
    const payload = Buffer.from('"worldspawn"\n{\n}\n', "utf8");
    const bytes = Buffer.alloc(20 + payload.length);
    bytes.writeUInt32LE(20, 0);
    bytes.writeUInt32LE(0, 4);
    bytes.writeUInt32LE(3, 8);
    bytes.writeUInt32LE(payload.length, 12);
    bytes.writeUInt32LE(1234, 16);
    payload.copy(bytes, 20);
    const path = join(scratch, "probe_l_0.lmp");
    writeFileSync(path, bytes);

    const r = (await readLumpPatchTool.handler({ path } as never, ctx)) as {
      bspVersion: number;
      lumpIndex: number;
      payloadLength: number;
      mapRevision: number;
      preview: string;
    };
    expect(r.bspVersion).toBe(20);
    expect(r.lumpIndex).toBe(0);
    expect(r.payloadLength).toBe(payload.length);
    expect(r.mapRevision).toBe(1234);
    expect(r.preview).toContain("worldspawn");
  });

  it("writes a patch whose revision comes from the target BSP", async () => {
    const payload = join(scratch, "entities.txt");
    writeFileSync(payload, '"worldspawn"\n{\n}\n');
    const out = join(scratch, "generated_l_0.lmp");
    const header = readHeader(PROBE);

    const written = (await writeLumpPatchTool.handler(
      { bsp: PROBE, lump: 0, payload, out, confirm: true } as never,
      ctx,
    )) as { mapRevision: number; lumpVersion: number; payloadBytes: number };
    expect(written.mapRevision).toBe(header.mapRevision);
    const bytes = readFileSync(out);
    expect(bytes.readUInt32LE(16)).toBe(header.mapRevision);
    expect(bytes.readUInt32LE(4)).toBe(0);

    const read = (await readLumpPatchTool.handler({ path: out, bsp: PROBE } as never, ctx)) as {
      matchesRevision: boolean;
    };
    expect(read.matchesRevision).toBe(true);
  });
});

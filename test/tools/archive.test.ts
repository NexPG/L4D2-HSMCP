/**
 * Nested archives: a .7z that lives inside a VPK cannot be opened by read_vpk alone.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { writeVpk } from "../../src/formats/typescript/formats/vpk.js";
import { extractNestedArchiveTool } from "../../src/packages/typescript/tools/archive.js";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { ctx as sharedCtx, has } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;
const scratch = mkdtempSync(join(tmpdir(), "hammer-archive-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe.skipIf(!has.sidecar)("extract_nested_archive", () => {
  it("lists members of a .7z stored inside a VPK and extracts them when confirmed", async () => {
    const sevenZip = readFileSync(join(process.cwd(), "test", "fixtures", "hmcp_nested.7z"));
    const built = writeVpk(new Map([["anims/source.7z", sevenZip]]));
    const vpk = join(scratch, "outer.vpk");
    writeFileSync(vpk, built.dir);

    const listed = (await extractNestedArchiveTool.handler(
      { vpk, entry: "anims/source.7z" },
      ctx,
    )) as { members: Array<{ name: string }>; written: string[]; into: string | null };
    expect(listed.members.map((m) => m.name)).toContain("anims/idle.dmx");
    expect(listed.written).toEqual([]);
    expect(listed.into).toBeNull();

    const into = join(scratch, "extracted");
    const extracted = (await extractNestedArchiveTool.handler(
      { vpk, entry: "anims/source.7z", into, confirm: true },
      ctx,
    )) as { written: string[]; into: string };
    expect(extracted.written).toContain("anims/idle.dmx");
    expect(readFileSync(join(into, "anims", "idle.dmx"), "utf8")).toContain("dmx");
  });

  it("refuses extraction without confirm", async () => {
    const sevenZip = readFileSync(join(process.cwd(), "test", "fixtures", "hmcp_nested.7z"));
    const built = writeVpk(new Map([["anims/source.7z", sevenZip]]));
    const vpk = join(scratch, "unconfirmed.vpk");
    writeFileSync(vpk, built.dir);
    await expect(
      extractNestedArchiveTool.handler(
        { vpk, entry: "anims/source.7z", into: join(scratch, "no") },
        ctx,
      ),
    ).rejects.toThrow(/confirm/);
  });
});

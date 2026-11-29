/**
 * Compiled scripts are not decompiled here. The useful answer is where a readable source
 * lives, including the case the game install cannot answer: an add-on shipping its own
 * `.nut` next to a `.nuc`.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { writeVpk } from "../../src/formats/typescript/formats/vpk.js";
import { readNucSourceTool } from "../../src/scripts/typescript/tools/nucsource.js";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { ctx as sharedCtx, has } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;
const scratch = mkdtempSync(join(tmpdir(), "hammer-nucsource-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe.skipIf(!has.gameContent)("read_nuc_source", () => {
  it("finds a plaintext .nut shipped beside a .nuc inside an add-on VPK", async () => {
    const nut = 'printl( "loaded" );\nfunction OnBeginCustomFinaleStage( num, type ) {}\n';
    const built = writeVpk(
      new Map<string, Buffer>([
        ["scripts/vscripts/hmcp_probe_finale.nuc", Buffer.from([1, 2, 3, 4])],
        ["scripts/vscripts/hmcp_probe_finale.nut", Buffer.from(nut, "utf8")],
      ]),
    );
    const path = join(scratch, "addon.vpk");
    writeFileSync(path, built.dir);
    const r = (await readNucSourceTool.handler(
      { name: "hmcp_probe_finale", vpk: path },
      ctx,
    )) as {
      nucPath: string | null;
      nucBytes: number;
      sourcePath: string | null;
      functions: string[];
      strings: string[];
      note: string;
    };
    expect(r.nucPath).toContain("hmcp_probe_finale.nuc");
    expect(r.nucBytes).toBe(4);
    expect(r.sourcePath).toContain("hmcp_probe_finale.nut");
    expect(r.functions).toContain("OnBeginCustomFinaleStage");
    expect(r.strings).toContain("loaded");
    expect(r.note).toMatch(/add-on VPK/);
  });
});

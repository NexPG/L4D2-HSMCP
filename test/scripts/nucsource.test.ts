/**
 * The `.nuc` answer without a decompiler: L4D2 encrypts compiled scripts with ICE, but Valve
 * ships many of the same scripts as plaintext under sdk_content. The tool must find the
 * compiled file and that source, and must never claim it read bytecode.
 */
import { describe, expect, it } from "vitest";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { readNucSourceTool } from "../../src/scripts/typescript/tools/nucsource.js";
import { ctx as sharedCtx, has } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;

type Result = {
  name: string;
  nucPath: string | null;
  nucBytes: number;
  sourcePath: string | null;
  functions: string[];
  strings: string[];
  iceKey: string;
  note: string;
};

describe.skipIf(!has.gameContent)("read_nuc_source", () => {
  it("finds a compiled script and the plaintext source Valve ships", async () => {
    const result = (await readNucSourceTool.handler({ name: "base_helicopter" } as never, ctx)) as unknown as Result;
    expect(result.nucPath).toBe("scripts/vscripts/base_helicopter.nuc");
    expect(result.nucBytes).toBeGreaterThan(0);
    expect(result.sourcePath).toMatch(/sdk_content[\\/]scripting[\\/].*base_helicopter\.nut$/i);
    expect(result.functions).toContain("GetChopperIndex");
    expect(result.functions).toContain("SummonHelicopter");
    expect(result.iceKey).toBe("SDhfi878");
    expect(result.note).not.toContain("decompiled");
  }, 60_000);

  it("reports an unknown script without inventing a source", async () => {
    const result = (await readNucSourceTool.handler(
      { name: "no_such_stock_script_xyz" } as never,
      ctx,
    )) as unknown as Result;
    expect(result.nucPath).toBeNull();
    expect(result.sourcePath).toBeNull();
    expect(result.functions).toEqual([]);
    expect(result.note).toContain("no scripts/vscripts");
  }, 60_000);
});

/**
 * Lump patch files (`<map>_l_<lump>.lmp`).
 *
 * Source can patch a compiled BSP by shipping one lump separately: the engine reads the
 * patch's 20-byte header and replaces that lump at load time. This is how an add-on changes
 * a stock map's entities without shipping or recompiling the BSP. The header is five
 * little-endian uint32s: BSP version, lump index, lump version, payload length, map revision.
 * The shape was confirmed against the Source documentation and a public patch generator,
 * and against the real `c5m2_park_l_0.lmp` in the Workshop study.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { assertWritable } from "../../../core/typescript/fs/guard.js";
import { CONFIRM, resolveInput } from "../../../core/typescript/tools/paths.js";
import { readHeader } from "../bsp/header.js";

const HEADER_BYTES = 20;

export const readLumpPatchTool = defineTool({
  name: "read_lump_patch",
  description:
    "Reads a BSP lump patch (.lmp): BSP version, lump index, lump version, payload length, " +
    "the map revision it was made for and a text preview when the payload is the entity lump. " +
    "With a `bsp` path it also says whether the patch's revision matches the map it would " +
    "patch. Read-only, no BSP is modified.",
  realm: "map",
  inputSchema: {
    path: z.string().describe("Path to the .lmp, absolute or relative to the repo root."),
    bsp: z.string().optional().describe("Optional target .bsp to compare mapRevision and lump size."),
  },
  outputSchema: {
    path: z.string(),
    bspVersion: z.number(),
    lumpIndex: z.number(),
    lumpVersion: z.number(),
    payloadLength: z.number(),
    mapRevision: z.number(),
    payloadBytes: z.number(),
    preview: z.string(),
    target: z.string().nullable(),
    matchesRevision: z.boolean().nullable(),
    note: z.string(),
  },
  handler: (args, ctx) => {
    const path = resolveInput(args.path, ctx.config);
    const bytes = readFileSync(path);
    if (bytes.length < HEADER_BYTES) throw new Error(`${path} is too short to be a lump patch`);
    const bspVersion = bytes.readUInt32LE(0);
    const lumpIndex = bytes.readUInt32LE(4);
    const lumpVersion = bytes.readUInt32LE(8);
    const payloadLength = bytes.readUInt32LE(12);
    const mapRevision = bytes.readUInt32LE(16);
    const payload = bytes.subarray(HEADER_BYTES);
    if (payload.length !== payloadLength) {
      throw new Error(
        `${path} declares ${payloadLength} payload bytes but carries ${payload.length}`,
      );
    }
    const target = args.bsp !== undefined ? resolveInput(args.bsp, ctx.config) : null;
    const matchesRevision = target !== null && existsSync(target) ? readHeader(target).mapRevision === mapRevision : null;
    return {
      path,
      bspVersion,
      lumpIndex,
      lumpVersion,
      payloadLength,
      mapRevision,
      payloadBytes: payload.length,
      preview: payload.subarray(0, 400).toString("utf8").replace(/\0/g, ""),
      target,
      matchesRevision,
      note:
        matchesRevision === false
          ? "the patch was made for a different map revision; the engine will not apply it"
          : "a lump patch replaces one compiled lump at load time, without recompiling the map",
    };
  },
});

export const writeLumpPatchTool = defineTool({
  name: "write_lump_patch",
  description:
    "Writes a BSP lump patch from a payload file and the BSP it targets. Takes BSP version, " +
    "lump index/version and map revision from the BSP's own header, so the patch cannot claim " +
    "the wrong revision. The usual name is <map>_l_<lump>.lmp. Guarded write, confirm required.",
  realm: "map",
  guarded: true,
  inputSchema: {
    bsp: z.string().describe("The .bsp this patch targets."),
    lump: z.number().int().min(0).max(63).describe("Lump index, e.g. 0 for ENTITIES."),
    payload: z.string().describe("Path to the replacement lump bytes."),
    out: z.string().optional().describe("Where to write the .lmp. Required for an actual write."),
    confirm: CONFIRM,
  },
  outputSchema: {
    out: z.string(),
    bsp: z.string(),
    lump: z.number(),
    bspVersion: z.number(),
    lumpVersion: z.number(),
    mapRevision: z.number(),
    payloadBytes: z.number(),
  },
  handler: (args, ctx) => {
    if (args.confirm !== true) throw new Error("writing a lump patch needs confirm: true");
    if (args.out === undefined) throw new Error("an `out` path is required to write a lump patch");
    const bsp = resolveInput(args.bsp, ctx.config);
    const payloadPath = resolveInput(args.payload, ctx.config);
    const out = assertWritable(resolveInput(args.out, ctx.config), ctx.config);
    if (existsSync(out)) throw new Error(`${out} already exists; remove it before writing a patch`);
    const header = readHeader(bsp);
    const descriptor = header.lumps[args.lump];
    if (!descriptor || descriptor.length === 0) throw new Error(`lump ${args.lump} is empty in ${bsp}`);
    const payload = readFileSync(payloadPath);
    const bytes = Buffer.alloc(HEADER_BYTES + payload.length);
    bytes.writeUInt32LE(header.version, 0);
    bytes.writeUInt32LE(args.lump, 4);
    bytes.writeUInt32LE(descriptor.version, 8);
    bytes.writeUInt32LE(payload.length, 12);
    bytes.writeUInt32LE(header.mapRevision, 16);
    payload.copy(bytes, HEADER_BYTES);
    writeFileSync(out, bytes);
    return {
      out,
      bsp,
      lump: args.lump,
      bspVersion: header.version,
      lumpVersion: descriptor.version,
      mapRevision: header.mapRevision,
      payloadBytes: payload.length,
    };
  },
});

export const lumpPatchTools = [readLumpPatchTool, writeLumpPatchTool];

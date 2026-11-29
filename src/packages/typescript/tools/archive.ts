/**
 * A nested archive inside a Workshop VPK.
 *
 * Some published add-ons ship compiled model/animation sources inside a `.7z` that lives as
 * a VPK entry. No tool can open it while it is a byte range inside another archive. This
 * copies the member to the server's state directory, then uses the Python sidecar's py7zr
 * verb to list or extract it. Extraction is guarded and confirmed; listing is read-only.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { assertWritable } from "../../../core/typescript/fs/guard.js";
import { callSidecar } from "../../../core/typescript/sidecar/client.js";
import { CONFIRM, resolveInput } from "../../../core/typescript/tools/paths.js";
import { openVpk } from "../../../formats/typescript/formats/vpkio.js";
import { readVpkEntry } from "../../../formats/typescript/formats/vpk.js";

export const extractNestedArchiveTool = defineTool({
  name: "extract_nested_archive",
  description:
    "Lists or extracts a nested .7z archive stored as a VPK entry. Without `into` it only " +
    "lists members; with `into` it extracts them into a writable directory and requires " +
    "confirm. Uses py7zr through the sidecar, not a second archive parser. No vpk.exe and " +
    "no game install needed.",
  realm: "local",
  guarded: true,
  inputSchema: {
    vpk: z.string().describe("Path to the outer .vpk."),
    entry: z.string().describe("Path of the .7z entry inside it."),
    into: z.string().optional().describe("Writable directory to extract into. Omit to list only."),
    confirm: CONFIRM,
  },
  outputSchema: {
    vpk: z.string(),
    entry: z.string(),
    bytes: z.number(),
    members: z.array(z.object({ name: z.string(), bytes: z.number(), directory: z.boolean() })),
    written: z.array(z.string()),
    into: z.string().nullable(),
    note: z.string(),
  },
  handler: async (args, ctx) => {
    const vpkPath = resolveInput(args.vpk, ctx.config);
    const { archive, openArchive } = openVpk(vpkPath);
    const entry = archive.entries.find((e) => e.path === args.entry);
    if (!entry) throw new Error(`${args.entry} is not an entry of ${vpkPath}`);
    if (!entry.path.toLowerCase().endsWith(".7z")) {
      throw new Error(`${entry.path} is not a .7z archive`);
    }
    const data = readVpkEntry(archive, entry, openArchive);
    const digest = createHash("sha256").update(data).digest("hex").slice(0, 16);
    const tempDir = assertWritable(join(ctx.config.stateDir, "tmp"), ctx.config);
    mkdirSync(tempDir, { recursive: true });
    const temp = join(tempDir, `nested-${digest}.7z`);
    writeFileSync(temp, data);

    const into = args.into !== undefined ? assertWritable(resolveInput(args.into, ctx.config), ctx.config) : null;
    if (into !== null && args.confirm !== true) {
      throw new Error("extracting a nested archive needs confirm: true");
    }
    const reply = (await callSidecar(
      "archive_7z",
      { path: temp, ...(into !== null ? { into } : {}) },
      ctx.config,
      120_000,
    )) as {
      members: Array<{ name: string; bytes: number; directory: boolean }>;
      written: string[];
    };

    return {
      vpk: vpkPath,
      entry: entry.path,
      bytes: data.length,
      members: reply.members,
      written: into === null ? [] : reply.written,
      into,
      note:
        into === null
          ? "members listed only; pass `into` and confirm to extract"
          : `extracted into ${into}`,
    };
  },
});

export const archiveTools = [extractNestedArchiveTool];

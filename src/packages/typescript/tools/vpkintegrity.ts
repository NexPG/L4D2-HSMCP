/**
 * Integrity sweep over every entry of a VPK, not just the first page.
 *
 * `read_vpk` can verify a page of entries, but a published add-on can declare an entry
 * whose numbered archive was never shipped; that entry lives outside any page the caller
 * happened to read. The study found exactly one such VPK among 421. This tool reads all
 * entries, checks their CRC-32 and reports unreadable ones by path.
 */
import { extname } from "node:path";
import { z } from "zod";
import { crc32, readVpkEntry } from "../../../formats/typescript/formats/vpk.js";
import { openVpk } from "../../../formats/typescript/formats/vpkio.js";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { resolveInput } from "../../../core/typescript/tools/paths.js";

export const checkVpkIntegrityTool = defineTool({
  name: "check_vpk_integrity",
  description:
    "Reads every entry in a VPK and reports its integrity: entry count, CRC-32 mismatches, " +
    "entries whose bytes cannot be read (for example a numbered _000.vpk that was never " +
    "shipped), and entries that carry preload bytes in the directory tree. No extraction " +
    "to disk, no vpk.exe, no game install. Use it on a downloaded add-on before trusting " +
    "its file list, and on a VPK you built before publishing it.",
  realm: "local",
  inputSchema: {
    path: z.string().describe("Path to the .vpk, absolute or relative to the repo root."),
  },
  outputSchema: {
    path: z.string(),
    version: z.number(),
    entryCount: z.number(),
    bytesRead: z.number(),
    crcChecked: z.number(),
    overall: z.enum(["pass", "warn", "fail"]),
    crcMismatches: z.array(z.string()),
    unreadable: z.array(z.object({ path: z.string(), why: z.string() })),
    preloadEntries: z.array(z.string()),
    /** Extensions this server has no semantic reader for; still extracted, not understood. */
    unsupportedFormats: z.array(z.object({ extension: z.string(), count: z.number() })),
    note: z.string(),
  },
  handler: (args, ctx) => {
    const path = resolveInput(args.path, ctx.config);
    const { archive, openArchive } = openVpk(path);
    const crcMismatches: string[] = [];
    const unreadable: Array<{ path: string; why: string }> = [];
    const preloadEntries: string[] = [];
    let bytesRead = 0;
    let crcChecked = 0;

    for (const entry of archive.entries) {
      if (entry.preload.length > 0) preloadEntries.push(entry.path);
      try {
        const data = readVpkEntry(archive, entry, openArchive);
        bytesRead += data.length;
        crcChecked += 1;
        if (crc32(data) !== entry.crc32) crcMismatches.push(entry.path);
      } catch (error) {
        unreadable.push({ path: entry.path, why: (error as Error).message });
      }
    }

    const KNOWN = new Set([
      ".wav", ".vtf", ".vmt", ".vtx", ".mdl", ".nut", ".vvd", ".txt", ".phy", ".smd",
      ".ani", ".raw", ".nav", ".pcf", ".bsp", ".qc", ".res", ".mp3", ".jpg", ".png", ".lmp",
    ]);
    const unknown = new Map<string, number>();
    for (const entry of archive.entries) {
      const extension = extname(entry.path).toLowerCase() || "(none)";
      if (!KNOWN.has(extension)) unknown.set(extension, (unknown.get(extension) ?? 0) + 1);
    }

    return {
      path: archive.path,
      version: archive.version,
      entryCount: archive.entries.length,
      bytesRead,
      crcChecked,
      overall:
        crcMismatches.length > 0 || unreadable.length > 0
          ? ("fail" as const)
          : preloadEntries.length > 0
            ? ("warn" as const)
            : ("pass" as const),
      crcMismatches,
      unreadable,
      preloadEntries,
      unsupportedFormats: [...unknown.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([extension, count]) => ({ extension, count })),
      note:
        "A bad stored CRC means the bytes are not what the tree describes; an unreadable " +
        "entry is usually a missing numbered archive. Neither is visible in vpk.exe's exit code.",
    };
  },
});

export const vpkIntegrityTools = [checkVpkIntegrityTool];

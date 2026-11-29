/**
 * `read_nuc_source`: the readable half of a compiled L4D2 VScript.
 *
 * A `.nuc` is Squirrel bytecode encrypted with Valve's ICE block cipher (key `SDhfi878`);
 * it is not a text file and this server does not reimplement ICE or a Squirrel 3.0.4
 * bytecode reader. Valve ships plaintext `.nut` sources for many of the same scripts under
 * `sdk_content/scripting/scripts/vscripts`. This tool reads the compiled file's identity from
 * the VPK and, when such a source exists, extracts the function names and string literals an
 * agent actually needs from that plaintext. No guessing, no decompiler.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { gameBlock, gameFor } from "../../../core/typescript/games/resolve.js";
import { GAME, GAME_BLOCK } from "../../../core/typescript/tools/paths.js";
import { openGameVpk } from "../../../assets/typescript/game/vpkcontent.js";

const ICE_KEY = "SDhfi878";
const MAX_STRINGS = 100;

function findSource(root: string, wanted: string): string | null {
  if (!existsSync(root)) return null;
  const walk = (dir: string): string | null => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        const found = walk(full);
        if (found !== null) return found;
      } else if (entry.name.toLowerCase() === wanted.toLowerCase()) {
        return full;
      }
    }
    return null;
  };
  return walk(root);
}

export const readNucSourceTool = defineTool({
  name: "read_nuc_source",
  description:
    "Finds the readable source behind an L4D2 `.nuc` script. `.nuc` is ICE-encrypted " +
    "Squirrel bytecode (key SDhfi878), not text; this tool does not decompile it. It locates " +
    "the compiled file in the game VPK and the plaintext `.nut` Valve ships under " +
    "sdk_content, then reports that source path with its function names and string literals. " +
    "Use `read_text_file` on `sourcePath` for the full script. Read-only.",
  realm: "map",
  inputSchema: {
    /** Script name, with or without `.nuc`, or a path such as `scripts/vscripts/dash.nuc`. */
    name: z.string().min(1),
    game: GAME,
  },
  outputSchema: {
    game: GAME_BLOCK,
    name: z.string(),
    nucPath: z.string().nullable(),
    nucBytes: z.number(),
    sourcePath: z.string().nullable(),
    functions: z.array(z.string()),
    strings: z.array(z.string()),
    stringsTruncated: z.boolean(),
    iceKey: z.string(),
    note: z.string(),
  },
  handler: (args, ctx) => {
    const { game, from } = gameFor(ctx.config, args.game);
    if (!game.gameDir) throw new Error("the game directory is not resolved; run health first");
    let name = args.name.replace(/\\/g, "/").trim();
    if (/\.nut$/i.test(name)) name = name.slice(0, -4);
    else if (/\.nuc$/i.test(name)) name = name.slice(0, -4);
    const fileName = basename(name);
    const relative = name.toLowerCase().startsWith("scripts/")
      ? name
      : `scripts/vscripts/${name}`;

    const vpk = openGameVpk(game.gameDir);
    const vpkPath = `${relative}.nuc`;
    const vpkEntry = vpk?.entry(vpkPath) ?? null;
    const looseNuc = join(game.gameDir, relative + ".nuc");
    const nucPath = vpkEntry ? vpkPath : existsSync(looseNuc) ? looseNuc : null;
    const nucBytes = vpkEntry?.length ?? (existsSync(looseNuc) ? statSync(looseNuc).size : 0);
    if (nucPath === null) {
      return {
        game: gameBlock(game, from),
        name,
        nucPath: null,
        nucBytes: 0,
        sourcePath: null,
        functions: [],
        strings: [],
        stringsTruncated: false,
        iceKey: ICE_KEY,
        note: `no ${vpkPath} in this game install; check the name or the addon that ships it`,
      };
    }

    const sdk = join(dirname(game.gameDir), "sdk_content");
    const wanted = `${fileName}.nut`;
    const sourcePath =
      findSource(join(sdk, "scripting", "scripts", "vscripts"), wanted) ??
      findSource(join(sdk, "mapsrc", "scripts", "vscripts"), wanted) ??
      findSource(join(game.gameDir, "scripts", "vscripts"), wanted);

    const text = sourcePath === null ? "" : readFileSync(sourcePath, "utf8");
    const functions = [
      ...new Set([...text.matchAll(/\bfunction\s+([A-Za-z_]\w*)\s*\(/g)].map((m) => m[1]!)),
    ];
    const allStrings = [
      ...new Set([...text.matchAll(/"([^"\r\n]{2,120})"/g)].map((m) => m[1]!)),
    ];
    return {
      game: gameBlock(game, from),
      name,
      nucPath,
      nucBytes,
      sourcePath,
      functions,
      strings: allStrings.slice(0, MAX_STRINGS),
      stringsTruncated: allStrings.length > MAX_STRINGS,
      iceKey: ICE_KEY,
      note:
        sourcePath === null
          ? `compiled script found; no plaintext .nut ships for ${fileName} in sdk_content`
          : "functions and strings are read from the shipped plaintext source, not from ICE bytecode",
    };
  },
});

export const nucSourceTools = [readNucSourceTool];

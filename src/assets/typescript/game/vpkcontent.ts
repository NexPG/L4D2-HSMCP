/**
 * Reading material bytes out of the game's `pak01_dir.vpk` without mounting a VPK.
 *
 * The renderer needs actual VMT/VTF bytes; `read_game_content` names assets but does not hand
 * back a texture. This opens the directory archive, maps entries case-insensitively, and reads
 * one entry's numbered chunk at its offset. It is deliberately a small reader, not a general
 * VPK mount.
 */
import { closeSync, openSync, readFileSync, readdirSync, readSync } from "node:fs";
import { dirname, join } from "node:path";
import { VPK_DIR_INDEX, readVpk, vpkArchivePath } from "../../../formats/typescript/formats/vpk.js";
import type { VpkArchive, VpkEntry } from "../../../formats/typescript/formats/vpk.js";
import { decodeVtf } from "../../../textures/typescript/formats/vtfdecode.js";
import type { DecodedVtf } from "../../../textures/typescript/formats/vtfdecode.js";

export interface GameVpk {
  path: string;
  /** Every entry in the directory archive, for a catalog walk; do not mutate the array. */
  entries(): readonly VpkEntry[];
  entry(path: string): VpkEntry | null;
  read(path: string): Buffer | null;
}

export function openGameVpk(gameDir: string): GameVpk | null {
  // The engine mounts the base game and every `left4dead2_dlc*` archive; a model's `.mdl`
  // can be in one archive and its `.vvd`/`.vtx` in another, so reading only `pak01_dir.vpk`
  // finds the header and reports "no geometry" for a model that is installed and drawable.
  // A DLC archive overrides the base on the same path, so it comes first in the chain.
  const root = dirname(gameDir);
  const sources: Array<GameVpk | null> = [];
  try {
    const dlc = readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^left4dead2_dlc/i.test(entry.name))
      .map((entry) => entry.name)
      .sort()
      .reverse();
    for (const name of dlc) sources.push(openVpkContent(join(root, name, "pak01_dir.vpk")));
  } catch {
    // A base-only install is a normal install; the base archive is added below.
  }
  sources.push(openVpkContent(join(gameDir, "pak01_dir.vpk")));
  return chainContent(sources);
}

/**
 * Mounts one VPK as content. Add-on models live in their own archive, so the same reader is
 * used for `addons/<id>.vpk` as for the game's `pak01_dir.vpk`; the model renderer chains an
 * add-on archive in front of the game archive so a reskin's VMT/VTF wins.
 */
export function openVpkContent(dirPath: string): GameVpk | null {
  let archive: VpkArchive;
  try {
    archive = readVpk(readFileSync(dirPath), dirPath);
  } catch {
    return null;
  }
  const byPath = new Map<string, VpkEntry>();
  for (const entry of archive.entries) byPath.set(entry.path.toLowerCase(), entry);

  return {
    path: dirPath,
    entries: () => archive.entries,
    entry: (path) => byPath.get(path.toLowerCase()) ?? null,
    read: (path) => {
      const entry = byPath.get(path.toLowerCase());
      if (!entry) return null;
      let data: Buffer;
      if (entry.archiveIndex === VPK_DIR_INDEX) {
        const start = archive.fileDataOffset + entry.offset;
        const end = start + entry.storedLength;
        if (end > archive.bytes.length) return null;
        data = archive.bytes.subarray(start, end);
      } else {
        const chunk = vpkArchivePath(dirPath, entry.archiveIndex);
        try {
          const fd = openSync(chunk, "r");
          try {
            data = Buffer.alloc(entry.storedLength);
            readSync(fd, data, 0, entry.storedLength, entry.offset);
          } finally {
            closeSync(fd);
          }
        } catch {
          return null;
        }
      }
      return entry.preload.length ? Buffer.concat([entry.preload, data]) : data;
    },
  };
}

/** A decoded base texture plus what its VMT says about alpha. */
export interface MaterialTexture extends DecodedVtf {
  /** `$alphatest` or `$translucent`: the alpha channel is a cutout, not decoration. */
  alphaTest: boolean;
}

/** The material's base texture, decoded from its VMT and VTF. Null when anything is missing. */
export function materialTexture(vpk: GameVpk, material: string): MaterialTexture | null {
  const vmtPath = `materials/${material.replace(/\\/g, "/").replace(/\.vmt$/i, "")}.vmt`;
  const vmtBytes = vpk.read(vmtPath);
  if (!vmtBytes) return null;
  const vmt = vmtBytes.toString("latin1");
  const match = /\$basetexture\s+"?([^"\r\n]+)"?/i.exec(vmt);
  const base = match?.[1]?.trim().replace(/\\/g, "/");
  if (!base) return null;
  const texture = base.replace(/^materials\//i, "").replace(/\.vtf$/i, "");
  const vtfBytes = vpk.read(`materials/${texture}.vtf`);
  if (!vtfBytes) return null;
  const decoded = decodeVtf(vtfBytes);
  if (!decoded) return null;
  // `$alphatest` is a cutout; `$translucent` and `$blendTintByBaseAlpha` also put meaning in
  // alpha. A material with an alpha channel but none of these is opaque artwork.
  const alphaTest = /\$(alphatest|translucent|blendtintbybasealpha)\s+(?!0\b)\S+/i.test(vmt);
  return { ...decoded, alphaTest };
}

/**
 * Reads from the first source that has the path.
 *
 * A model's materials are resolved through the mount order the engine uses: an add-on's VMT
 * or VTF shadows the stock one without either file being copied. The renderer needs exactly
 * that, otherwise a reskin drawn from our own views would show the stock texture.
 */
export function chainContent(sources: ReadonlyArray<GameVpk | null>): GameVpk | null {
  const live = sources.filter((source): source is GameVpk => source !== null);
  if (live.length === 0) return null;
  if (live.length === 1) return live[0]!;
  return {
    path: live.map((source) => source.path).join(" -> "),
    entries: () => {
      const seen = new Set<string>();
      const out: VpkEntry[] = [];
      for (const source of live) {
        for (const entry of source.entries()) {
          const key = entry.path.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          out.push(entry);
        }
      }
      return out;
    },
    entry: (path) => {
      for (const source of live) {
        const entry = source.entry(path);
        if (entry) return entry;
      }
      return null;
    },
    read: (path) => {
      for (const source of live) {
        const data = source.read(path);
        if (data) return data;
      }
      return null;
    },
  };
}

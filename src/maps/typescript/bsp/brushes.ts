/**
 * Brush census from a compiled BSP.
 *
 * `dbrush` is 12 bytes: `int firstside, int numsides, int contents`. A `func_detail` brush is
 * merged into the world model by vbsp but keeps `CONTENTS_DETAIL` (0x08000000) in `contents`,
 * so the detail layer is measurable even though the entity is gone from the entity lump.
 * That is the number the decompiled-source tables on the VDC report as "func_detail" entities:
 * entities and brushes are not one-to-one, but the layer is no longer invisible.
 *
 * `dbrushside` is 8 bytes and is not decoded here; the brush record is enough to count.
 * Source: `src/public/bspfile.h`, `CONTENTS_DETAIL`.
 */
import { LUMP_BRUSHES, requireLump, readAt, readHeader } from "./header.js";

const BRUSH_BYTES = 12;
export const CONTENTS_DETAIL = 0x0800_0000;

export interface BspBrush {
  index: number;
  firstSide: number;
  sideCount: number;
  contents: number;
  detail: boolean;
}

export interface BspBrushes {
  path: string;
  brushes: BspBrush[];
  total: number;
  detail: number;
  structural: number;
  /** Brushes by content value, largest first; a census, not a classification. */
  contents: Array<{ contents: number; count: number }>;
}

export function readBrushes(path: string, limit = 200_000): BspBrushes {
  const header = readHeader(path);
  const lump = requireLump(header, LUMP_BRUSHES);
  if (lump.length === 0) {
    return { path, brushes: [], total: 0, detail: 0, structural: 0, contents: [] };
  }
  const count = Math.min(limit, Math.floor(lump.length / BRUSH_BYTES));
  const raw = readAt(path, lump.offset, count * BRUSH_BYTES);
  const brushes: BspBrush[] = [];
  const byContents = new Map<number, number>();
  let detail = 0;
  for (let index = 0; index < count; index += 1) {
    const at = index * BRUSH_BYTES;
    const contents = raw.readInt32LE(at + 8);
    const isDetail = (contents & CONTENTS_DETAIL) !== 0;
    if (isDetail) detail += 1;
    byContents.set(contents, (byContents.get(contents) ?? 0) + 1);
    brushes.push({
      index,
      firstSide: raw.readInt32LE(at),
      sideCount: raw.readInt32LE(at + 4),
      contents,
      detail: isDetail,
    });
  }
  return {
    path,
    brushes,
    total: count,
    detail,
    structural: count - detail,
    contents: [...byContents.entries()]
      .map(([contents, count]) => ({ contents, count }))
      .sort((a, b) => b.count - a.count),
  };
}

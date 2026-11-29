/**
 * Previewing a folder of materials costs one call, and only when asked: each match decodes
 * a VTF. The sheet must be a real picture, not three empty captions.
 */
import { describe, expect, it } from "vitest";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { previewAssetTool } from "../../src/assets/typescript/tools/preview.js";
import { decodePng, pngLuminance } from "../../src/maps/typescript/render/png.js";
import { ctx as sharedCtx, has } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;

type Reply = {
  found: boolean;
  items?: string[];
  width: number | null;
  height: number | null;
  note: string;
  _image?: { data: string; mimeType: string };
};

describe.skipIf(!has.gameContent || !has.sidecar)("preview_asset contact sheet", () => {
  it("returns a real captioned sheet for a wildcard material pattern", async () => {
    const r = (await previewAssetTool.handler(
      { asset: "BRICK/BRICK*", limit: 3, maxSize: 64, kind: "material" } as never,
      ctx,
    )) as Reply;
    expect(r.found).toBe(true);
    expect(r.items!.length).toBeGreaterThan(0);
    expect(r.items!.length).toBeLessThanOrEqual(3);
    expect(r._image?.mimeType).toBe("image/png");
    const png = Buffer.from(r._image!.data, "base64");
    const decoded = decodePng(png);
    expect(decoded.width).toBeGreaterThan(64);
    expect(decoded.height).toBeGreaterThan(64);
    const luma = pngLuminance(png);
    expect(luma.stdDev).toBeGreaterThan(1);
  }, 120_000);

  it("still decodes one material's RGBA preview", async () => {
    const r = (await previewAssetTool.handler(
      { asset: "BRICK/BRICK_EXT_01", maxSize: 64, kind: "material" } as never,
      ctx,
    )) as Reply;
    expect(r.found).toBe(true);
    const decoded = decodePng(Buffer.from(r._image!.data, "base64"));
    expect(decoded.rgb.length).toBe(decoded.width * decoded.height * 3);
  }, 120_000);
});

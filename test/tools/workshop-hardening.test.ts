/**
 * Workshop hardening without a live Steam client.
 *
 * `client.ts` and `legacy.ts` expose narrow test seams, not a second implementation: the
 * handlers still call the same functions, they just receive a fake client and a recording
 * legacy runner. This pins the fields that must reach Steam (`clearPreview`, `clearTags`,
 * `keyValueTags`, `contentDescriptors`, consumer app 550) and the guards that must fire
 * before a write.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { setSteamClientForTests } from "../../src/packages/typescript/workshop/client.js";
import {
  encodeLegacyRequest,
  legacyUpdateFields,
  setLegacyUpdateForTests,
  type LegacyUpdateInput,
} from "../../src/packages/typescript/workshop/legacy.js";
import {
  readWorkshopItemsTool,
  updateWorkshopItemTool,
} from "../../src/packages/typescript/tools/workshoppublish.js";
import { ctx as sharedCtx } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;
const OWNER = 76561199091579940n;
const ITEM_ID = "3847037173";

function fakeItem(): Record<string, unknown> {
  return {
    publishedFileId: 3847037173n,
    title: "Test item",
    description: "description",
    visibility: 2,
    tags: ["old"],
    tagsTruncated: false,
    previewUrl: "https://example.test/preview.jpg",
    additionalPreviews: [
      { urlOrVideoId: "p1", originalFilename: "p1.jpg", previewType: 0 },
    ],
    children: [],
    numChildren: 0,
    url: "",
    owner: { steamId64: OWNER },
    creatorAppId: 563,
    consumerAppId: 550,
    timeCreated: 0,
    timeUpdated: 0,
    banned: false,
    acceptedForUse: false,
    supportedGameVersions: [],
    statistics: {},
  };
}

const legacyCalls: LegacyUpdateInput[] = [];
const modernCalls: Array<{ id: string; update: Record<string, unknown>; app: number }> = [];
let listPages = 0;
let modernAgreement = false;
let modernError: string | null = null;

beforeEach(() => {
  legacyCalls.length = 0;
  modernCalls.length = 0;
  listPages = 0;
  modernAgreement = false;
  modernError = null;
  setLegacyUpdateForTests(async (_config, input) => {
    legacyCalls.push(input);
    return { itemId: input.itemId, needsAgreement: false };
  });
  setSteamClientForTests({
    localplayer: {
      getSteamId: () => ({ steamId64: OWNER, steamId32: 1, accountId: 1 }),
      getName: () => "tester",
    },
    workshop: {
      getItem: async () => fakeItem(),
      getUserItems: async (page: number, _account: number, _kind: number) => {
        listPages += 1;
        return { totalResults: 1000, returnedResults: 1, items: [fakeItem()], page };
      },
      updateItem: async (id: bigint, update: Record<string, unknown>, app: number) => {
        if (modernError !== null) throw new Error(modernError);
        modernCalls.push({ id: id.toString(), update, app });
        return { itemId: id, needsToAcceptAgreement: modernAgreement };
      },
      addDependency: async () => 1,
      removeDependency: async () => 1,
      deleteItem: async () => undefined,
    },
  } as never);
});

afterEach(() => {
  setSteamClientForTests(null);
  setLegacyUpdateForTests(null);
});

const BASE = {
  itemId: ITEM_ID,
  additionalPreviewPaths: [],
  removeAdditionalPreviewIndexes: [],
  additionalPreviewVideos: [],
  dependencies: [],
  removeDependencies: [],
  dryRun: false,
  confirm: true,
};

describe("Workshop update hardening", () => {
  it("sends clearPreview and an empty tag list through the legacy helper", async () => {
    await updateWorkshopItemTool.handler(
      { ...BASE, clearPreview: true, tags: [], title: "New title" } as never,
      ctx,
    );
    expect(legacyCalls).toHaveLength(1);
    expect(legacyCalls[0]).toMatchObject({
      clearPreview: true,
      tags: [],
      title: "New title",
    });
    const fields = legacyUpdateFields(legacyCalls[0]!);
    expect(fields.clearPreview).toBe(true);
    expect(fields.clearTags).toBe(true);
    const wire = encodeLegacyRequest(fields);
    expect(wire).toContain("clearPreview\t");
    expect(wire).toContain("clearTags\t");
    expect(modernCalls).toEqual([]);
  });

  it("sends content descriptors and key-value tags with consumer app 550", async () => {
    const contentDescriptors = { add: [1], remove: [] };
    const keyValueTags = { add: [{ key: "source", value: "hsmcp" }] };
    await updateWorkshopItemTool.handler(
      { ...BASE, contentDescriptors, keyValueTags } as never,
      ctx,
    );
    expect(legacyCalls).toEqual([]);
    expect(modernCalls).toHaveLength(1);
    expect(modernCalls[0]!.app).toBe(550);
    expect(modernCalls[0]!.update).toMatchObject({ contentDescriptors, keyValueTags });
  });

  it("refuses an out-of-range preview index before either write", async () => {
    await expect(
      updateWorkshopItemTool.handler(
        { ...BASE, removeAdditionalPreviewIndexes: [2] } as never,
        ctx,
      ),
    ).rejects.toThrow(/out of range/);
    expect(legacyCalls).toEqual([]);
    expect(modernCalls).toEqual([]);
  });

  it("reports a dry run without writing", async () => {
    const result = (await updateWorkshopItemTool.handler(
      { ...BASE, title: "New title", dryRun: true } as never,
      ctx,
    )) as { dryRun: boolean; after: unknown; legacyUpdated: boolean };
    expect(result.dryRun).toBe(true);
    expect(result.after).toBeNull();
    expect(result.legacyUpdated).toBe(false);
    expect(legacyCalls).toEqual([]);
    expect(modernCalls).toEqual([]);
  });

  it("reports needsAgreement from the modern update", async () => {
    modernAgreement = true;
    const result = (await updateWorkshopItemTool.handler(
      { ...BASE, contentDescriptors: { add: [1], remove: [] } } as never,
      ctx,
    )) as { needsAgreement: boolean; modernUpdated: boolean };
    expect(result.modernUpdated).toBe(true);
    expect(result.needsAgreement).toBe(true);
  });

  it("names Steam when a modern update fails", async () => {
    modernError = "no connection";
    await expect(
      updateWorkshopItemTool.handler(
        { ...BASE, contentDescriptors: { add: [1], remove: [] } } as never,
        ctx,
      ),
    ).rejects.toThrow(/Steam refused the metadata update.*no connection/);
  });

  it("warns when the 40-page list cap stops a full listing", async () => {
    const result = (await readWorkshopItemsTool.handler(
      {
        kind: "published",
        page: 1,
        all: true,
        limit: 200,
        sort: "lastUpdated",
        includeDescriptions: false,
      } as never,
      ctx,
    )) as { pages: number; total: number; truncated: boolean; warnings: string[] };
    expect(listPages).toBe(40);
    expect(result.pages).toBe(40);
    expect(result.total).toBe(40);
    expect(result.truncated).toBe(false);
    expect(result.warnings.join(" ")).toContain("40-page safety cap");
  });
});

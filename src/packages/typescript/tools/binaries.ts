/**
 * One pass over every binary family in an add-on VPK.
 *
 * The study needed a one-off Python script to answer "what models, sounds, textures and maps
 * does this archive actually contain". This is that sweep as a tool: models with companions
 * and sequence counts, WAV formats and loops, VTF parse state, PCF system counts and BSP
 * facts, with a bounded detail list and an explicit problems array. srctools owns the formats.
 */
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { callSidecar } from "../../../core/typescript/sidecar/client.js";
import { resolveInput } from "../../../core/typescript/tools/paths.js";

const MODEL = z.object({
  path: z.string(),
  version: z.number(),
  sequences: z.number(),
  skins: z.number(),
  cdmaterials: z.array(z.string()),
  includedModels: z.number(),
  companions: z.array(z.string()),
  checksum: z.number(),
  error: z.string().optional(),
});
const SOUND = z.object({
  path: z.string(),
  format: z.number().optional(),
  channels: z.number().optional(),
  sampleRate: z.number().optional(),
  bits: z.number().optional(),
  duration: z.number().nullable().optional(),
  gameReady: z.boolean().optional(),
  error: z.string().optional(),
});
const TEXTURE = z.object({
  path: z.string(),
  version: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  frames: z.number().optional(),
  format: z.string().optional(),
  mipmaps: z.number().optional(),
  error: z.string().optional(),
});
const MAP = z.object({
  path: z.string(),
  version: z.string().optional(),
  entities: z.number().optional(),
  pakfile: z.number().optional(),
  mapRevision: z.number().optional(),
  note: z.string().optional(),
  error: z.string().optional(),
});
const PARTICLE = z.object({ path: z.string(), bytes: z.number(), systems: z.number(), error: z.string().optional() });

export const checkAddonBinariesTool = defineTool({
  name: "check_addon_binaries",
  description:
    "Audits every binary asset in a VPK in one pass: model companions and sequence counts, " +
    "WAV format/loop facts, VTF parse state, particle system counts and compiled map facts. " +
    "Needs the Python sidecar (srctools). `details: true` adds up to 100 entries per family; " +
    "problems are always reported. Read-only, no extraction to disk.",
  realm: "map",
  inputSchema: {
    path: z.string().describe("Path to the .vpk, absolute or relative to the repo root."),
    details: z.boolean().default(false).describe("Include a bounded list per family."),
  },
  outputSchema: {
    path: z.string(),
    entries: z.number(),
    totals: z.record(z.number()),
    problems: z.array(z.object({ path: z.string(), error: z.string() })),
    details: z.object({
      models: z.array(MODEL).optional(),
      sounds: z.array(SOUND).optional(),
      textures: z.array(TEXTURE).optional(),
      particles: z.array(PARTICLE).optional(),
      maps: z.array(MAP).optional(),
    }),
    note: z.string(),
  },
  handler: async (args, ctx) => {
    const path = resolveInput(args.path, ctx.config);
    return (await callSidecar(
      "addon_binaries",
      { path, details: args.details ?? false },
      ctx.config,
      600_000,
    )) as Record<string, unknown>;
  },
});

export const addonBinaryTools = [checkAddonBinariesTool];

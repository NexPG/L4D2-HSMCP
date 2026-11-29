/**
 * A material pack is usually one template repeated over many names: the six faces of a
 * skybox in LDR and HDR, a set of reskins, a decal family. Writing those one file at a time
 * is where path typos creep in. This tool applies one template to a name list, validates
 * every result with the same VMT parser the reader uses, and writes through the shared guard.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { z } from "zod";
import { defineTool } from "../../../core/typescript/mcp/registry.js";
import { assertWritable } from "../../../core/typescript/fs/guard.js";
import { CONFIRM, DRY_RUN, resolveInput } from "../../../core/typescript/tools/paths.js";
import { parseVmt } from "../../../formats/typescript/formats/vmt.js";

export const writeMaterialSetTool = defineTool({
  name: "write_material_set",
  description:
    "Writes many .vmt files from one template and a list of names. `{name}` and `{NAME}` in " +
    "the template and in the output pattern are substituted per entry. Every result is parsed " +
    "with the project's VMT reader before anything is written. A dry run reports the intended " +
    "paths; an existing file is refused unless overwrite is set. Guarded writes only.",
  realm: "map",
  guarded: true,
  inputSchema: {
    template: z.string().describe("Path to the template .vmt."),
    names: z.array(z.string().min(1)).min(1).max(2000).describe("Names to substitute."),
    outDir: z.string().describe("Writable directory for the generated files."),
    pattern: z
      .string()
      .default("{name}.vmt")
      .describe("Relative output path per name; `{name}` and `{NAME}` are substituted."),
    overwrite: z.boolean().default(false),
    dryRun: DRY_RUN,
    confirm: CONFIRM,
  },
  outputSchema: {
    template: z.string(),
    outDir: z.string(),
    planned: z.number(),
    written: z.array(z.string()),
    skipped: z.array(z.object({ path: z.string(), why: z.string() })),
    dryRun: z.boolean(),
    note: z.string(),
  },
  handler: (args, ctx) => {
    const templatePath = resolveInput(args.template, ctx.config);
    if (!existsSync(templatePath)) throw new Error(`${templatePath} does not exist`);
    const template = readFileSync(templatePath, "utf8");
    // A bare template must itself be a material; validate once before expanding it.
    parseVmt(template, templatePath);

    const outDir = assertWritable(resolveInput(args.outDir, ctx.config), ctx.config);
    const pattern = args.pattern ?? "{name}.vmt";
    if (!pattern.includes("{name}") && !pattern.includes("{NAME}")) {
      throw new Error("pattern must contain {name} or {NAME}, or every entry would overwrite the last");
    }
    if (!args.dryRun && args.confirm !== true) {
      throw new Error("writing a material set needs confirm: true (or use dryRun)");
    }

    const written: string[] = [];
    const skipped: Array<{ path: string; why: string }> = [];
    for (const name of args.names) {
      if (name.includes("/") || name.includes("\\") || name.includes("..")) {
        skipped.push({ path: name, why: "a name must not contain a path separator or .." });
        continue;
      }
      const relative = pattern.replaceAll("{name}", name).replaceAll("{NAME}", name.toUpperCase());
      const target = join(outDir, relative);
      const body = template.replaceAll("{name}", name).replaceAll("{NAME}", name.toUpperCase());
      try {
        parseVmt(body, relative);
      } catch (error) {
        skipped.push({ path: relative, why: (error as Error).message });
        continue;
      }
      if (existsSync(target) && !args.overwrite) {
        skipped.push({ path: relative, why: "exists; pass overwrite to replace it" });
        continue;
      }
      if (!args.dryRun) {
        mkdirSync(dirname(assertWritable(target, ctx.config)), { recursive: true });
        writeFileSync(target, body, "utf8");
      }
      written.push(relative);
    }

    return {
      template: templatePath,
      outDir,
      planned: args.names.length,
      written,
      skipped,
      dryRun: args.dryRun === true,
      note: "Every generated file was parsed before writing; a failed entry is skipped, not half-written.",
    };
  },
});

export const materialSetTools = [writeMaterialSetTool];

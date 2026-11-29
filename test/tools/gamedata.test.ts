/**
 * Game data files: the content-addon surface that is not a script and not a manifest.
 * The fixtures reproduce shapes from real Workshop add-ons, including the stock-like
 * population file whose weights do not add to 100 — which must not be a false error.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { checkGameDataTool, checkGameData, dataFamily } from "../../src/packages/typescript/tools/gamedata.js";
import { validateAddonTool } from "../../src/packages/typescript/tools/addoncheck.js";
import { ctx as sharedCtx } from "../support/env.js";

const ctx = sharedCtx as unknown as ToolContext;
const scratch = mkdtempSync(join(tmpdir(), "hammer-gamedata-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

function write(name: string, text: string): string {
  const path = join(scratch, name);
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, text, "utf8");
  return path;
}

function rules(path: string): string[] {
  return checkGameData(path).findings.map((finding) => finding.rule);
}

describe("check_game_data_file", () => {
  it("detects the family from the path, not from the caller", () => {
    expect(dataFamily("addon/scripts/melee/melee_manifest.txt")).toBe("melee-manifest");
    expect(dataFamily("addon/scripts/melee/axe.txt")).toBe("melee-weapon");
    expect(dataFamily("addon/scripts/population_versus.txt")).toBe("population");
    expect(dataFamily("addon/scripts/talker/coach.txt")).toBe("talker");
    expect(dataFamily("addon/maps/c1m1_hotel_level_sounds.txt")).toBe("level-sounds");
    expect(dataFamily("addon/scripts/gamemodes.txt")).toBe("gamemodes");
    expect(dataFamily("addon/readme.txt")).toBeNull();
  });

  it("reports a melee manifest entry whose script is not shipped", async () => {
    const path = write("scripts/melee/melee_manifest.txt", 'melee_manifest\n{\n\t"file" "scripts/melee/axe.txt"\n}\n');
    const r = (await checkGameDataTool.handler({ path, root: scratch } as never, ctx)) as {
      family: string;
      overall: string;
      findings: Array<{ rule: string }>;
    };
    expect(r.family).toBe("melee-manifest");
    expect(r.overall).toBe("fail");
    expect(r.findings.map((f) => f.rule)).toContain("melee-manifest-missing");
  });

  it("treats non-100 population weights as information, not a failure", async () => {
    const path = write(
      "scripts/population.txt",
      'Population\n{\n\tdefault\n\t{\n\t\tcommon_male01 40\n\t\tcommon_female01 36\n\t}\n}\n',
    );
    const r = (await checkGameDataTool.handler({ path } as never, ctx)) as {
      findings: Array<{ rule: string; severity: string }>;
      overall: string;
    };
    expect(r.findings.map((f) => f.rule)).toContain("population-sum");
    expect(r.findings.find((f) => f.rule === "population-sum")?.severity).toBe("info");
    expect(r.overall).toBe("pass");
    expect(rules(path)).not.toContain("population-weight");
  });

  it("reads talker response rules line by line", () => {
    const path = write(
      "scripts/talker/coach.txt",
      'Response Greeting\n{\n\tscene "scenes/Coach/blank.vcd" then orator Greeting foo:0 0\n}\nRule UseGreeting\n{\n\tcriteria ConceptGreeting IsCoach\n\tResponse Greeting\n}\n',
    );
    expect(rules(path)).toEqual([]);
    const dangling = write(
      "scripts/talker/dangling.txt",
      'Rule UseGreeting\n{\n\tcriteria ConceptGreeting\n\tResponse Missing\n}\n',
    );
    expect(rules(dangling)).toContain("talker-unresolved-response");
  });

  it("accepts a map level-sounds file with GameData music", () => {
    const path = write(
      "maps/c1m1_hotel_level_sounds.txt",
      '"Event.Zombat3_Intro"\n{\n\t"channel" "CHAN_STATIC"\n\t"volume" "1.0"\n\tGameData\n\t{\n\t\t"MusicTrack" "zombat3"\n\t\t"MusicAutoQueue" "Event.Zombat3_A"\n\t}\n}\n',
    );
    expect(rules(path)).toEqual([]);
  });

  it("validates a colour-correction LUT and its .pwl companion", () => {
    const dir = join(scratch, "correction", "materials", "correction");
    mkdirSync(dir, { recursive: true });
    const main = join(dir, "c1_main.raw");
    writeFileSync(main, Buffer.alloc(98304));
    const withoutPair = checkGameData(main, dir);
    expect(withoutPair.family).toBe("color-correction");
    expect(withoutPair.findings.map((f) => f.rule)).toContain("color-correction-pair");
    expect(withoutPair.findings.map((f) => f.rule)).not.toContain("color-correction-size");
    writeFileSync(join(dir, "c1_main.pwl.raw"), Buffer.alloc(98304));
    expect(checkGameData(main, dir).findings).toEqual([]);
    const short = join(dir, "short.raw");
    writeFileSync(short, Buffer.alloc(100));
    expect(checkGameData(short, dir).findings.map((f) => f.rule)).toContain("color-correction-size");
  });

  it("is called by validate_addon for a shipped data file", async () => {
    const dir = join(scratch, "addon-with-data");
    mkdirSync(join(dir, "scripts"), { recursive: true });
    writeFileSync(
      join(dir, "addoninfo.txt"),
      '"addoninfo"\n{\n\t"addonTitle"\t"Data"\n\t"addonSteamAppID"\t"550"\n}\n',
    );
    writeFileSync(
      join(dir, "scripts", "population.txt"),
      'Population\n{\n\tdefault\n\t{\n\t\tcommon_male01 0\n\t}\n}\n',
    );
    const r = (await validateAddonTool.handler({ dir } as never, ctx)) as unknown as {
      findings: Array<{ rule: string; message: string }>;
    };
    expect(r.findings.some((finding) => finding.rule === "data-population-sum")).toBe(true);
  });

  it("finds a non-numeric convar in a gamemodes mode", () => {
    const path = write(
      "scripts/gamemodes.txt",
      '"GameModes"\n{\n\t"coop"\n\t{\n\t\t"base" "coop"\n\t\tconvar\n\t\t{\n\t\t\t"z_common_limit" "many"\n\t\t}\n\t}\n}\n',
    );
    expect(rules(path)).toContain("gamemode-convar");
  });
});

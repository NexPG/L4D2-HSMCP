import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { z } from "zod";
import type { ToolContext } from "../../src/core/typescript/mcp/registry.js";
import { readFgdClass, readVmfLint } from "../../src/maps/typescript/tools/vmf.js";
import { writeBrushEntityTool } from "../../src/maps/typescript/tools/entityfamilies.js";
import { writeVmfSolidTool } from "../../src/maps/typescript/tools/build.js";
import { FIXTURES, ctx as sharedCtx, has } from "../support/env.js";

const PROBE_VMF = join(FIXTURES, "hmcp_probe.vmf");
const ctx = sharedCtx as unknown as ToolContext;

const ready = has.sidecar && has.fgd;

const scratch = mkdtempSync(join(tmpdir(), "hammer-lint-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

/** Writes a copy of the probe VMF with `edit` applied, and returns its path. */
function broken(name: string, edit: (source: string) => string): string {
  const path = join(scratch, `${name}.vmf`);
  writeFileSync(path, edit(readFileSync(PROBE_VMF, "utf8")));
  return path;
}

async function lint(path: string): Promise<{
  byRule: Record<string, number>;
  findings: Array<Record<string, unknown>>;
  total: number;
}> {
  return (await readVmfLint.handler({ path, limit: 500, collapseInstances: false }, ctx)) as never;
}

describe("read_fgd_class", () => {
  it.skipIf(!ready)("reads the game's own FGD, not a generic one", async () => {
    const out = (await readFgdClass.handler({ classname: "prop_dynamic", limit: 200 }, ctx)) as {
      keyvalues: unknown[];
      inputs: string[];
      classCount: number;
    };
    expect(out.classCount).toBeGreaterThan(400);
    expect(out.inputs).toContain("SetAnimation");
    // GMod's own prop_dynamic declares far fewer keyvalues than the multi-game union
    // srctools bundles, which reports 111. Landing on the union would mean the lint
    // accepts keys this game does not have.
    expect(out.keyvalues.length).toBeLessThan(80);
    expect(() => z.object(readFgdClass.outputSchema!).parse(out)).not.toThrow();
  }, 60_000);

  it.skipIf(!ready)("names the FGD that declares the class", async () => {
    const out = (await readFgdClass.handler(
      { classname: "trigger_finale", limit: 200 },
      ctx,
    )) as { source: string | null };
    expect(out.source).toBe("left4dead2.fgd");
    const list = (await readFgdClass.handler({ prefix: "trigger_finale", limit: 10 }, ctx)) as {
      declaredIn: Record<string, string>;
    };
    expect(list.declaredIn["trigger_finale"]).toBe("left4dead2.fgd");
  }, 60_000);

  it.skipIf(!ready)("suggests near matches instead of failing blankly", async () => {
    await expect(
      readFgdClass.handler({ classname: "prop_dynamik", limit: 200 }, ctx),
    ).rejects.toThrow(/did you mean/);
  }, 60_000);
});

describe("read_vmf_lint finds faults that were put there on purpose", () => {
  it.skipIf(!ready)("is quiet on a clean map", async () => {
    // The baseline that gives the rest of this suite its meaning: a rule that fires on
    // everything would look identical to a rule that works.
    const r = await lint(PROBE_VMF);
    expect(r.byRule["unknown-classname"]).toBeUndefined();
    expect(r.byRule["bad-texture-scale"]).toBeUndefined();
    expect(r.byRule["unknown-keyvalue"]).toBeUndefined();
    expect(r.byRule["invalid-keyvalue-choice"]).toBeUndefined();
    expect(r.byRule["obsolete-spawnflag"]).toBeUndefined();
    expect(r.byRule["aabb-region-nonaxis-aligned"]).toBeUndefined();
    expect(r.byRule["dead-keyvalue"]).toBeUndefined();
  }, 60_000);

  it.skipIf(!ready)("accepts the official prefab's fog and postprocess keys", async () => {
    // `c1m1_environment_ents.vmf` uses height-fog and dxlevel keys the FGD omits; the
    // engine reads them. Tolerating the exact official names must not silence a typo.
    const path = broken(
      "official-env-keys",
      (s) =>
        s +
        'entity\n{\n\t"id" "910"\n\t"classname" "env_fog_controller"\n' +
        '\t"origin" "0 0 64"\n\t"heightFogStart" "128"\n\t"heightFogDensity" "0.1"\n' +
        '\t"maxdxlevel" "0"\n}\n' +
        'entity\n{\n\t"id" "911"\n\t"classname" "postprocess_controller"\n' +
        '\t"origin" "0 0 64"\n\t"fadetoblackstrength" "0.5"\n}\n',
    );
    const r = await lint(path);
    expect(r.byRule["unknown-keyvalue"]).toBeUndefined();
  }, 60_000);

  it.skipIf(!ready)("accepts an add-on soundscape name, which the FGD list cannot know", async () => {
    // `env_soundscape.soundscape` is a CHOICES key in the FGD, but the values are five
    // conveniences; any scape in scripts/soundscapes_*.txt is valid. Lint flagged the
    // campaign's own "SantaMonica.Rain" as a value the engine would ignore.
    const path = broken("custom-soundscape", (s) =>
      s.replace(
        "cameras\n{",
        'entity\n{\n\t"id" "900"\n\t"classname" "env_soundscape"\n\t"radius" "-1"\n' +
          '\t"soundscape" "CustomAddon.Rain"\n\t"origin" "0 0 64"\n}\ncameras\n{',
      ),
    );
    const r = await lint(path);
    expect(r.byRule["invalid-keyvalue-choice"]).toBeUndefined();
  }, 60_000);

  it.skipIf(!ready)("catches a mistyped classname", async () => {
    const path = broken("typo-class", (s) =>
      s.replace('"classname" "info_player_start"', '"classname" "info_player_strat"'),
    );
    const r = await lint(path);
    expect(r.byRule["unknown-classname"]).toBe(1);
    expect(
      r.findings.find((f) => f["rule"] === "unknown-classname")?.["classname"],
    ).toBe("info_player_strat");
  }, 60_000);

  it.skipIf(!has.gameContent)("catches a prop_static vbsp would delete", async () => {
    // `models/props_fairgrounds/arcadegame01.mdl` has no MDL `$staticprop`. The compile
    // log rule in A1 reports the deletion after vbsp has already run; this reports it
    // before the compile, and the model is real stock content.
    const path = broken(
      "not-static-prop",
      (s) =>
        s +
        '\nentity\n{\n\t"id" "9003"\n\t"classname" "prop_static"\n' +
        '\t"model" "models/props_fairgrounds/arcadegame01.mdl"\n' +
        '\t"origin" "0 0 64"\n}\n',
    );
    const r = await lint(path);
    expect(r.byRule["prop-static-not-static-prop"]).toBe(1);
    const finding = r.findings.find((f) => f["rule"] === "prop-static-not-static-prop")!;
    expect(finding["severity"]).toBe("error");
  }, 60_000);

  it.skipIf(!ready)("catches a keyvalue the class does not have", async () => {
    const path = broken("bad-key", (s) =>
      s.replace(
        '"classname" "info_player_start"',
        '"classname" "info_player_start"\n\t"nonexistent_key" "1"',
      ),
    );
    const r = await lint(path);
    expect(r.byRule["unknown-keyvalue"]).toBe(1);
  }, 60_000);

  it.skipIf(!ready)("catches a value the FGD choice list does not allow", async () => {
    // hideweapons is a CHOICES key: 0/1. "2" is not a free-form string, and the engine
    // silently falls back to the default, so the map compiles and the setting does nothing.
    const path = broken(
      "bad-choice",
      (s) =>
        s +
        '\nentity\n{\n\t"id" "9001"\n\t"classname" "info_survivor_position"\n' +
        '\t"hideweapons" "2"\n}\n',
    );
    const r = await lint(path);
    expect(r.byRule["invalid-keyvalue-choice"]).toBe(1);
    const finding = r.findings.find((f) => f["rule"] === "invalid-keyvalue-choice")!;
    expect(finding["key"]).toBe("hideweapons");
    expect(finding["value"]).toBe("2");
    expect(finding["allowed"]).toEqual(["0", "1"]);
  }, 60_000);

  it.skipIf(!ready)("flags a spawnflag the FGD marks obsolete", async () => {
    // func_door's bit 1 is "Starts Open - OBSOLETE, use 'Spawn Position'". It still
    // compiles, and the door still starts closed for a mapper who trusted the label.
    const path = broken(
      "obsolete-spawnflag",
      (s) =>
        s +
        '\nentity\n{\n\t"id" "9002"\n\t"classname" "func_door"\n' +
        '\t"spawnflags" "1"\n}\n',
    );
    const r = await lint(path);
    expect(r.byRule["obsolete-spawnflag"]).toBe(1);
    const finding = r.findings.find((f) => f["rule"] === "obsolete-spawnflag")!;
    expect(finding["classname"]).toBe("func_door");
    expect(finding["bit"]).toBe(1);
    expect(String(finding["flag"])).toMatch(/OBSOLETE/);
  }, 60_000);

  it.skipIf(!ready)("flags an AABB-region class on a non-axis-aligned brush", async () => {
    // func_detail_blocker / func_block_charge / func_nav_avoidance_obstacle take the brush
    // bounding box, not its shape. A four-sided cylinder is enough to make the box much
    // larger than the drawn brush.
    const path = broken("aabb-region", (s) => s);
    const box = (await writeBrushEntityTool.handler(
      {
        path,
        classname: "func_detail_blocker",
        bounds: { mins: [0, 0, 0], maxs: [64, 64, 64] },
        confirm: true,
      } as never,
      ctx,
    )) as { entityId: number | null };
    expect(box.entityId).not.toBeNull();
    await writeVmfSolidTool.handler(
      {
        path,
        entityId: box.entityId,
        solids: [
          { shape: "cylinder", mins: [128, 0, 0], maxs: [192, 64, 64], sides: 6, axis: "z" },
        ],
        confirm: true,
      } as never,
      ctx,
    );
    const r = await lint(path);
    expect(r.byRule["aabb-region-nonaxis-aligned"]).toBe(1);
    const finding = r.findings.find((f) => f["rule"] === "aabb-region-nonaxis-aligned")!;
    expect(finding["classname"]).toBe("func_detail_blocker");
  }, 60_000);

  it.skipIf(!ready)("names a key the entity declares but ignores", async () => {
    // Both keys are in the stock FGD's prop_door_rotating block; L4D2 ignores them. A map
    // that sets health expecting a breakable door compiles and the door stays unbreakable.
    const path = broken(
      "dead-key",
      (s) =>
        s +
        '\nentity\n{\n\t"id" "9003"\n\t"classname" "prop_door_rotating"\n' +
        '\t"health" "100"\n\t"axis" "0 0 1"\n}\n',
    );
    const r = await lint(path);
    expect(r.byRule["dead-keyvalue"]).toBe(2);
    const keys = r.findings
      .filter((f) => f["rule"] === "dead-keyvalue")
      .map((f) => f["key"])
      .sort();
    expect(keys).toEqual(["axis", "health"]);
  }, 60_000);

  it.skipIf(!ready)("names the L4D2 transition faults instead of passing them", async () => {
    // The exact map that compiled clean and could not advance: an info_changelevel with
    // no landmark, no brush, no checkpoint door and no CHECKPOINT nav area.
    const path = broken("l4d2-changelevel", (s) =>
      s.replace(
        /\s*$/,
        '\nentity\n{\n\t"id" "9001"\n\t"classname" "info_changelevel"\n\t"map" "next_map"\n}\n',
      ),
    );
    const r = await lint(path);
    expect(r.byRule["l4d2-changelevel-no-landmark"]).toBe(1);
    expect(r.byRule["l4d2-changelevel-no-brush"]).toBe(1);
    expect(r.byRule["l4d2-changelevel-no-checkpoint-door"]).toBe(1);
    expect(r.byRule["l4d2-changelevel-no-checkpoint-nav"]).toBe(1);
  }, 60_000);

  it.skipIf(!ready)("flags trigger_changelevel as not the L4D2 transition", async () => {
    const path = broken("l4d2-trigger-changelevel", (s) =>
      s.replace('"classname" "info_player_start"', '"classname" "trigger_changelevel"'),
    );
    const r = await lint(path);
    expect(r.byRule["l4d2-trigger-changelevel"]).toBe(1);
  }, 60_000);

  it.skipIf(!ready)("flags a finale map that is missing its arrival changelevel", async () => {
    const path = broken("l4d2-finale-template", (s) =>
      s.replace(
        '"classname" "info_player_start"',
        '"classname" "trigger_finale"\n\t"type" "0"',
      ),
    );
    const r = await lint(path);
    expect(r.byRule["l4d2-finale-no-arrival-changelevel"]).toBe(1);
  }, 60_000);

  it.skipIf(!ready)("catches a texture scale vbsp will refuse", async () => {
    // 0.01 is below the 0.1 floor. vbsp reports this as "Bad surface extents" and names
    // a face by an index that cannot be found in Hammer, which is why catching it here
    // is worth a whole rule.
    const path = broken("bad-scale", (s) =>
      s.replace('"uaxis" "[1 0 0 0] 0.25"', '"uaxis" "[1 0 0 0] 0.01"'),
    );
    const r = await lint(path);
    expect(r.byRule["bad-texture-scale"]).toBe(1);
    const f = r.findings.find((x) => x["rule"] === "bad-texture-scale")!;
    expect(f["scale"]).toBe(0.01);
    expect(f["side_id"]).toBeGreaterThan(0);
  }, 60_000);

  it.skipIf(!ready)("catches an output aimed at nothing", async () => {
    // Appended as a whole entity block rather than spliced into an existing one:
    // editing a VMF by string surgery is exactly how you produce a file that fails to
    // parse, which tests the parser instead of the rule.
    const path = broken(
      "dangling-output",
      (s) =>
        s +
        [
          "entity",
          "{",
          '\t"id" "9001"',
          '\t"classname" "logic_auto"',
          '\t"origin" "0 0 64"',
          "\tconnections",
          "\t{",
          '\t\t"OnMapSpawn" "no_such_entity,Kill,,0,-1"',
          "\t}",
          "}",
          "",
        ].join("\n"),
    );
    const r = await lint(path);
    expect(r.byRule["output-target-missing"]).toBeGreaterThanOrEqual(1);
  }, 60_000);
});

describe("the Hammer++ compilers' own FGD", () => {
  const hasPlusFgd = has.plusFgd;

  it.skipIf(!ready)("says which schemas a verdict was reached against", async () => {
    // Reported rather than assumed. A lint that quietly widens its schema is a lint that
    // quietly stops catching things, and nothing in the output would show it.
    const r = (await readVmfLint.handler({ path: PROBE_VMF, limit: 5, collapseInstances: false }, ctx)) as {
      fgdsLoaded: string[];
    };
    expect(r.fgdsLoaded[0]).toBe("left4dead2.fgd");
    const plusFgd = r.fgdsLoaded.find((f) => /toolsplusplus\.fgd$/i.test(f));
    expect(Boolean(plusFgd)).toBe(hasPlusFgd);
  }, 60_000);

  it.skipIf(!ready || !hasPlusFgd)("knows the classes only Hammer++ declares", async () => {
    // func_detail_illusionary is not in garrysmod.fgd. Before this, a map built in
    // Hammer++ collected one unknown-classname per use of it -- the same false positive
    // the repo's Lua entities used to produce, from a different missing source.
    const path = broken("hpp-class", (s) =>
      s.replace('"classname" "info_player_start"', '"classname" "func_detail_illusionary"'),
    );
    const r = await lint(path);
    expect(r.byRule["unknown-classname"]).toBeUndefined();
  }, 60_000);

  it.skipIf(!ready)("still refuses a class no FGD declares", async () => {
    // The other half, and the one that matters: merging a second schema must not turn
    // the rule off. Without this, "no unknown-classname" above would be satisfied by a
    // lint that had simply stopped checking.
    const path = broken("hpp-typo", (s) =>
      s.replace('"classname" "info_player_start"', '"classname" "func_detail_illusory"'),
    );
    const r = await lint(path);
    expect(r.byRule["unknown-classname"]).toBe(1);
  }, 60_000);
});

/**
 * #76. Found building `hmcp_backyard`: a `prop_door_rotating` at `origin z 0` on a floor at
 * `z 0`, carrying `props_c17/door01_left.mdl` whose bounds are `mins z -54.25` -- the origin
 * sits at the model's centre, so half the door was underground.
 *
 * What passed while it was: this lint, `validate_io`, `check_vmf_rules`, all three compile
 * stages, `read_leak`, and a seven-frame `render_vmf_tour` in which the door appears nowhere,
 * because nothing offline draws a model. `read_model_info` names the trap in its own
 * description and nothing acted on it.
 */
describe("a prop sunk by its own model origin (#76)", () => {
  const both = ready && has.gameContent;

  /** The probe with one door prop at a given origin. Its floor is at z 0. */
  const withDoor = (name: string, z: number, x = 0): string =>
    broken(name, (s) =>
      s.replace(
        /^entity$/m,
        `entity
{
	"id" "9001"
	"classname" "prop_door_rotating"
	"model" "models/props_junk/gascan001a.mdl"
	"origin" "${x} 0 ${z}"
}
entity`,
      ),
    );

  it.skipIf(!both)("reports the sink, naming the model and how far", async () => {
    // gascan001a is 21.3 tall with its origin at the centre, mins z -10.719. Placed at the
    // floor's own z it stands half underground -- the same class of case #76 recorded. The
    // lint reports the sink on the map's grid (10.75), not the model's float.
    const r = await lint(withDoor("sunk-prop", 0));
    expect(r.byRule["prop-below-floor"]).toBe(1);
    const f = r.findings.find((x) => x.rule === "prop-below-floor")!;
    expect(String(f.message)).toMatch(/gascan001a/);
    expect(f.severity).toBe("warning");
    expect(f.sinkUnits).toBeCloseTo(10.75, 1);
    expect(f.suggestedZ).toBeCloseTo(10.75, 1);
  }, 120_000);

  it.skipIf(!both)("says nothing about the same prop stood on its own base", async () => {
    const r = await lint(withDoor("standing-prop", 55));
    expect(r.byRule["prop-below-floor"] ?? 0).toBe(0);
  }, 120_000);

  it.skipIf(!both)("says nothing about a prop with no floor under it at all", async () => {
    // Beside the probe, not above it: a prop at z 6000 over the map still has the shell's
    // roof under it and never reaches this branch, which sabotage is what showed. Out here
    // the downward trace hits nothing at all -- a prop hung on a wall or flying over a pit --
    // and that is not a sunk prop. `floorUnder` cannot tell it from standing exactly on a
    // floor, since it returns the point's own z either way; the trace's `hit` can.
    const r = await lint(withDoor("floating-prop", 64, 6000));
    expect(r.byRule["prop-below-floor"] ?? 0).toBe(0);
  }, 120_000);

  // A third test stood here: "costs nothing on a map with no models at all", asserting the
  // rule reports nothing on the probe. Sabotage showed it could not fail -- the probe has no
  // props, so no sabotage of the rule reaches it, and the performance claim in its name was
  // not something it checked. Deleted rather than kept: a test that cannot go red inflates a
  // count and proves nothing, which is this repository's first rule.
});

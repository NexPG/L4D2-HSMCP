# Workflow: build a campaign from an approved design (pass 2)

This is the **build pass**. It starts only when `workspaces/<addon-name>/plan/DESIGN.md` exists with
`Status: approved`. The creative decisions — chapter count, route, rooms, floors, beats,
finale type, asset palette, variability and budget — are in that file. This pass spends its
attention on geometry, exact assets, compile, nav and evidence.

If the design is still a draft, or there is no design, stop and finish
[`design-a-map.md`](design-a-map.md) first. **No new design decisions here.** Choosing which
concrete crate or sign fits a palette is execution; changing the route, a room's purpose, a
beat, a floor count or the finale type is a design change: append it to the design's
`## 15. Amendments` and get it approved instead of making it silently.

An addon lives in one local workspace: `workspaces/<addon-name>/`. It never goes into git. The
work below is ordered so each step can fail cheaply.

## Contents

- 0. Preconditions
- 1. Source geometry
- 2. Entities
- 3. Compile
- 4. Nav
- 5. Mission and add-on
- 6. Deploy and play test

## 0. Preconditions

- `workspaces/<addon-name>/plan/DESIGN.md` exists, its `Status` is `approved`, and its §14 build order
  is the order you are about to use.
- `health` reports the game, compilers, FGD and sidecar. If a piece is missing, stop and say
  what it costs; do not build around it.
- The chapter names are decided: mission `Name` is alphanumeric, map names are bare
  (lowercase, underscores fine), and the VPK base name equals the mission file base name.

## 1. Source geometry

1. `write_vmf` for each chapter.
2. Build the sealed shell from the plan's **architecture**, not as a box: a one-storey box is a
   smoke test for the pipeline, not a chapter. The 55 official chapters all change height and
   54 of 55 have terrain relief; the two deliberately flat heightfields are a rooftop and an
   apron. For every building the plan names a source: `brush` for a playable interior, `prefab`
   for a reusable whole building (`insert_prefab`), `model` for a facade. A multi-storey
   enterable building is a stack of floor slabs with stair openings, not one tall room:
   `write_building_shell` writes that shell in one call.
3. Carve the route the plan names: spawn, play space and the **safe room** at the exit with a
   real doorway. Build the boundary with the chapter: 3D skybox, fog, areaportals/occluders,
   playerclip and trigger_hurt; `write_boundary` writes fog, the sky camera, portals, clip and
   hurt volumes from `site.boundary` in one pass. Do not size the world to the nav — the corpus
   hides a median 77% of the world box behind skybox, fog and out-of-play geometry.
4. Add lights. The corpus keeps one sun per campaign and changes fog and light count per
   chapter; an interior needs the covered/headroom budget from the plan, not exterior lighting.
5. Dress the world, not just the shell: `write_vmf_terrain` + `sculpt_displacement` +
   `sew_displacement`, `write_vmf_water` with `water_lod_control`, `write_light` /
   `write_weather`, `set_solid_class` for `func_detail`, and `write_prop` with `facing` /
   `modelForward`. The owning rules are in
   [`../references/mapping/terrain-water-boundaries.md`](../references/mapping/terrain-water-boundaries.md),
   [`../references/mapping/world-dressing.md`](../references/mapping/world-dressing.md),
   [`../references/mapping/detail-and-vis.md`](../references/mapping/detail-and-vis.md) and
   [`../references/mapping/level-design.md`](../references/mapping/level-design.md).

Checkpoint: `read_vmf_leak` says `sealed: true` and `read_vmf_rooms` shows the rooms connect.
A leak here is a compiler error later.

## 1b. Blockout and critique

Before the art pass, the layout is a blockout: shells, doors, windows, stairs, terrain, one
light per zone, no props. **Look at it.**

```text
render_vmf_tour(path: "workspaces/<project>/src/<map>.vmf", step: 32, minRoomArea: 4096)
```

The contact sheet is one eye-height frame per room and doorway. A **fresh critic** reads it
against [`../references/planning/blockout-and-critique.md`](../references/planning/blockout-and-critique.md):
critical path, landmark, room roles, sightlines, openings, cover, scale, density, route choice.
Log ranked local fixes in `logs/critique.md`, fix the layout, render again. Then dress it and
render again. A layout nobody looked at is a box with a compile bill.

## 2. Entities

- `info_player_start` — one on the first map, on the floor in the spawn area. A later
  chapter is spawned by its arrival `info_changelevel` and may have none (the stock count is
  in [`../references/mechanics/campaign-wiring.md`](../references/mechanics/campaign-wiring.md));
  `write_safe_room` writes one by default, which is harmless but not the
  transition's placement.
- `info_director` — required.
- `info_zombie_spawn` — at least one, or the map is quiet.
- `info_landmark` — one in the exit safe room, one in the next map's arrival safe room, same
  `targetname`.
- `info_changelevel` — a brush over the exit safe room floor, `map` = next map,
  `landmark` = the shared name.
- `prop_door_rotating_checkpoint` — in the safe room doorway.
- `func_nav_attribute_region` — spawn, exit safe room and finale corridor; the flags and how
  they combine are in [`../references/nav/attributes-and-flow.md`](../references/nav/attributes-and-flow.md).

**Last chapter only:** a `trigger_finale` type 2 (`write_finale_setup`), its
`scripts/vscripts/<map>_finale.nut` written with `write_vscript`, `FinaleEscapeStarted` /
`FinaleEscapeFinished` wiring and `env_outtro_stats`. A last map with only a CHECKPOINT end
cannot be won. The full contract is
[`../references/campaign/finale.md`](../references/campaign/finale.md) and
[`../references/campaign/custom-finale.md`](../references/campaign/custom-finale.md); the gate
checks it in [`../checklists/map-ready.md`](../checklists/map-ready.md) §4.

Build the safe room from `references/campaign/safe-room-and-transition.md`; it is the part that
silently fails when any piece is missing.

Checkpoint: `read_vmf_lint` reports 0 and `validate_io` accepts the outputs.

## 3. Compile

`run_compile` with the stock chain or Tools++. Both maps must exit 0 at every stage. Copy the
compiled `.bsp` into the add-on staging tree.

Checkpoint: `sealed`, `lint 0`, `vbsp:0 vvis:0 vrad:0`.

## 4. Nav

1. Generate the mesh with `run_nav_generate` and `addonsToHide` (see
   `references/nav/generation.md`).
2. Put the `.nav` beside its `.bsp` in staging; keep `<map>_nav.txt` as evidence.
3. `read_nav` must say `fresh`.

Checkpoint: `read_nav_dump` says `playable` for every map. The dump shows
CHECKPOINT/PLAYER_START/FINALE on the right areas, and the live `nav_trouble_report` proves the
flow. The dump's `0x20000000` is `MOSTLY_FLAT`, not flow. No flow
means no playable map, even with a valid file.

If the build passed a `navSlopeLimit`, pass the **same value** to `run_campaign_gate`. The
gate regenerates nav; without the limit it uses the game default and can report a short
vertical connection the shipping mesh does not have.

## 5. Mission and add-on

0. Call `read_addon_author` before writing either file. If it returns `null`, ask the user once
   and store the answer with `set_addon_author`; use that name in `addoninfo.addonauthor` and
   mission `Author`. The canonical rule is in `SKILL.md` under **Author identity**.
1. `write_campaign` into `addon/missions/<name>.txt`, with the same base name the VPK will
   have. The shape and rules are in [`../references/campaign/mission-file.md`](../references/campaign/mission-file.md).
   The menu `Image` is a hard visibility key: create the VTF with `write_loading_screen` and
   point `write_mission_poster` at it; the path in the mission has no extension. The asset rule
   is owned by `mission-file.md`.
2. `addoninfo.txt`: app 550, `addonContent_Campaign 1`, campaign tag (keys:
   [`../references/campaign/addon-and-deployment.md`](../references/campaign/addon-and-deployment.md)).
3. `run_vpk_pack` from the staging directory.
4. `check_campaign` against the packed VPK and its mission entry.

Checkpoint: `check_campaign` passes, and the VPK entry list contains every map, nav, mission
and script.

## 6. Deploy and play test

Deploy per [`build-and-deploy.md`](build-and-deploy.md), then follow
[`playtest.md`](playtest.md). Record what happened; do not call the campaign done without a
play test.

Before the deploy, walk the design's `## 13. Acceptance criteria` line by line. Every
deviation from the design belongs in `## 15. Amendments` with the reason; an amendment is a
decision, not a cleanup. If a design line turned out to be impossible, stop and fix the
design before building around it.

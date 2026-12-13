# Map authoring checklist

The ten-guide synthesis is `docs/reference/l4d2-campaign-authoring.md`. This is the per-map
order to work in and the contracts the tools enforce; the final gate before calling the
campaign done is [`campaign-ready.md`](campaign-ready.md).

## 0. Blockout, before the art pass

- [ ] `render_vmf_tour` on the blockout; the contact sheet is in `evidence/tour-blockout.png`.
- [ ] A **fresh critic** (another agent, a VLM, or the user) read the sheet against
      `references/planning/blockout-and-critique.md`; `logs/critique.md` has ranked, local
      fixes with frame labels.
- [ ] The layout was fixed and a second tour rendered. Do not run a full vvis/vrad pass on a
      layout nobody has looked at.
- [ ] After the art pass, `render_vmf_tour` again: the dressing strengthens the same read.
      `run_map_test` screenshots are the in-game look; the tour is form only.

## 1. Skeleton

- [ ] `missions/<campaign>.txt` base name matches the VPK base name.
- [ ] `addoninfo.txt`: `addonSteamAppID`, `addontitle`, `addonauthor`, `addonversion`,
      `addonContent_Campaign`, `addonDescription`.
- [ ] `maps/<map>.bsp` + `<map>.nav`; `scripts/vscripts/<map>_finale.nut` if type 2.

## 2. Map goals

- [ ] First map: spawn region plus CHECKPOINT at the start; CHECKPOINT in the exit safe room,
      or FINALE on the last map. Flags: [`../references/nav/attributes-and-flow.md`](../references/nav/attributes-and-flow.md).
- [ ] Middle maps: arrival CHECKPOINT; end CHECKPOINT.
- [ ] Last map: arrival CHECKPOINT; **FINALE** over the arena, with `trigger_finale` inside it.
- [ ] `info_changelevel` + matching `info_landmark`; last map has the disabled arrival volume
      (see [`../references/mechanics/campaign-wiring.md`](../references/mechanics/campaign-wiring.md)).

## 3. Safe room

- [ ] `prop_door_rotating_checkpoint` present and resolved by class near the pair's landmark:
      the contract is [`../references/campaign/safe-room-and-transition.md`](../references/campaign/safe-room-and-transition.md).
- [ ] Door origin is the hinge, the opening fits the leaf, and the swing is clear:
      [`../references/mapping/doors.md`](../references/mapping/doors.md). Lint: `l4d2-door-hinge-at-center`,
      `l4d2-door-opening-too-wide`, `l4d2-door-swing-blocked`.
- [ ] 4 `info_survivor_position` on a below-ground start.

## 4. Finale (last map)

- [ ] `trigger_finale` type 2; script `scripts/vscripts/<map>_finale.nut`.
- [ ] DirectorOptions stage list (`PANIC`, `TANK`, `DELAY`, `SCRIPTED`).
- [ ] Escape trigger: `FinaleEscapeStarted` -> enable; `OnStartTouch` ->
      `FinaleEscapeFinished`, `RollStatsCrawl`, credits.
- [ ] `env_outtro_stats`; a real +use object or a trigger the player can understand.
- [ ] Test from the campaign menu, not only `+map`: ordered markers and menu steps are in
      [`../references/testing/harness.md`](../references/testing/harness.md), probe shapes in
      [`../references/testing/entity-probes.md`](../references/testing/entity-probes.md).

## 5. World

- [ ] Boundaries: vehicles/fences/trees/buildings/cliffs, then fog; no bare ground-to-sky seam.
      Owners: [`../references/mapping/level-design.md`](../references/mapping/level-design.md) and
      [`../references/mapping/world-dressing.md`](../references/mapping/world-dressing.md).
- [ ] Terrain: grid -> displace -> sculpt -> sew -> paint; keep flat under doors/props.
      Owner: [`../references/mapping/terrain-water-boundaries.md`](../references/mapping/terrain-water-boundaries.md).
- [ ] Water: `func_water_analog` + `water_lod_control`; boardwalk joined to nav. Same owner.
- [ ] Detail: props, grass, trash, signs, lights; keep door approaches and nav clear. Place
      props with `write_prop` `facing`/`modelForward` and `floorZ` (no sunk or floating props).
      Owners: [`../references/mapping/detail-and-vis.md`](../references/mapping/detail-and-vis.md),
      `world-dressing.md` and
      [`../references/mapping/model-facing.md`](../references/mapping/model-facing.md).
- [ ] `read_static_props` / `read_model_info.hasPhysics`: a prop without `.phy` needs a clip
      brush; `spawnflags 2` is decoration only.
- [ ] `read_static_props.solidity`: a solid prop is `solid 6`; an omitted key compiles to 0.
- [ ] `read_model_info.staticProp` / `read_vmf_lint` `prop-static-not-static-prop`: a
      `prop_static` needs a `$staticprop` model, or vbsp deletes it and exits 0. The flag is necessary,
not sufficient: some flagged models are still dynamic-only, so read the compile's
`vbsp-deleted-prop` findings.
- [ ] `check_map_assets(bsp, vmf)` returns no errors: missing or loose assets, props without
      `.phy` and props compiled with `solid 0` are all in one ranked fix list, not spread
      across three reports.

## 6. Gate

- [ ] `run_compile` clean; `read_map_geometry` under limits.
- [ ] `run_nav_generate` `fresh: true`, dictionary true, dump `playable`.
- [ ] A build with `navSlopeLimit` passes the same value to `run_campaign_gate`; the gate
      regenerates nav and the game default can differ.
- [ ] `nav_trouble_report` returns `pass`: orphan, missing Finale/Checkpoint/Battlefield,
      overlap, corner-to-corner, non-walkable connections. A failure comes with the selected
      areas' coordinates; fix the geometry rather than deleting nav areas.
- [ ] `check_finale`: type, script, DirectorOptions stage count, FINALE area, arrival
      changelevel and `FinaleEscapeStarted` wiring. `check_finale_contract` adds the
      FINALE/RESCUE_VEHICLE/ESCAPE_ROUTE areas and the gas cans for type 4.
- [ ] `check_gamemode_contract` on a map with `info_gamemode`: every `OnCoop`/`OnVersus`/
      `OnSurvival`/`OnScavenge` target resolves and `info_map_parameters` keys are known.
- [ ] `check_ai_contract`: `info_survivor_rescue` has a RESCUE_CLOSET nav area; hiding spots
      and nav blockers are counted.
- [ ] `read_item_density`: the spawner total is in range for the chapter, not five.
- [ ] `read_static_props` with the `vmf`: a missing `.phy` on a decorative model is not a
      failure; on a solid prop it is.
- [ ] The gate's `audit` stage: item spawners against the ~150 budget, displacement count,
      the four atmosphere controllers, and duplicated targetnames (a shared name fires an
      output at every copy; a warning, not a failure).
- [ ] `read_map_anatomy(corpus: true)` returns `corpus.ok: true`: at or above the minimum of
      the 55 official chapters for nav areas, height bands, rooms, hidden world margin,
      displacements, props and brush models. Below a minimum is not a style choice; no stock
      chapter is that low. The table is [`../reference/l4d2-official-anatomy.md`](../../../docs/reference/l4d2-official-anatomy.md).
- [ ] `run_map_test` with the exact nav-generated BSP/nav pair; screenshot per requested
      mechanic. `NAV ERRORS` or `Map is unplayable` in the log fails the run.
- [ ] `check_campaign(vpk: ...)` reads the installed archive.
- [ ] `check_modes`: scavenge gas cans, the survival trigger, the last coop/versus ending,
      duplicate maps and known mode names.
- [ ] Or run all of the above as `run_campaign_gate` and require `ok: true`.

The gate's shipping BSP is the **nav-generated** one. The engine appends its string-table
dictionary at nav time; shipping the compile output beside a nav made from the baked copy
is the stale pair that reads in game as `Map is unplayable`.

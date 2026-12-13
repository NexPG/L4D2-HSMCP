# Changelog

Versions follow [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`, with a
prerelease suffix (`-alpha`, `-beta`) while the toolchain is still being proven on the
target game. A version is bumped in the same commit as the change it describes, together
with a line here.

## 0.0.357-alpha - 2026-12-13

- **`render_vmf_tour` shows 16 frames, not 9.** The critique of the Cold Storage rebuild had
  29 and 48 views; with a 9-frame cap every doorway frame was omitted, so the critic could not
  see the openings and had to measure them. The sheet now holds 16, enough for every room plus
  most doors on a chapter; the omitted list still names what did not fit.
- **The tour's default cell budget is 16M, not 4M.** A 5.39M-cell chapter was over the old
  default and refused the tour; the critic had to pass `maxCells: 8000000` by hand. The new
  default covers the built chapters; a larger one still raises it.

## 0.0.356-alpha - 2026-12-11

- **`write_building_shell` cuts windows, not only doors.** A shell with door openings and no
  windows is a box with a lid; the tool now takes `windows` with `sill`/`height` and writes the
  wall below, the head above and the side segments, on any side and storey. The wall builder is
  one loop over four sides and a cut list instead of four near-identical blocks.

## 0.0.355-alpha - 2026-12-11

The third cold run's maps were playable but read as boxes: flat ground, one route, shells
without dressing. The cause was not the builders but the quality floor — a plan could pass with a
plate and a corridor, and the gate never measured the result against the official corpus.

- **The gate now has an `anatomy` stage.** It runs `read_map_anatomy(corpus: true)` on the
  shipping BSP and stops if the chapter is below the minimum of the 55 official chapters:
  1,045 nav areas, 7 height bands, 12 rooms, 19% hidden world margin, 1 displacement patch,
  193 props and 45 brush models. A box cannot pass.
- **`check_map_plan` warns `route-no-branch`** when the plan has only a critical route, and
  **`prefab-none`** when no building uses an official prefab; the warning says to query
  `read_official_prefab` or state why the theme has no match.
- **`references/planning/space-grammar.md`** distils the campaign dossiers into the design
  grammar the counts cannot carry: the boundary device, the safe room → threshold → fight →
  set piece → vista → rest arc, the 13 campaign arcs, terrain relief, brush+prop architecture
  and the honest prefab catalogue (swamp houses, trailer, tent, entity groups; no auction hall).
  Routed from `SKILL.md` and `design-a-map.md`.

## 0.0.354-alpha - 2026-12-11

The third cold run built and packed a campaign, and its friction named the next layer of
tooling. This closes the ones that are conventions, not taste.

- **`write_building_shell` door floors are storey numbers, 1-based.** `floor: 2` on a two-storey
  building cut the roof; the loop was 0-based while plan levels and `stairOpenings` are 1-based.
  The tool, the schema and the warning now say storey 1 = ground.
- **The arrival `info_changelevel` names this map, as stock does.** `check_finale` gained and now
  loses a `finale-arrival-self` warning: `c1m2_streets` and `c5m2_park` name themselves, and the
  landmark identifies the pair. The finale page said "previous chapter" and contradicted
  `write_changelevel`; it now matches the stock BSPs.
- **`write_boundary`'s clip is `TOOLS/TOOLSCLIP`, and the limits are stated.** A playerclip wall
  stops the survivor, not the generator; to keep a surface out of nav, make the clip a slab less
  than 72 u above it. An occluder is a thin slab: a room-sized volume is solid for nav and blocks
  the floor above.
- **`read_map_anatomy(corpus: true)` holds a chapter to the official minima.** Nav areas (1,045),
  height bands (7), rooms (12), hidden world margin (19%), displacements (1), props (193) and
  brush models (45) are the lowest values in 55 chapters, not medians. `map-ready` requires
  `corpus.ok: true`; the table is `docs/reference/l4d2-official-anatomy.md`.
- **Nav generation tries `direct` first.** `via: "steam"` hung after the map loaded for 420 and
  900 s in run 3 while `direct` finished the same map in under a minute; the docs now timebox
  Steam to 90 s after the unfreeze and treat 0 areas, not a non-open origin, as the trigger.
- **`staticProp` is necessary, not sufficient.** The MDL flag is what `read_model_info` reads,
  but vbsp still deleted two flagged models with "must be used on a dynamic entity"; the field
  and the checklist say to read the compile's `vbsp-deleted-prop` finding.
- **A stair flight with treads under 24 u says to leave a 72 u landing at both ends**; a flight
  flush with a slab generated areas on the steps and no link across them.

## 0.0.353-alpha - 2026-12-11

- **A live nav report from a stalled analysis is advisory, not a verdict.** `nav_analyze` is
  asynchronous and the report is issued in the same frame; the engine then selects the whole
  mesh (`Orphan check found 537 areas` on 537) and every count swings with the frame —
  `Missing Finale` went from pass to 230 on identical geometry. The tool now recognises an
  analysis that did not finish (no `DONE` line, a percentage below 100, or an Orphan count equal
  to the nav's area count), drops all live failures and the selection, keeps the raw checks, and
  returns `warn`. The gate accepts it; the offline `read_nav_dump` and `nav_reachable` are the
  stable oracle, and the selected sets need a human `nav_edit` pass.
- **A finale trigger gets its model.** `write_finale_setup` omitted `model` when the caller did
  not pass one; vbsp printed `trigger_finale ... missing modelname` and the map shipped a
  trigger with nothing to look at. It now writes a stock model
  (`models/props_misc/german_radio.mdl` is the FGD default but is not installed in L4D2;
  `models/props_unique/generator_switch_01.mdl` is), overridable.
- **A disabled finale says how to start.** When the trigger starts disabled (the custom
  default), the tool says to wire `Enable` or `ForceFinaleStart` from a button, trigger or
  `logic_relay`; the warning is in the reply, not only in `check_finale`.

## 0.0.352-alpha - 2026-12-11

The second cold run finished both chapters and exposed six product defects. This closes the ones
that cost the run time.

- **The live orphan check no longer declares a whole mesh orphan.** `nav_analyze` is
  asynchronous: a report issued at `Custom game-specific analysis... 0%` has no reachability
  data and selects every area (537 of 537). `nav_trouble_report` now reads the last analysis
  percentage, returns a `nav-analysis-incomplete` warning, discards the orphan failure and the
  mesh-wide selection, and keeps every other check: an all-orphan mesh is `warn` (the gate
  accepts it), while a real `Missing Battlefield` next to it still fails. The offline dump is
  the orphan oracle.
- **A portal buried in a solid block is caught before vbsp.** `check_areaportals` passed a portal
  whose rim was sealed but whose faces looked into world geometry; vbsp then stopped with
  `areaportal brush doesn't touch two areas`. It now probes both faces and reports
  `portal-not-in-opening`.
- **The model renderer mounts the DLC archives.** `read_model_info` found
  `models/props_misc/lamp-1.mdl` and `models/props_vehicles/semi_truck3.mdl` while
  `render_model_views` returned size 0: the renderer opened only `left4dead2/pak01_dir.vpk`, and
  their `.vvd`/`.vtx` live in `left4dead2_dlc*`. The content chain now opens the base archive and
  every DLC directory in the engine's order. Regression test on both models.
- **A door node on the wall line is inside the building.** The even-odd footprint test called a
  point on the edge outside about half the time, a false `node-outside-building` on the most
  ordinary door placement. The node test now allows one unit of edge tolerance.
- **`read_vmf_leak` checks a full-size outdoor chapter by default.** The 4-million-cell budget
  refused every 9,000-by-7,000-unit site at the default 16 u step (about 42 million cells). The
  default is 64 million; the measured run took 13 s and returned `sealed: true`.
- **The tools state their placement limits.** `write_building_shell.floors` is the total storey
  count, not storeys above the ground. `write_safe_room` says a first chapter's player start is
  the map's insertion point, not the safe room. `write_terrain_profile` says its shared solid
  bottom cannot leave an `excavated` room open.
- Documented the nav analysis state, the leak budget, the shipping pair under `src/nav/`, the
  custom finale's disabled default, and the harness's inability to start a custom finale with
  `ent_fire`/`EntFire`.

## 0.0.351-alpha - 2026-12-11

- **HDR-only skies compile.** L4D2 ships HDR lightmaps and HDR-only sky faces; `run_compile`
  ran `vrad -both`, demanded an LDR sky set that does not exist, and forced
  `allowMissingSkyFaces: true` on every official sky. It now builds `-hdr` by default and checks
  `hdrComplete` for an HDR build, `ldrComplete` only for an explicit LDR one. Regression test on
  `sky_l4d_c1_1_hdr`.
- **`health` sees a stale session.** It compared `dist/` mtime with `src/`, which is both fresh
  after a build even when the running process loaded an older package. It now also compares the
  running `VERSION` with `package.json` on disk and reports `stale: true` with the two numbers.
- **A failed nav run says what is now unusable.** `run_nav_generate` adds a per-map warning when
  generation did not complete (`timeout`/`exited`) or the written `.nav` is stale: do not gate,
  test or pack that mesh.
- **The live nav report is documented.** `troubleshooting/nav-trouble-report.md` maps
  `Missing Battlefield`/`Finale`/`Checkpoint`, `Orphan`, `Floating/interpenetrating world` and
  non-walkable connections to their fixes, and says not to delete world solids to silence them.
  Routed from the mistakes table and the reference map.
- `read_nav_dump` now says the binary `.nav` is the usual mistake and points at
  `read_nav_areas`.
- Tool count: 343.

## 0.0.350-alpha - 2026-12-11

- **`No Steam logon` has a recovery, not just a limit.** A stale or half-logged-in client
  produces the same message as the one-account limit. The skill now says: close every
  `left4dead2.exe`, restart the game client (then Steam), and retry — sometimes more than once,
  because the auth state is cached per process. Never run two clients at once; `-multirun` is not
  a second Steam login. The rule lives in `references/testing/multi-client.md`, with the harness
  and the mistakes table pointing at it.
- Tool count: 343.

## 0.0.349-alpha - 2026-12-11

- **The plan's heightfield imports.** `write_terrain_profile` writes `terrain.heights` as two
  triangular prisms per cell sharing a flat bottom: the surface is exact at every grid corner and
  the patch seals, which a displacement does not. It reports the steepest corner slope and warns
  above 45 degrees, where nav stops. `write_vmf_terrain` remains the smooth displaced patch for a
  slope or profile; this is the arbitrary grid from `plan.json`.
- Tool count: 343.

## 0.0.348-alpha - 2026-12-11

- **A storeyed shell is one call.** `write_building_shell` writes the ground slab, perimeter
  walls per floor with door openings and lintels, a slab above every floor with stair openings
  cut out, and a roof. The multi-storey building the plan now requires no longer starts with an
  afternoon of hand-placed slabs.
- **The boundary is one call.** `write_boundary` writes the chapter's dominant device: fog
  (`start/end/farz/colour`), a `sky_camera`, areaportals and occluders (through the same
  `writePortal` path as `write_portal`), playerclip volumes as `TOOLS/TOOLSPLAYERCLIP` world
  brushes, and `trigger_hurt` volumes. The corpus median is 33 areaportals and 28 clip volumes
  per chapter; hand-placing them is what an agent skips.
- Tool count: 342.

## 0.0.347-alpha - 2026-12-11

- **Anatomy in the product.** `read_map_anatomy` promotes the 55-chapter study instrument: world
  box against the playable nav and its hidden margin, 64 u height bands, rooms split at height
  steps, vertical edges, headroom by a ray sample, the `CONTENTS_DETAIL` brush layer vbsp strips
  from the entity lump, props by family, boundary entities, fog/sun/sky, materials and vis. Point
  it at an official chapter to learn from it or at our own to audit it.
- Tool count: 340.

## 0.0.346-alpha - 2026-12-11

- **The survey keeps the architecture.** `plan_from_map` split rooms only at nav door tags,
  which stock meshes often lack, and hardcoded `enterable: false`: `c1m1_hotel` came back as
  one enterable building, one floor, no doors. Rooms now split at height steps as well, stacked
  footprints with at least half overlap become one building, door entities become entrances, and
  stairs are recorded where two stacked floor footprints overlap. The same hotel now surveys as
  3 enterable, 3 multi-floor buildings with 12 entrances and 8 stairs.
- **An imported survey is exempt from authoring rules.** A side entrance far from the route is a
  measured door, not a design error; `entrance-off-route` and `entrance-z` no longer fire on
  `origin: "imported"`. The survey of `c1m1` checks with zero findings instead of a screen of
  false errors.

## 0.0.345-alpha - 2026-12-11

- **The detail layer is measured, not assumed lost.** `readBrushes` decodes the BRUSHES lump and
  counts `CONTENTS_DETAIL`. On `c1m1` that is 941 detail brushes, 701 of them the plain
  SOLID|DETAIL value — exactly the 701 `func_detail` entities the VDC dissection lists. vbsp
  removes the entity; the layer is still countable.
- **An areaportal is checked before the compile.** `check_areaportals` samples every rim face
  2 u outward and requires a **world** brush there; a `func_detail`/`func_wall` edge is a gap,
  which is the compile that stops with `Areaportal leak !`. It also reports a portal thick
  enough to be a wall.
- **A live `func_instance` is expanded, not handed to vbsp.** L4D2 is Source 2009, where vbsp
  cannot expand an instance. `run_compile` already collapsed them through the sidecar into a
  temporary copy; the result reports `instances.collapsed` and the files. The editor-sequence
  runner executes its commands verbatim, so it now refuses a live instance and names
  `run_compile` instead of letting vbsp crash.
- Tool count: 339.

## 0.0.344-alpha - 2026-12-11

- **The plan refuses a flat box.** `site.boundary` is required at approval: the dominant device,
  fog start/end/farz, 3D skybox, the world margin beyond the nav, and the areaportal, occluder,
  playerclip and hurt counts. A flat heightfield now needs `site.flat` and a reason, and a
  chapter with no enterable building of two levels needs `site.singleStorey` and a reason.
  Buildings name `source` (`brush`/`prefab`/`model`) and a prefab/model must name the asset.
  The finale names `kind` (holdout or gauntlet), vehicle and throwables.
- **The build workflow no longer says a box is enough.** `new-campaign.md` builds the shell from
  the plan's architecture and boundary, with the corpus numbers as the bar: every official
  chapter changes height, 54 of 55 have relief, and the median chapter hides 77% of its world
  box.
- **The measured corpus is a doc.** `docs/reference/l4d2-official-anatomy.md` records the
  55-chapter medians, eight boundary archetypes, density-with-denominator budgets and what a
  BSP cannot show.
- **Web-verified engine rules.** An areaportal only seals when every edge touches solid world
  geometry, and `func_detail` does not seal it; `func_instance` is unreliable in Source 2009, so
  prefabs are the shipping path. Both are in the skill with their sources. Tool count: 338.

## 0.0.343-alpha - 2026-12-11

- **Inherited mojibake repaired.** Entries older than `0.0.100` carried the cp1252 reading of a
  UTF-8 em dash, en dash, arrow and ellipsis (the familiar `a-hat + euro` sequences), and two
  comments in `bsp/ambient.ts` carried the same artifact. Replaced with the characters they
  meant; no behaviour change.

## 0.0.342-alpha - 2026-12-11

- **No stored model/axis table.** The skill no longer carries a list of models and their front
  axes. A list is wrong the moment an add-on arrives, and a family rule is wrong for the next
  model in the family, so `model-facing.md` states the rule instead: measure the exact `.mdl`
  with `render_model_views`. The audit section now says to render one instance of a family and
  apply that answer to the family, rather than consulting rows.
- `write_prop`'s `modelForward` help, `preview_model view`, the coverage table, the tools index
  and the campaign-ready checklist point at the measurement instead of a table. The camera
  convention stays documented and tested, because that is what makes the pictures trustworthy:
  the offline sheet and the engine preview room agree on `cara_95sedan` and `bench001`, and the
  bench's backrest is at `-Y` by geometry (mean Y `-12.7` of the top vertex band).

## 0.0.341-alpha - 2026-12-11

- **A model can be measured on the spot.** A compiled `.mdl` stores bounds, not a facing, so
  every previous answer was "open HLMV and look". `render_model_views` renders a labelled
  contact sheet — front/back/left/right/top plus an info tile — from the parsed VVD/VTX
  geometry and VMT/VTF textures, in process: no HLMV, no compile, no game, no Python. Each
  tile names the camera axis and carries an axis cross at the origin (+X red, +Y green,
  +Z blue). `read_model_orientation` returns the numbers that decide placement: hull,
  footprint, long horizontal axis and the origin's distance to each face.
- **It works for a model that just arrived.** `vpk` mounts an add-on archive in front of the
  game, and `chainContent` reads the first source that has the path, so a reskin's VMT/VTF
  wins exactly as it does in the engine.
- **The convention was checked twice.** The offline sheet agrees with the engine preview room
  on `cara_95sedan` (`x+`) and `bench001` (`y+`); the skill page records the tile that showed
  the front, not a family guess.
- `model-facing.md` is rewritten around "measure, look, then place", with the reading rule for
  each tile and `write_prop facing/modelForward/floorZ`.
- Tool count: 338.

## 0.0.340-alpha - 2026-11-29

- **CI is green again.** Five tests added during the study called the Python sidecar or a
  resolved game install without a skip guard, so the bare Windows runner failed even though
  the logic was correct. `rename`, `vtfcheck`, `archive`, `binaries` and `nucsource` now
  declare `has.sidecar`/`has.gameContent` dependencies. A locally simulated bare runner runs
  1,683 tests and fails none; the CI floor is 100.

## 0.0.339-alpha - 2026-11-29

- **Lump patches are now a capability.** Web documentation and a public patch generator
  confirmed the 20-byte header (BSP version, lump index, lump version, payload length, map
  revision). `read_lump_patch` reads and validates it; `write_lump_patch` takes the revision
  from the target BSP. An add-on can change a stock map's entity lump without a recompile.
- **The last unsupported extensions have an explanation.** `lump-patches.md` documents
  `.lmp`, compiled `.vcs` shaders and `.sht` sheet sources; `check_vpk_integrity` no longer
  lists `.lmp` as unsupported.
- Tool count: 336.

## 0.0.338-alpha - 2026-11-29

A study of 421 installed Workshop VPKs (26,538 entries, 6.74 GB) turned into fixes and new
capability. Every regression fixture is a small prefix or copy of a real published file; no
add-on id, path or value was hard-coded into the skill.

- **Validators stopped failing valid content.** `checkNut` handles Squirrel verbatim strings,
  `#` comments, quoted values with trailing comments and `then` as a member name;
  `checkVmt` accepts shaders whose texture input is not `$basetexture`; `parseVmtSource`
  tolerates excess trailing braces and reports them. Published-script false errors fell
  8 → 0 and material false errors 194 → 1 (the remaining file has genuinely malformed
  KeyValues).
- **Checks that no longer lie.** `check_vtf` reads the resource table and fails a corrupt
  sheet sequence that a header-only pass accepted; `vtf_resources` returns `readError`
  instead of throwing. `check_vpk_integrity` sweeps every VPK entry for CRC and missing
  numbered archives. `validate_addon` checks bundled `.nav` freshness and game data files.
- **VScript contract completed.** `NAMED_HOOKS` lists the six C++ → VScript callbacks and
  their `Mode*`/`Map*` variants; new `engine-hooks.md` and `netprops.md` pages explain
  multiplexing, load order, the hook snapshot and prop writes. `read_nuc_source` can find a
  plaintext `.nut` shipped beside a `.nuc` inside an add-on VPK.
- **Data files are first-class.** `check_game_data_file` handles melee registration,
  population weights, talker rules, level sounds, gamemodes convars, weapon scripts and
  colour-correction LUTs; `game-data-files.md` and `materials.md` document the families.
- **Archive and asset tooling.** `extract_nested_archive` opens a `.7z` stored as a VPK
  member (py7zr pinned in the sidecar); `check_addon_binaries` audits every model, WAV, VTF,
  particle and BSP in one sidecar call; `write_material_set` generates validated VMT sets
  from one template with dry run and guarded writes.
- **Root cause of the earlier false positives recorded:** B34 was `\s*` crossing a newline,
  not the comment handler; B35 was a verbatim string swallowing the following `)`.
- Tool count: 334. Tests: 274 files, 2,151 passed, 32 skipped.

## 0.0.337-alpha - 2026-11-29

- **Entity class provenance.** `read_fgd_class` reports `source` for one class and
  `declaredIn` for a listing; a class from a merged community FGD is no longer mistaken for
  stock content.
- **A stale client catalogue has one page.** `troubleshooting/stale-tool-catalogue.md`: compare
  `health.tools.count`/`build.stale`, rebuild and reconnect before working around a missing tool.
- **Five skill routing gaps closed.** Pass 2 owns the last-chapter finale; playtest routes to the
  runtime harness and probes; world-building steps link their owning pages; `mission-file.md`
  owns the menu `Image` asset; author identity has one wording. A read-only subagent audit found
  them, and the fixes stay inside this project.
- **Props land on the floor.** `write_prop floorZ` writes `origin.z = floorZ - mins.z` from the
  model's own bounds; no agent arithmetic for sunk or floating props.
- **Offline renders are no longer black.** `info_changelevel`, `func_nav_attribute_region` and
  sibling volume brushes are non-solid; `stand` + `eyeHeight` no longer double-lifts the eye and
  the tour fallback skips rejected seeds. Prevention: `troubleshooting/black-vmf-render.md`.
- **One look at a material family.** `preview_asset(asset: "BRICK/*", limit: 8)` returns one
  captioned contact sheet of real VTF previews; `decodePng` now reads both RGB and RGBA.
- Tool count: 329. Tests: 270 files, 2,126 passed, 32 skipped.

## 0.0.336-alpha - 2026-11-29

- **The model catalog is now queryable by fact.** `read_model_catalog` filters the stock VPK
  by measured hull, `$staticprop`, `.phy` and material, with paging and size sort. A separate
  pass showed the "missing" atmosphere writers already exist; only `write_ambient_music`
  lacked handler tests, which it now has.
- **Decompiled sequences keep what the MDL stores.** `activitymodifier`, per-sequence
  `iklock`, `keyvalues`, `node`/`transition` and `worldspace` are written; `delta` is
  reported. Weight-list A/B corrected: `v_huntingrifle` has 18 non-default lists, all on
  vertex-less finger bones, so none survive the stock-compiler filter.
- **Skill navigation and entity findability.** The tool catalogue now lists all 329 tools;
  Contents bullets are checked by a test, every registered tool must appear in the catalogue,
  and `read_entity_coverage` returns all 219 stock class names. Family pages own the classes
  they describe. `read_fgd_class` reports which FGD declares a class, so a merged community
  class is not mistaken for stock.
- **Compile and audit gaps are closed.** `read_nuc_source` links a compiled `.nuc` to the
  plaintext source Valve ships instead of reimplementing ICE; `check_map_assets` returns one
  ranked fix list from dependencies, static props and source lint, and `run_campaign_gate`'s
  audit stage carries it. Hammer++ parity is accounted for; the only gaps are mouse, 3D view,
  selection, engine nav and save semantics, plus HLMV in headless.
- **Workshop handler tests run without Steam.** `setSteamClientForTests` and
  `setLegacyUpdateForTests` pin `clearPreview`, `clearTags`, `keyValueTags`,
  `contentDescriptors`, the 40-page cap, `needsAgreement` and error wording.
- **Flow has no offline oracle.** Seven stock meshes: only c1m1, c1m4 and c2m1 carry
  PLAYER_START; the mesh stores no flow distance or jump/climb cost. `nav_trouble_report`
  stays the authority.
- Tool count: 329. Tests: 269 files, 2,121 passed, 32 skipped.

## 0.0.335-alpha - 2026-11-28

- **Foundation addons are required items, not copies.** A Workshop add-on can be a library,
  framework or shared asset pack that other add-ons build on. Dependents declare it on the
  Workshop page, never in `addoninfo.txt` or the upload VDF, and keep its scripts and assets
  out of their own VPK. The rule is in `SKILL.md`,
  `references/campaign/addon-and-deployment.md` and `references/scripting/addons.md`.
- **The add-on script set was wrong and is now correct.** The skill said "four"
  `*_addon.nut` scripts; L4D2 runs three: `mapspawn_addon.nut` (root, before entities),
  `director_base_addon.nut` (`DirectorScript`, every round) and `scriptedmode_addon.nut`
  (`g_MapScript`, scripted modes). The same pages now document library/plugin hosts and
  `StringToFile`/`FileToString` settings under `left4dead2/ems/`, with the fork hazards:
  class-name replacement, unnamespaced globals, colliding settings paths and chat commands.
- **The workshop VDF tools say what they cannot do.** `write_workshop_vdf` and
  `read_workshop_vdf` now state that required items are Workshop page metadata; neither the
  VDF nor the VPK has a field for them.
- Study note: `.develop-diary/04-log/2026-11-28-workshop-addon-study.md` (not shipped). Open
  product gap: an installed-addon conflict audit (plugin classes, globals, settings paths).
- Router: 378 lines, ≈9,330 tokens by the controlled attachment measurement.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.334-alpha - 2026-11-27

- **No prepared author name anywhere.** The skill's author-identity rule now says there is no
  default and no prepared name: before the first addon, ask the user what name should appear,
  store it with `set_addon_author`, and use it for every `addonauthor`/`Author` field. Replace
  it only when the user asks; future writes use the new name, files already written keep the
  old one. The explicit nickname that had been used as an anti-example is gone from the skill,
  and the worldspawn test fixture uses a neutral `Test Author`.
- **Router size corrected.** A controlled re-measure (same prompt with a one-line attachment
  versus `SKILL.md`) puts the router at **≈9,164 tokens**, not the 8,532 from the first pass;
  that session's cache accounting was inconsistent. The one-router decision is unchanged.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.333-alpha - 2026-11-27

- **The last mixed reference pages are split.** `five-drawings` (344 lines) keeps the schema,
  checks and drawings; the survey half is `references/planning/plan-survey.md`.
  `model-authoring` (204 lines) keeps authoring, import and QC; the decompiler's recovery rules
  and limits are `references/mapping/model-decompile.md` (125 lines).
  `worldspawn-and-damage` keeps sky, music and damage; the `info_game_event_proxy` vs VScript
  event lists are `references/scripting/game-events.md`. Every new page is routed from
  `SKILL.md`.
- **Tool names are qualified in one rule, not repeated per page.** `SKILL.md` now says a bare
  `write_vmf` is `l4d2-hsmcp:write_vmf` (or `tools["l4d2-hsmcp"].write_vmf` in Code Mode), and
  another server's tool keeps its own prefix. The duplicate "primitives" paragraphs were
  merged into one.
- **`SKILL.md` size is measured, not estimated.** 370 lines and **≈8,532 tokens** by the
  provider's tokenizer (an attachment run used 19,194 input+cache tokens against 10,662 for the
  same prompt without the file). The ~5k recommendation is knowingly exceeded: the reference
  table is the only index, and moving it would create the second index the structure rules
  forbid.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.332-alpha - 2026-11-27

- **The server now tells the agent to load the skill before its first tool call.** The MCP
  instructions name the `skill` tool (OpenCode) and `l4d2-hsmcp://skill/SKILL.md` (other
  clients) and say the skill owns the workflow. Measured on the same nav request: before the
  change the agent made 12 `execute` calls without loading the skill; after it, one skill load
  and 4 `execute` calls, with the same correct answer.
- **Task evals now run, not just describe.** `src/core/typescript/skill/eval-tasks.ts`
  (`pnpm eval:tasks`) runs each case in `evals.json` in its own `workspaces/eval-*` directory,
  checks the artifact (plan JSON, VMF), the tool calls that produced it and the final answer,
  and writes a report to `.develop-diary/evals/`. All four cases pass on
  `deepseek-v4.1-flash`: the imported `c1m1_hotel` plan (`origin=imported`, 7 routes, 51
  buildings, zero findings), the chapter-transition diagnosis, a sealed two-map safe-room
  compile (lint 0, leak 0) and the stale-nav answer. The skill was loaded in every case.
- The trigger and task runners share one session helper (`opencode-session.ts`), so the event
  stream, stdin rule and standalone mode are defined once.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.331-alpha - 2026-11-27

- **The server is now `l4d2-hsmcp`.** The package name, `bin`, MCP server name, OpenCode server
  key and `L4D2_HSMCP_REPO` use the new name; the Code Mode namespace is
  `tools["l4d2-hsmcp"]`. `HAMMER_MCP_REPO` is still read when the new variable is unset, so an
  existing MCP config keeps working, and attribution to the upstream `Hammer-MCP` projects is
  unchanged. The on-disk state directory stays `.hammer-mcp` so an existing config and the
  Python venv are not orphaned.
- **The launcher is a real tracked file, not a config one-liner.** `bin/l4d2-hsmcp.mjs` runs
  `dist/index.js` from its own location and is the package's `bin` entry, so
  `node bin/l4d2-hsmcp.mjs` works from the root, from `src/` and from an installed package.
  `opencode.json` locates it, sets `L4D2_HSMCP_REPO`, and imports it; the launcher never
  changes the working directory, so a global install still anchors to the user's project.
  `install` now writes that launcher into `.mcp.json`; it used to write a path that did not
  exist (`dist/core/typescript/index.js`). An existing `.mcp.json` keeps its old
  `hammer-mcp` key until it is deleted, because the installer preserves declared servers.
- Verified after the rename: `opencode mcp list` connected from the root and `src/`, and the
  trigger eval stayed at 20/20.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.330-alpha - 2026-11-27

- **OpenCode sessions now have the L4D2 tools, not only the instructions.** `opencode.json`
  registers the `hammer-mcp` server. OpenCode resolves a local MCP `command` against the
  session's directory, so `["node", "dist/index.js"]` failed with `Cannot find module
  .../src/dist/index.js` in `src/` (reproduced with `opencode mcp list`). The entry is a
  `node -e` bootstrap that walks up to the package named `hammer-mcp`, changes to that
  directory and imports `dist/index.js`. Verified connected and callable from the root and
  from `src/`.
- **The trigger evals have a runner.** `src/core/typescript/skill/eval-triggers.ts`
  (`pnpm eval:triggers`) sends each query in `evals/trigger-queries.json` as a routing probe,
  records the `skill` tool calls, and writes a report to `.develop-diary/evals/`. Baseline:
  **20/20 at 3 runs** on `deepseek-v4.1-flash` and **20/20 at 1 run** on `claude-haiku-5-5`,
  with no false positives on the near-miss queries. The skill setup scripts live in
  `src/core/typescript/skill/` rather than a top-level `scripts/` directory.
- The earlier "nav does not load the skill" result was not a description fault: the server was
  not connected, and a piped child process blocked on stdin. Both are fixed; the skill now
  loads for that query in about 4 s.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.329-alpha - 2026-11-27

- **The skill is discoverable from any repository subdirectory.** The `skills` entry in
  `opencode.json` resolves against the session's working directory, not the config file, so a
  session started in `src/` or `workspaces/<project>/` failed with `Unable to load skill
  l4d2-hsmcp` (reproduced with a real run). `scripts/link-skill.mjs` creates the gitignored
  `.opencode/skills/l4d2-hsmcp` directory link to `skill/l4d2-hsmcp`; `pnpm skill:link` runs it
  directly and `prepare` runs it on install. The link is a pointer, so the skill still has one
  copy.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.328-alpha - 2026-11-27

- **Terminology pass: `saferoom` is gone from prose.** The skill says `safe room` / `safe-room`
  consistently; the tool name `write_saferoom_stock` is unchanged because it is an API name.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.327-alpha - 2026-11-27

- **The skill now has its first evaluation assets.** `evals/evals.json` defines four realistic
  tasks (import a stock map to a plan, diagnose a chapter that does not change, build a safe
  room and compile, check stale nav) with assertions. `evals/trigger-queries.json` has 20
  should-trigger/near-miss queries split into train and validation, with a 3-run, 0.5 trigger
  threshold. The runner/benchmark loop is the next step, not claimed here.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.326-alpha - 2026-11-27

- **Runtime probe material now lives in testing.** The entity-family page kept the entity
  contract and moved `write_entity_probe`/class/nav probe shapes, marker rules and measured
  limits into `references/testing/entity-probes.md`; the family page links to it. One topic per
  page, and the probe detail no longer sits under a mapping reference.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.325-alpha - 2026-11-27

- **The agent rules now cover skill maintenance itself.** `AGENTS.md` has a "Skill
  documentation is a product surface" section: search before writing, one owner per fact, one
  topic per file/directory, route every new page from `SKILL.md`, respect the Agent Skills
  format, do not duplicate existing material, keep development notes in `.develop-diary/`, and
  run the skill-spec/structure/tool tests before committing. `CONTRIBUTING.md` links to it from
  the documentation rules.
- Tool count: 319. Tests: 260 files, 2,072 passed, 32 skipped.

## 0.0.324-alpha - 2026-11-27

- **Two pages moved to the directory that owns their topic.** The external Blender/Python
  toolchain is now `references/models/photo-texture-toolchain.md` (it is not an MCP tool
  catalogue), and the per-map checklist is now `checklists/map-ready.md` (all checklists in one
  directory). Links and the router were updated; no text was changed.
- Tool count: 319. Tests: 259 files, 2,072 passed, 32 skipped (verified below).

## 0.0.323-alpha - 2026-11-27

- **Every long reference and workflow page now starts with `## Contents`.** 38 files over
  100 lines gained a short table of contents (the section names, so an agent can see the
  scope before reading); no instructions or facts were removed. `SKILL.md` stays a router and
  was not given a second index.
- Tool count: 319. Tests: 259 files, 2,072 passed, 32 skipped (verified below).

## 0.0.322-alpha - 2026-11-27

- **The skill frontmatter now follows the Agent Skills specification.** `name` is
  `l4d2-hsmcp` (lowercase, matches the directory), the description opens in the third person
  and keeps the discovery triggers, and `license: GPL-3.0-only` plus `compatibility` state
  what the skill needs. A new `test/support/skill-spec.test.ts` enforces the name regex, the
  directory match, the description limit, the optional-field limits and the 500-line body.
- **Windows paths in skill text are forward slashes**, so a non-Windows reader and the
  specification's path rule agree.
- Tool count: 319. Tests: 259 files, 2,072 passed, 32 skipped (verified below).

## 0.0.321-alpha - 2026-11-27

- **Scripted view effects have builders.** `write_projectedtexture` writes
  `env_projectedtexture` with FOV, near/far Z, colour+intensity, shadows, target and
  camera-space keys; `write_env_zoom` writes `env_zoom` with FOV, rate and the suit-zoom flag.
  Both are point-entity helpers over `write_point_entity`. The sealed-room compile fixture
  emitted `env_zoom 1` and `env_projectedtexture 1` with no leak.
- Tool count: 319. Tests: 259 files, 2,067 passed, 32 skipped (verified below).

## 0.0.320-alpha - 2026-11-27

- **Spotlights and L4D music have builders.** `write_spotlight` writes `beam_spotlight` and
  `point_spotlight` with the FGD's length, width, colour, HDR scale, rotation speed and
  spawnflags; `point_spotlight` defaults to its FGD "No Dynamic Light" bit. `write_ambient_music`
  writes the L4D music-cue entity (`message` is a GameSound entry, not a soundscript), with
  optional outputs. The sealed-room compile fixture emitted `beam_spotlight 1` and
  `ambient_music 1` with no leak.
- Tool count: 317. Tests: 259 files, 2,063 passed, 32 skipped (verified below).

## 0.0.319-alpha - 2026-11-27

- **`DirectorOptions` is also live-proven.** The same bench and probe, with the table written
  by `write_director_options` as `DirectorOptions` (`CommonLimit=0`, `TankLimit=1`,
  `MaxSpecials=2`, `MinSpecials=1`), matched `SessionOptions` at 15.8 s. The `MutationOptions`
  run matched at 14.2 s. Both paths are now runtime evidence, not only a file check.
- Tool count: 315. Tests: 259 files, 2,058 passed, 32 skipped.

## 0.0.318-alpha - 2026-11-27

- **`write_director_options` is verified at runtime.** A bench map with a mutation VPK and
  `write_options_probe` logged `Mutation hsmcp_opt_mode loaded`, then
  `SessionOptions` `CommonLimit=0`, `TankLimit=0`, `MaxSpecials=1`, `MinSpecials=0`
  at 14.2 s. The table was written by the new tool, not by `write_mutation`.
- **The mutation install path is now explicit.** `config.gameDir` is already
  `.../left4dead2`; the addon goes to `<gameDir>/addons`, not
  `<gameDir>/left4dead2/addons`. The earlier live failure was a nested directory, not the mode
  or the probe.
- Tool count: 315. Tests: 259 files, 2,058 passed, 32 skipped.

## 0.0.317-alpha - 2026-11-27

- **Atmosphere volumes and wind have builders.** `write_atmosphere_volume` creates a
  `fog_volume` box and resolves `FogName`, `PostProcessName` and `ColorCorrectionName` against
  the VMF before writing, so a volume cannot point at a controller that does not exist.
  `write_env_wind` writes the installed `base.fgd` keys: integer idle/gust speeds, gust delays,
  duration, direction change and `windradius`; wind direction is the entity's `angles`.
- **The old atmosphere recipe was wrong.** It wrote `minwind`/`maxwind` as vectors and gusts
  (10/20) below the FGD defaults (100/250). The page now uses the builders and names the real
  key shapes.
- The compile atmosphere fixture now includes a `fog_volume`, a `postprocess_controller` and an
  `env_wind`; vbsp emitted all of them with no leak.
- Tool count: 315. Tests: 259 files, 2,058 passed, 32 skipped (verified below).

## 0.0.316-alpha - 2026-11-27

- **`write_director_options` closes the "validator without a builder" gap.** It writes or
  replaces a `DirectorOptions`/`MutationOptions` table in a `.nut`, preserves the rest of the
  script byte-for-byte, appends the table when it is absent, writes a custom-finale stage type
  as a Squirrel constant (`A_CustomFinale1 = PANIC`, not `"PANIC"`), and rolls the file back
  when `check_director_options` rejects the result. It is a helper over `write_vscript`, not a
  second writer.
- **The checker's key list is no longer a second copy.** `vscript/check.ts` kept its own
  `DirectorOptions` key set beside `vscript/api.ts`; it now uses `OPTION_SPECS`, so a key the
  catalogue knows is not reported by one checker and accepted by the other.
- Tool count: 313. Tests: 259 files, 2,052 passed, 32 skipped (verified below).

## 0.0.315-alpha - 2026-11-27

- **One home per fact in the skill.** Duplicated sections were moved to their owner and
  replaced by links: door models, hinge and swing to `references/mapping/doors.md`; stock model
  and material paths to `references/assets/models.md`; skybox face names to `3d-skybox.md`;
  prop collision to `troubleshooting/props-no-collision.md`; nav command set to
  `references/nav/editing.md`; mode mission blocks to `campaign/mission-file.md`.
  `engine-limits.md` is now ceilings only.
- **Duplicated process removed.** `five-drawings.md` no longer repeats the stage list or
  "pass 1 exactly" (owned by `workflows/design-a-map.md`); mode pages no longer repeat the
  `run_map_test` invocation; `build-and-deploy.md` points at the deployment rules instead of
  copying them; `route-skeleton.md` keeps the practice→field mapping and links the research
  sources to `pipeline-research.md`.
- **Contradictions fixed while deduplicating:** `func_nav_blocker` is a runtime blocker, not a
  generation filter (the two pages disagreed); `NAV ERRORS` is not proof of staleness (the
  stale and unplayable pages disagreed); the safe-room doorway is 64/72 x 112, not "64–128";
  the planning table's 56x112 door and 8x12 step were removed; a non-existent `write_door` was
  corrected to `place_door`; the checkpoint door is resolved by class, not by name.
- **Stale tool names corrected.** The skill pointed at `write_door`, `read_vmf_view`,
  `read_bsp_static_props`, and the entity-coverage table named `write_env_sun`,
  `write_atmosphere` and `check_entity_wiring`, none of which exist. They now name
  `place_door`, `render_vmf_view`, `read_static_props`, `write_light`/`write_postprocess` and
  `validate_io`; the family metadata in `src/maps/typescript/tools/entitycoverage.ts` was
  corrected too, so its own report stops promising missing tools.
- **Nothing was lost in the move.** The split's unique facts were checked back in: roll-not-
  pitch on a ramp, flat landings and the `nav_slope_limit` caveat, `nav_generate`'s own
  analyze/reload and the `nav_generate_incremental` JUMP loss, `nav_gui`, `affectsFlow`, the
  `trigger_finale` world model, Tools++ auto-detect and the raised-limit caveat, and the
  material `details: true` texture check.
- **Two more corrections found while checking for lost text:** BATTLEFIELD halts ordinary
  spawning in coop but marks the Survival arena where waves keep coming, and an empty nav seed
  is caused by a solid/clip volume over the spawn, not by a `func_nav_blocker` (which does not
  change generation).
- The per-map authoring checklist and the final campaign-ready checklist now link to each
  other, so "done with this map" and "done with the campaign" are not two copies of one gate.
- **Stale "launch is paused" notes removed.** Six pages said a screenshot was deferred while
  the game launch was paused; the pause is no longer the state, so they now say the check is
  still live and name the tool, instead of dating the page.
- **Internal references removed from the shipped skill.** Pages no longer point at the private
  diary, a workstream, an issue number or a task list; a reader gets the tool, the page or the
  measurement, not a pointer into a log it cannot open.
- All relative links in the skill resolve, and a new structure test fails when a skill page is
  not routed from `SKILL.md` (one index, no orphan pages).
- Tests: 259 files, 2,046 passed, 32 skipped. Tool count: 312.

## 0.0.314-alpha - 2026-11-27

- **Engine limits have one home.** The full ceiling table is `docs/reference/engine-limits-l4d2.md`
  and the short agent page is `references/mapping/engine-limits.md`; the plan reference and
  `workflows/build-and-deploy.md` now point there instead of repeating rows. Pass 2 gained its own
  check table (`read_vmf_lint` before, `read_map_geometry` after, `read_nav`, pack size), because
  a ceiling the plan fits is still a ceiling the build can cross.
- The full page now carries its provenance (`source-sdk-2013` `bspfile.h`/`const.h`, read
  2026-11-27) and the record-size facts: `dmodel_t` is 48 bytes, and nav areas are not
  `MAX_MAP_AREAS` (256).
- The survey docs list the layers now imported (rooms, buildings, doors, stairs, props with roles,
  water, no-build, terrain, finale) and the remaining data limits: empty nav `places[]`,
  no-collision terrain cells, and the per-map caps.
- **`landmark` is an area kind**, drawn on the circulation sheet; survey props use it.
- Repaired backtick escape damage in earlier changelog entries (0.0.297–0.0.313).
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.313-alpha - 2026-11-27

- **The survey closes its last three gaps.** `finale` is filled from `trigger_finale` entities
  (14 of 55 chapters) with its own type and host building; props are classified by model into
  cover, landmark, item-cluster or prop (606 cover, 41 landmark, 441 item clusters);
  stairs are the route's own flights plus the nav ladders, not every 16 u step — the previous
  graph scan reported 128 per map, which is a step inventory, not stairs.
- **Caps raised:** roofs 48, water 48, props 80 per map.
- **Engine limits recorded.** The Source SDK `bspfile.h` is now the cited oracle in the skill:
  MAX_MAP_MODELS 1024, MAX_MAP_ENTITIES 8192 (runtime 2048), MAX_MAP_BRUSHES 8192,
  MAX_MAP_DISPINFO 2048, and dmodel_t is 48 bytes — the 64-byte assumption was the bug that
  zeroed every nav-blocker volume.
- All 55 official chapters import with zero findings.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.312-alpha - 2026-11-26

- **Facades and landmarks enter the plan.** A building that cannot be walked into has no nav,
  so the survey now reads upward-facing roof polygons above the local ground and records them
  as context buildings (up to 24 per map, clipped to the site). Every chapter now carries 8–40
  buildings (median 29) instead of only its enterable rooms.
- All 55 official chapters import with zero findings.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.311-alpha - 2026-11-26

- **Every flight of stairs, not only the route's.** Stairs used to be derived from the route's
  own 48 u drops, so 39 of 55 chapters reported none; the survey now reads the nav graph and
  records every pair of connected areas on different heights (3,520 across the stock maps, 64
  max per map). Doors were already complete (1,178).
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.310-alpha - 2026-11-26

- **Landscape, water and volumes in the survey.** A new `bsp/models.ts` reads brush-model bounds
  (48-byte records), so `func_nav_blocker` volumes become site.noBuild (447 across the stock
  maps) instead of vanishing with no origin. Water is read from upward-facing water-material
  polygons *and* `func_water_analog` brushes: 29 maps, 613 footprints. The site is the union of
  the world brush box and the nav footprint, so volumes outside the nav are not clipped.
- **The heightfield covers the playable area.** The grid is anchored to the nav footprint, not
  the world box (a skybox makes the world tens of times larger): the median share of empty
  cells fell from about 80% to 38%.
- **Survey rules.** `route-over-water` and `route-in-no-build` are design guards and are skipped
  for imported plans, where the nav's own route is the authority.
- All 55 official chapters import with zero findings.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.309-alpha - 2026-11-26

- **Every official chapter imports.** All 55 chapter maps across the installed campaigns pass
  plan_from_map + check_map_plan with zero findings. The sweep found five holes, fixed at
  the root:
  - only a campaign's first map has a PLAYER_START nav flag, so 35 maps failed; the start is
    now the nav area nearest the map's info_player_start, with the flags as fallback;
  - two maps start in a nav component disconnected from the far checkpoint; the goal is now
    the farthest **reachable** checkpoint, not simply the farthest;
  - door/item entities outside the nav footprint escaped the site (two maps); areas are
    clipped to site.bounds;
  - buildings carrying route nodes kept role context (one map); they are marked `route`;
  - stair nodes were created for 16 u steps, which the height rule rejects; a vertical node
    now needs a real flight (48 u).
- A soundscape test map (c5m1_waterfront_sndscape) has no nav and is not a chapter; the
  sweep skips it.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.308-alpha - 2026-11-26

- **The Sacrifice is the test bed.** All three chapters (c7m1_docks, c7m2_barge,
  c7m3_port) now import with zero findings. The run exposed four holes, fixed at the root:
  district-unused and `area-off-route` are design rules and are skipped for a survey; a
  single-level building had `roof == base` and failed `roof-height` (roof is now at least one
  floor above the base), which also removed the paired `floor-outside-building` warning.
- **No drawings under `test/`.** Rendered SVGs are review output; `test/**/*-out/` is ignored
  and the fixture keeps only its JSON.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.307-alpha - 2026-11-26

- **Branches, materials, water and props in the survey.** plan_from_map anchors a branch
  route for every room the critical path never enters (c8m1: 6), reads the 16 most-used BSP
  materials into palette.materials, records water and nav-blocker volumes, and places props
  within 320 u of the route as prop areas (40). The imported c8m1 plan now carries 103 areas
  over 7 routes.
- New area kind prop, drawn on the circulation sheet.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.306-alpha - 2026-11-26

- **Doors, stairs, Director zones and the palette come from the map.** plan_from_map now
  records door entities as door areas (35 on c8m1), the route's short drops as stair areas,
  the nav's battlefield/finale/no-mob flags as zones, the skybox from worldspawn and 692 static
  props by model (32 models in palette.models). Two new area kinds, door and stair, are
  drawn on the circulation sheet.
- **Survey plans skip floor-graph rules.** `node-in-facade`, `node-z-mismatch`, `node-no-stair`,
  `node-no-door`, `node-not-in-room`, `building-role-unused` and `enterable-no-entrance` require
  a modelled building; a nav survey records positions, not connectivity.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.305-alpha - 2026-11-26

- **The heightfield comes from the map's collision, not from the nav levels.** plan_from_map
  samples a 128 u grid with a downward column trace and keeps the lowest standable surface, so
  kerbs, bumps, ramps and pits survive; the nav surface is the fallback and displacement
  patches fill what the trace cannot reach. c8m1: 44x59 cells, -360..1072, and the vertical
  plan shows the actual cell values the build pass will shape from.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.304-alpha - 2026-11-26

- **Terrain is a plan field.** check_map_plan reports `terrain-flat-relief` when buildings
  stand on more than 128 u of height difference over a flat heightfield: the relief has to be
  decided in pass 1, not invented by the first brush.
- **Displacements join the imported heightfield.** plan_from_map stamps each BSP displacement
  over the nav-derived ground, because the nav flattens designed banks and hills (c8m1: 33
  patches). source.displacements records the count.
- Fixtures now carry real relief instead of an all-zero terrain.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.303-alpha - 2026-11-26

- **Real heightfield for imported plans.** plan_from_map fills `terrain` from the nav mesh:
  256-unit cells, each taking the lowest nav surface over its centre, so the vertical plan
  shows the map's own heights (c8m1: -240..640, 36 distinct levels) instead of the flat
  [0,0,0,0] placeholder. Floors stay with the buildings; the terrain is the ground.
- **Survey height rules.** `building-below-terrain` and excavation-not-below are skipped for
  imported plans: a nav-derived heightfield is coarse, and a building floor can sit above a
  cell whose only nav sample is elsewhere.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.302-alpha - 2026-11-26

- **Pass 1 / pass 2 boundary stated.** workflows/design-a-map.md now opens with the two tool
  sets and the rule that pass 1 never writes a .vmf and pass 2 never edits plan.json;
  `build-and-deploy.md` says a plan error sends the agent back, not into a local edit.
- **Buildings follow doors, not distance.** plan_from_map unions rooms only when a door area
  joins them, so a street that touches every facade no longer welds the whole map into one
  building. Small undoor-ed spaces are kept only when they are large; fixtures updated.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.301-alpha - 2026-11-26

- **Imported plans get rooms, buildings and floor plans.** plan_from_map groups the nav
  areas into rooms (connected components that do not cross a door area), clusters rooms into
  buildings by proximity and height, and emits floors with rooms, base and roof heights, and
  excavated for basements. The drawings now include per-building floor plans and a section,
  not just the route.
- **Survey-specific rules.** For origin: imported, `route-through-building` and
  entrance-z are design prescriptions and are skipped: a nav survey cannot invent entrances,
  and the route legitimately goes through the buildings it describes.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.300-alpha - 2026-11-26

- **plan_from_map: a survey plan from a finished map.** Reads the BSP entity lump and the
  .nav beside it, takes the nav mesh's own path from PLAYER_START to the far CHECKPOINT,
  and records the player start, safe room, checkpoints and item spawns as areas. The plan is
  origin: imported, so the checker keeps structural rules and skips authoring
  prescriptions (pillars, pacing, landmarks, streetscape) that describe a map being designed,
  not one being measured.
- **Drawings show the real map.** `render_map_plan` draws the imported nav mesh under the
  schematic when source.nav is set; the circulation sheet is now the real walkable layout
  with the route and zones over it.
- **No Mercy c8m1 imported fixture** (`test/plan/fixtures/nomercy-c8m1-imported.json) passes
  with zero findings. Known holes are documented in `five-drawings.md`: buildings/rooms/doors/
  stairs still come from brushes, not from the BSP, and props are not imported yet.
- Tests: 259 files, 2,045 passed, 32 skipped. Tool count: 312.

## 0.0.299-alpha - 2026-11-26

- **No Mercy is installed, under DLC2.** left4dead2_dlc2/maps/c8m1_apartment.bsp/.nav is
  the real first chapter; searching left4dead2/maps alone wrongly reports it missing.
- **Real No Mercy route.** 107 nav steps from the apartment (1988, 913, 432) to the safe
  room (2888, 3338, -240), bounds x -246..4200, y -250..6106, z -240..647. The plan is
  	est/plan/fixtures/nomercy-c8m1.json and passes with zero findings, including a basement
  level (0) and an outdoor stoop.
- Tests: 259 files, 2,044 passed, 32 skipped. Tool count: 311.

## 0.0.298-alpha - 2026-11-26

- **Plan checks stop lying about heights.** entrance-z accepts an entrance at the building
  base as well as at the terrain (elevated buildings no longer warn); `node-z-mismatch` exempts
  vertical nodes, whose z is mid-flight by definition; `vertical-no-change` now requires the
  height to stand still too, so an outdoor drop is not flagged.
- **Real-route fixture.** `test/plan/fixtures/dead-center-c1m1.json` is built from the game's
  own c1m1_hotel.nav: the route is 48 nav steps from the hotel room (z 2851) to the safe room
  (z 1184), with the real bounds. It passes with zero findings.
- Tests: 259 files, 2,043 passed, 32 skipped. Tool count: 311.

## 0.0.297-alpha - 2026-11-26

- **Plan schema: four contradictions removed.** A route point may be [x, y] and gets z = 0
  instead of being rejected while every node already carries a height; a building whose
  `floors` count and `floorsPlan` length disagree is now an error (`floor-count-mismatch`);
  basement levels are legal (level/`floor` accept 0 and below, matching excavated);
  `node-not-in-room` prints the node's local position and the rooms on that floor, like the
  stair warning, so the fix is a coordinate, not a search.
- **Real campaign data.** c1m1_hotel.nav is read by the existing nav tooling: the real route
  is 48 nav steps from the hotel room (z 2851) down to the safe room (z 1184), with the map
  bounds x -700..3575, y 4075..8300. No Mercy (c8m1) is not installed in this copy, so the
  installed first chapter is Dead Center c1m1.
- Tests: 259 files, 2,040 passed, 32 skipped. Tool count: 311.

## 0.0.296-alpha - 2026-11-26

- **Plan schema contract.** `references/planning/five-drawings.md` now states one source of
  truth per concept (floorsPlan, rooms, vertical links, doors, beats) and the rules the
  checker enforces, with No Mercy `c1m1` as the worked case that must pass with zero findings.
- **`route-through-building` reports once.** A crossing was emitted for every 32 u sample,
  producing ten identical errors for one mistake; it now reports the first crossing per
  building per route and names the fix (reroute or add an entrance).
- **Beats map by space.** A beat used to require `node.beat` even when a node already visited
  its space. A beat is mapped when any node visits `beat.space`; only a beat whose space no
  node visits is reported.
- **`stair-no-return` names the position.** The warning now prints the local `(x, y)` and the
  target floor, so the fix is "place the landing here" instead of "find the mismatch".
- **Regression fixture.** `test/plan/fixtures/nomercy-c1m1.json` (alley, street, hotel lobby,
  two flights, safe room) passes with zero findings.
- Tests: 259 files, 2,036 passed, 32 skipped. Tool count: 311.

## 0.0.295-alpha - 2026-11-25

- **Model-skin toolchain documented.** The README Requirements table now names the external
  tools the photo-to-texture workflow needs: Blender (verified 4.2.9 LTS), Blender Source Tools
  and Crowbar. They are marked as model-skin-only, so a VMT/VTF task does not ask for them.
- **Optional Python CV stack.** `src/core/python/requirements-models.txt` pins Pillow, numpy,
  OpenCV, MediaPipe and rembg; `setup.ps1 -Models` installs them. The core sidecar stays small.
- **New skill pages:** `references/models/photo-texture.md` (the professional projection/bake
  pipeline and tools), `references/tools/photo-texture-toolchain.md` (what the user needs vs what
  the MCP does not do) and `workflows/model-skin.md` (the agent steps).
- **Finding recorded:** a raw Blender camera-coordinate bake fragments the stock Witch head UV
  shells; the next pass needs the UV Project modifier with selected-to-active baking or a
  per-shell bake. `face-projection` is incompatible with Python 3.12; use MediaPipe directly.
- Tests: 260 files, 2,032 passed, 32 skipped. Tool count: 311.

## 0.0.294-alpha - 2026-11-25

- **Every building/structure is part of the plan.** `buildings[].role` is `route`, `safe-room`,
  `context`, `facade` or `landmark`; the site plan colours by role and the schedule/build sheet
  carry it. `site-too-sparse` fails approval with fewer than three context/facade/landmark
  buildings; `building-role-mismatch` fails a route building labelled context.
- **Areas know their level.** `areas[]` gain `floor` and `buildingId`; the area checks resolve the
  route node on that level, and the area tables/render show the level and building.
- **Doors and stairs map correctly.** A stair node matches the connection to the route's next
  floor, not just the nearest stair; the build-sheet entrance table searches every floor; an
  interior route is allowed inside a building it actually visits; a floor jump compares z, not
  only per-building floor labels.
- **Renderer:** content/building bounds for circulation and floor plans, wrapped legend, numbered
  circulation nodes with a route-index panel, and doors/stairs/route dots in sections.
- **No Mercy C1 test plan (local, ignored):** 19 buildings, 4 districts, 5 routes (critical,
  skylight, storage, office, warehouse), 0 findings; it exercises the richer-site rule.
- Tests: 260 files, 2,032 passed, 32 skipped. Tool count: 311.

## 0.0.293-alpha - 2026-11-25

- **The brief and route gate is cumulative.** The experience, three pillars, three beats,
  acceptance, districts, named spaces, intensity curve, landmarks, gates, branch anchors and
  floor-plane checks are re-run at every stage after `brief`; `stage: "approved"` can no longer
  bypass the skeleton gate. `skeleton` only adds the minimum node count.
- **The approved fixture now carries the full contract** (districts, beats, node semantics and a
  real drop), and a new test proves that an approved plan without districts fails with
  `district-few` and `district-unknown`. A second test passes the same plan through all eight
  stages, so a valid plan is not rejected by a later gate.
- Tests: 260 files, 2,031 passed, 32 skipped. Tool count: 311.

## 0.0.292-alpha - 2026-11-25

- **Floor graph edges.** A floor plan now carries `doors[]` (two sides, kind, lock hint) and
  `stairs[]` with `kind` (stair/ladder/elevator/ramp) and a target `to` floor; rooms have
  optional stable ids. A door names two rooms or `outside`; a stair lives on its from floor and
  names the floor it reaches.
- **The route is checked against the floor graph.** `node-no-door` fails a route `door` node
  that is not near a real door; `node-no-stair` fails a `stair`/`ladder`/`elevator`/`ramp` node
  that does not match a connection of the same kind. `stair-target-missing`, `stair-same-floor`,
  `door-unknown-room`, `door-same-side` and `door-no-room` are errors at `floors` and later.
  `stair-no-return`, `door-not-near-room`, `door-no-entrance` and `door-outside-building` are
  warnings, because a landing can be a room and a wall or corridor can sit between a door and a
  room.
- **The pass-2 handoff is a build sheet, not a drawing.** `render_map_plan` now writes
  `build-sheet.md`: the critical route in build order with each node's space, floor, building and
  door/stair connection; branch anchors; per-floor rooms with their route nodes; doors with two
  sides; stairs with target floors; gameplay areas; beats; finale/budget; palette; acceptance and
  findings. It is generated from `plan.json` and never edited.
- **The trust order is explicit:** JSON source > build sheet > SVG view > PNG preview. The SVGs
  remain the human/visual check; a raster is a preview only, never the data source.
- **Drawings and index.** Floor plans draw doors in gold with `from→to` and stairs with
  `kind →F<level>`; `plan.md` adds a `Floor connections` table. No drawing framework is used:
  the renderer is plain SVG strings; `svgwrite`, `d3-shape` or `roughjs` would add a dependency
  without changing the output. `sharp` or `@resvg/resvg-js` are the sensible converters if a PNG
  preview is ever needed.
- Tests: 260 files, 2,029 passed, 32 skipped. Tool count: 311.

## 0.0.290-alpha - 2026-11-25

- **The route skeleton is now the first quality gate.** The brief carries `experience`, three
  `pillars` and beats with `intensity`. The skeleton adds `districts[]` (motif + landmark),
  named `node.space`, `district`, `enclosure`, `intensity`, `landmark`, `gate` and `beat`, plus
  route `typology` and branch anchors `from`/`to`.
- **Proven practices become checks, not decoration.** Lynch's districts and landmarks, the
  Level Design Book's critical path / circulation / verticality / wayfinding / pacing, the
  Source metrics and the L4D2 Director curve are mapped to fields and checks in
  `references/planning/route-skeleton.md`: at least two districts, three named spaces, two
  turns, one vertical node, a peak and two rests, no three high nodes in a row, a vista, a
  landmark every four nodes, a gate, a drop that goes down, and no unanchored branch.
- **Flow is split explicitly.** The flow decision belongs to the skeleton, including the route
  through a multi-storey interior; the detailed flow sheet stays last because it needs real
  coordinates and rooms.
- **The circulation drawing** now shows district boundaries, intensity-coloured nodes,
  landmark stars, gate squares and a Director rhythm strip. `plan.md` adds the districts and the
  route-rhythm table.
- Tests: 260 files, 2,028 passed, 32 skipped. Tool count: 311.

## 0.0.289-alpha - 2026-11-25

- **Pass 1 is now an 8-stage dependency chain, not five drawings at once:** brief → route
  skeleton → site → vertical → schedule → floors → flow → approved. Each stage has a
  `stage` value and a gate; a later layer never starts before the earlier one passes.
- **Multi-level route model.** `routes[].nodes` carry X/Y/Z, floor, building id and kind
  (`stair`, `ladder`, `elevator`, `ramp`, `drop`, `door`, `room`, …). The renderer draws nodes
  with floor labels; `check_map_plan` fails a route node on an enterable building with no
  floor plan from the `floors` stage and warns when a vertical node does not change floor.
- **Per-floor drawings.** `05-floor-<building>-f<level>.svg` is one plan per level, with its
  stairs and route nodes; sections still show the whole stack.
- **Interest checks:** a critical route with fewer than three spaces, fewer than two turns, or
  no vertical node is a warning; the stage needs at least three beats and three palette motifs
  by `flow`.
- **Research recorded:** `references/planning/pipeline-research.md` covers Dormans' mission/space
  split, graph-based floor plans, the Level Design Book's flow/pacing, space-syntax/isovist
  measures, the WoLD L4D2 guide and VDC checkpoint/nav flow. The adopted model is mission
  graph → space graph → floor-plan graph; ML floor-plan generation and full graph grammars are
  deliberately not adopted.
- **Local/listen servers:** full shutdown, ~60 s off, boot fixed the local-lobby joins on this
  machine; Steam/game restart did not. Recorded in `troubleshooting/local-server-connection.md`.
- **Tool count: 311.** Tests: 260 files, 2,027 passed, 32 skipped.

## 0.0.288-alpha - 2026-11-25

- **The five drawings are now L4D2-first, not architecture-only.** The circulation sheet
  carries a gameplay/nav overlay: `spawn`, `cover`, `holdout`, `crescendo`, `tank`, `witch`,
  `one-way`, `no-mob`, `checkpoint`, `safe-room`, `finale`, `battlefield` and `item-cluster`
  areas, each labelled and coloured. The plan table lists them with notes.
- **Validation gained the gameplay layer:** areas must be inside the site, ids unique, and a
  crescendo/holdout/finale/checkpoint/safe-room/battlefield area farther than 320 units from
  the route is a warning; a plan with no gameplay areas warns that it describes the street,
  not the fight.
- **Docs:** `references/planning/five-drawings.md` explains why five architectural sheets are
  not enough for a Director-driven co-op map, and cites the World of Level Design L4D2 guide,
  the VDC checkpoint/nav-flow flow and the project's own synthesis.
- **Tool count: 311.** Tests: 260 files, 2,026 passed, 32 skipped.

## 0.0.287-alpha - 2026-11-25

- **Pass 1 now produces a plan JSON and five drawings.** `check_map_plan` validates the
  source; `render_map_plan` writes the site plan, vertical/terrain plan, circulation plan,
  building/height schedule, and floor plans/sections for every enterable building, plus
  `plan.md`. The drawings are plain SVG, so no CAD install is needed and the source stays
  diffable.
- **The checks are the contract:** footprints inside the site, route width and
  route-through-building, entrance distance and terrain height, overlaps, duplicate ids,
  floor levels, beats/palette/acceptance. A 3-building fixture renders seven files; a 32-unit
  route, a route through a building and a duplicate id fail.
- **`write_addon_workspace` ships `plan/plan.example.json`** and the workspace README links
  the five drawing tools. The new `references/planning/five-drawings.md` records the
  real-world drawing research and the chosen SVG-over-CAD reasoning.
- **Tool count: 311.** Tests: 260 files, 2,026 passed, 32 skipped.

## 0.0.286-alpha - 2026-11-25

- **One workspace per addon.** `write_addon_workspace(name, kind)` creates
  `workspaces/<addon-name>/` with `plan/` (`DESIGN.md`, `ASSETS.md`), `templates/`
  (`addoninfo.txt`, `mission.txt`), `logs/` (`errors.md`, `gate.json`), `src/`, `addon/`,
  `dist/` and `evidence/`. The directory is named after the addon; a non-empty one is refused
  unless `overwrite: true`. No map and no game file is written.
- **Two-pass paths point at the workspace:** pass 1 writes `plan/DESIGN.md` and stops; pass 2
  builds into `src/` and stages in `addon/`. `workspaces/` is local and ignored.
- **Skill:** `workflows/addon-workspace.md` defines the layout and the log rules; the design,
  build, mission and deployment pages route through it.
- **Tool count: 309.** Tests: 259 files, 2,024 passed, 32 skipped.

## 0.0.285-alpha - 2026-11-25

- **`run_campaign_gate` accepts a per-map `allowMissingSkyFaces`** and passes it to
  `run_compile`. A map with an HDR-only sky (which L4D2 plays) no longer fails the gate's LDR
  compile check; the campaign build already needed this flag.
- **Documented the `navSlopeLimit` handoff:** a build that used one must pass the same value to
  the gate, which regenerates nav; the game default can report a short vertical connection the
  shipping mesh does not have.
- **Live baseline:** the full campaign 003 gate now passes on both maps with
  `navSlopeLimit: 0.5` and `allowMissingSkyFaces` on m1. Evidence: m1 1,273 nav areas / 21
  displacements / 6 fog / 3 postprocess / 3 colour correction / 3 tonemap / 0 duplicate
  targetnames; m2 452 areas / 112 FINALE / finale contract pass; transition and both map
  tests pass (`matched`). Item density is still 5 per map (`sparse`) — the F4 design work.
- **Tool count: 308.** Tests: 258 files, 2,021 passed, 32 skipped.

## 0.0.284-alpha - 2026-11-25

- **A new map or campaign is now two passes.** Pass 1 writes
  `campaigns/<NNN-slug>/DESIGN.md` with the complete route, rooms, floors, beats, events,
  finale, palette, variability and budget, using read-only tools, and stops for approval. Pass
  2 builds that design; it may choose exact assets within the palette but may not silently
  change the route or a beat. A deviation is a `## 15. Amendments` row.
- **New `workflows/design-a-map.md`** with the full design template, and
  `checklists/design-ready.md` as the pass-1 gate. `workflows/new-campaign.md` is now the
  pass-2 build page; `workflows/from-a-wish.md` routes the two passes and says where to stop.
- **MCP prompts** `l4d2_design_map` and `l4d2_build_from_design`; `l4d2_task` routes a new
  map or campaign to pass 1 when no approved design exists.
- **`SKILL.md`** has the two-pass rule in the opening contract, the routing table, the pipeline
  and the invariants. `campaigns/README.md` shows the `DESIGN.md` layout.
- **Tool count: 308.** Tests: 258 files, 2,021 passed, 32 skipped.

## 0.0.283-alpha - 2026-11-24

- **Corrected stale skill/reference claims that would produce a wrong first build.** The
  finale page now says stock types are 1/2/4 (not "every finale is type 2"), type 2 loads
  `<map>_finale.nut` (a `ScriptFile` key is optional), and type 0 is the scriptless test path,
  not a shipping template. `docs/campaign/overview.md` had the same contradiction.
- **Safe-room doors are resolved by class near the landmark, not by a fixed name** (20 of 57
  stock chapters leave it unnamed). The reference, the workflow and the
  `check_campaign_wiring`/`write_safe_room` descriptions now say so.
- **`prop_static` needs an explicit `solid 6`**; an omitted key compiles to 0 even with a
  `.phy`. The authoring synthesis no longer calls 6 the compiled default.
- **I/O delimiter:** stock L4D2 maps use ESC (`0x1b`), the engine also reads the legacy comma
  form this project writes, and the lint does not flag ESC. Removed the "L4D2 needs commas"
  and `io-esc-delimiter` claims.
- **Later chapters may have no `info_player_start`** (21 of 60 stock BSPs); the first map has
  one. The campaign-wiring text and tool descriptions match the tool's own info finding.
- **Checklists gained the contract checks:** `check_finale_contract`,
  `check_gamemode_contract`, `check_ai_contract` and `read_item_density`. `SKILL.md` links the
  authoring synthesis and `checklists/campaign-ready.md`.
- **Tool count: 308.** Tests: 258 files, 2,021 passed, 32 skipped.

## 0.0.282-alpha - 2026-11-24

- **`read_entity_coverage` resolves explicit `maps` like every other tool** (repo-relative or
  absolute), instead of joining a relative path onto the game directory.

## 0.0.281-alpha - 2026-11-24

- **`read_entity_coverage` builds the official class inventory and audits it.** It reads every
  `left4dead2*/maps/*.bsp` (or explicit maps), groups each classname by an ordered family rule
  and reports status (`covered`, `partial`, `documented`, `none`), the tools and page for the
  family, and every class no rule matched. Read-only, no launch.
- **Measured:** 60 stock BSPs, 219 distinct classes, **0 unclassified**, 17 families (11
  covered, 4 partial, 2 documented). The task's 223 figure is not rounded: a new class lands
  in `unclassified`.
- **Skill:** `references/mechanics/entity-coverage.md` is the family matrix with class and
  occurrence counts, linked from the coverage page.
- **Tool count: 308.** Tests: 258 files, 2,021 passed, 32 skipped.

## 0.0.280-alpha - 2026-11-24

- **`check_ai_contract` checks the AI/nav content offline.** `info_survivor_rescue` points
  against nav RESCUE_CLOSET (`0x00010000`) areas, `info_remarkable` count and
  `contextsubject`, `func_nav_blocker`/`func_nav_avoidance_obstacle`, and hiding spots by
  `IN_COVER`/`EXPOSED`/sniper flags. Reads a VMF or BSP and finds a sibling `.nav`.
- **Measured:** `c1m1_hotel` 6 rescue points / 4 RESCUE_CLOSET areas / 760 hiding spots
  (310 IN_COVER), `c2m5_concert` 3 and 5, `c5m5_bridge` neither and passes as a finale map;
  a rescue point against a zero-closet nav fails. Zero GOOD_SNIPER spots is normal in L4D2.
- **Skill:** `references/mechanics/ai-and-nav-content.md` explains the two halves of a rescue
  closet and when a blocker removes nav rather than telling bots to avoid it.
- **Tool count: 307.** Tests: 257 files, 2,017 passed, 32 skipped.

## 0.0.279-alpha - 2026-11-24

- **`check_gamemode_contract` reads the mode layer offline.** It lists which `info_gamemode`
  outputs (`OnCoop`/`OnVersus`/`OnSurvival`/`OnScavenge`, `*PostIO`) are wired, resolves each
  target against the map, and reports scavenge spawners with no `OnScavenge`, unknown
  `info_map_parameters` density keys and non-numeric values. No game launch.
- **Measured:** `c2m1_highway` has two `info_gamemode` (coop/versus/survival, scavenge on the
  second) and passes with every target resolved; `c5m5_bridge` wires coop/versus/survival;
  `c1m1_hotel` has none and passes as a coop chapter. A synthetic VMF with a dangling
  `OnVersus` target, `BogusDensity` and `AmmoDensity "lots"` fails.
- **One map-entity reader.** `readMapEntities` now owns the `.vmf`/`.bsp` choice, reused by
  the finale contract, the transition check and the gamemode contract instead of three
  copies.
- **Tool count: 306.** Tests: 256 files, 2,014 passed, 32 skipped.

## 0.0.278-alpha - 2026-11-24

- **`run_campaign_gate` gains an offline `audit` stage.** Item spawners against the measured
  ~150 chapter budget (dense is a hard stop, sparse a warning), displacement count, the four
  atmosphere controller counts, and targetnames shared by more than one entity (an output to
  a shared name fires at every copy; a warning).
- **The `finale` stage now also checks the nav contract.** Type/script shape from the script
  check, then FINALE/RESCUE_VEHICLE/ESCAPE_ROUTE areas and Scavenge gas cans from
  `check_finale_contract`; a failing contract stops the map.
- **Measured:** `c2m1_highway` audits 187 spawners / 60 random / `in-range`; campaign 003 m1
  has 21 displacements and 6 fog / 3 postprocess / 3 colour-correction / 3 tonemap, m2's
  contract reports 112 FINALE areas. Live gate run deferred while the launch pause holds.
- **Tool count: 305.** Tests: 256 files, 2,011 passed, 32 skipped.

## 0.0.277-alpha - 2026-11-24

- **`check_director_options` validates the Director/Mutation options table offline.** Known
  keys, number/boolean types, non-negative limits, `MinSpecials <= MaxSpecials`, and the
  `read_vscript` diagnostics. Unknown keys stay information, because the catalogue is not the
  engine's complete API; a pass is a table check, not a Director run.
- **Verified:** a valid table passes; `TankLimit = -1` and `MinSpecials 3 > MaxSpecials 2`
  fail; the stock no-mob script (runtime assignments, no table) passes.
- **Tool count: 305.** Tests: 256 files, 2,010 passed, 32 skipped.

## 0.0.276-alpha - 2026-11-24

- **`read_script_catalog` inventories the `.nut`/`.nuc` trees** from the SDK and game:
  category, source/compiled presence, bytes, `IncludeScript` edges and a compiled-only note.
  It is a file inventory, not a compiler or loader proof.
- **Measured:** the SDK `usetargets` family is present; `emergency_ammo.nut` reports its
  `usetargets/base_buildable_target` include; the catalogue finds 12+ use-target scripts.
- **Tool count: 304.** Tests: 254 files, 2,008 passed, 32 skipped.

## 0.0.275-alpha - 2026-11-24

- **`check_finale_contract` checks types 0/1/2/4 offline.** Exactly one `trigger_finale`,
  a valid `type`, gas-can spawns for Scavenge, and FINALE/RESCUE_VEHICLE/ESCAPE_ROUTE nav
  areas when a `.nav` is given. A type-2 map without `ScriptFile` is the official shape
  (`<map>_finale.nut` loads from the map script scope), so it warns rather than fails.
- **Measured:** `c5m5_bridge` type 1 passes with 6,066 FINALE / 10 RESCUE_VEHICLE areas;
  `c2m5_concert` and `c3m4_plantation` type 2 pass with the script warning; a type-4 fixture
  with no gas cans fails. Campaign 003 m2 (type 2) passes with an ESCAPE_ROUTE warning.
- **Tool count: 303.** Tests: 253 files, 2,006 passed, 32 skipped.

## 0.0.274-alpha - 2026-11-24

- **`write_random_case` writes the official variability beat.** One `logic_case` with
  `Case01..` values and `OnCase01..` outputs, plus a `logic_auto` `OnMapSpawn -> PickRandom`
  by default; each case can fire `Color`, `SetSkin`, `SetBodyGroup` or a spawner.
- **`write_template_spawner` writes the `point_template` + `env_entity_maker` pair** for
  `ForceSpawn` sets (random props, gascan drops, rescue sequences). The named template
  entities must already exist; the tool says so.
- **Verified with the real compiler:** a two-case `Color` selector, a `point_template` and an
  `env_entity_maker` compile in a sealed room with no leak. The chosen colour/prop is a live
  play-test, deferred.
- **Tool count: 302.** Tests: 252 files, 2,003 passed, 32 skipped.

## 0.0.273-alpha - 2026-11-24

- **`read_item_density` measures the item layer without launching the game.** It counts every
  `weapon_*_spawn` in a VMF or BSP, separates random (`weapon_item_spawn`), specific, health,
  throwable, ammo, melee and scavenge, compares against a ~150-spawner full-chapter budget,
  normalizes per 1,000 nav areas when a `.nav` is given, and can diff an official peer.
- **Measured official totals:** `c2m1_highway` 187 (60 random), `c2m2_fairgrounds` 191 (101),
  `c2m3_coaster` 152 (66), `c1m1_hotel` 81 (51), `c5m1_waterfront` 96 (28). The task list's
  "321 each" is not what the entity lump counts; the skill now records the real table.
- **Tool count: 300.** Tests: 251 files, 2,000 passed, 32 skipped.

## 0.0.272-alpha - 2026-11-24

- **3D skybox, spotlights and map audio were verified offline.** A 128-unit tower copied at
  1/16 produced a sealed skybox room and one `sky_camera` with no leak. A `light_spot`, an
  `infodecal` and an `env_beam` compile in a sealed room. Two `env_soundscape`, one
  `env_soundscape_proxy`, one `ambient_music` and one `sound_mix_layer` compile with no leak.
- **The skill now has the recipes:** `world-dressing.md` covers `light_spot`/beam/point
  spotlights through `edit_vmf`, `assets/sound.md` covers the two-room scape, proxy, music and
  mix-layer pattern, and `3d-skybox.md` records the measured room/camera.
- **Deferred by request:** all screenshots and audible/in-game checks; the offline compile
  proofs stand.
- **Tool count: 299.** Tests: 250 files, 1,998 passed, 32 skipped.

## 0.0.271-alpha - 2026-11-24

- **The map atmosphere is documented as an environment set, not one fog controller.**
  New `references/mapping/atmosphere.md`: 1–9 fog controllers (most 2–3), interior/exterior
  and fire states switched by triggers, 2–5 postprocess, colour correction, global/infected/
  ghost tonemaps, sun/light/shadow/wind. `weather.md` no longer claims "one per map";
  `write_weather` is the one-zone shortcut, not the ceiling.
- **Verified with the real compiler:** a fixture with 3 `env_fog_controller`, 3
  `env_tonemap_controller`, 1 `color_correction`, 1 `env_sun`, 1 `shadow_control`, 1
  `env_wind` and 1 `light_environment` compiled with exactly those entities. A sun point
  above the sealed hull leaks, which is why the fixture keeps it inside.
- **Tool count: 299.** Tests: 247 files, 1,995 passed, 32 skipped.

## 0.0.270-alpha - 2026-11-24

- **`place_entity_group` places a stock entity group with its script.** It finds the
  `entitygroups` prefab, centres it on the requested world origin (the groups are authored
  thousands of units away), prefixes its targetnames, copies its `vscripts` plus the
  `IncludeScript` chain into `scriptsDir`, and reports each
  `point_script_use_target`/`point_prop_use_target` with its targetname and script.
- **The prefab catalogue now reports `scripts` and `useTargets`,** so a group's behaviour
  half is visible before placement.
- **Verified with the real compiler:** `ammo_cabinet` + `gascan_helicopter_button` in a
  sealed room copied `usetargets/emergency_ammo.nut` with `base_buildable_target` and
  `usetargets/gascan_drop_usetarget.nut`; vbsp compiled two `point_script_use_target`
  entities with no leak. Player activation is a live play-test, deferred.
- **`rescue_helicopter` is a finale sequence, not a compact use target:** 54 entities, seven
  `path_track`s spanning ~6,500 units and one world brush; placing it in a small sealed room
  leaks through its first `logic_relay`. Use `gascan_helicopter_button` for the button
  contract; place the finale helicopter in its arena.
- **Tool count: 299.** Tests: 246 files, 1,994 passed, 32 skipped.

## 0.0.269-alpha - 2026-11-24

- **`write_safe_room_prefab` makes a stock house a safe room.** It pastes the prefab with a
  targetname prefix and then calls the same safe-room builder: one checkpoint door on its
  hinge, one player start, four survivor positions, the Director, and the existing
  `checkpoint_exit`/`checkpoint_entrance` names. Coordinates are world-space, so a rotated
  house and its opening are independent; it refuses a map that already has a player start.
- **Santa Monica m1 is now driven by the official environment prefab.**
  `c1m1_environment_ents.vmf` adds sun, light_environment, shadow, six fog controllers,
  three postprocess passes, three colour corrections and the global/infected/ghost tonemaps;
  the hand-built singleton atmosphere is removed. The compiled BSP has 6 fog / 3 postprocess
  / 3 colour-correction / 3 tonemap entities.
- **Lint tolerates the official atmosphere keys the FGD omits:** `heightFogDensity`,
  `heightFogMaxDensity`, `heightFogStart`, `maxdxlevel`, `mindxlevel` and
  `fadetoblackstrength`, only on `env_fog_controller`/`postprocess_controller`.
- **Tests:** a house + checkpoint + departure changelevel compiles with one checkpoint door,
  four survivor positions, one changelevel and one landmark; the door targetname reads back
  as `checkpoint_exit`.
- **Tool count: 298.** Tests: 245 files, 1,991 passed, 32 skipped.

## 0.0.268-alpha - 2026-11-24

- **`read_official_prefab` reads the stock prefab library.** It lists and searches
  `sdk_content/mapsrc/instance`, `sdk_content/scripting/maps/instance` and the DeadLine2
  source by family (`mapsrc`, `entitygroups`, `usetargets`), with bytes, world solids, entity
  count, class histogram, nested-instance count, and — with `details` — targetnames and
  outputs. 63 mapsrc entries plus the entity-group library.
- **`insert_prefab` places a prefab without name collisions.** New `namePrefix`/`remap`
  rewrite the prefab's own targetnames and output targets; `validate` reports duplicate
  targetnames and outputs whose target is not in the finished map. `!self`/`!activator`/
  `!caller`/`!player` are exempt.
- **Verified with the real compiler:** `prop_swamphouse02` (52 solids, 36 entities) pasted
  into a sealed room with `namePrefix: "house_"` produced 52/36, 17 prefixed names, zero
  duplicates, zero unresolved outputs, and compiled through vbsp with no leak.
- **Tool count: 297.** Tests: 244 files, 1,988 passed, 32 skipped.

## 0.0.267-alpha - 2026-11-24

- **No-mob scripts must remove a common that predates the first tick.** `CommonLimit = 0`
  stops new spawns but leaves one already placed; the skill now includes the `Entities.
  FindByClassname(..., "infected").Kill()` loop. Santa Monica 003's timer does this, and its
  start view has no infected. The campaign gate still passes.
- **Tool count: 296.** Tests: 243 files, 1,984 passed, 32 skipped.

## 0.0.266-alpha - 2026-11-24

- **Corrected: the 1:12 terrain patch was never a height-band limit.** A 2048x2048 patch
  rising 170 units generated 0 areas only because a direct nav launch marked the world
  origin before a player existed. With `run_nav_generate(via: "steam")` the same patch
  (flat spawn ring, noise 16) generated **1,158** nav areas, `fresh`. The 1:24/96/128 table
  was an artefact of the same origin mark. The skill, the troubleshooting page and the
  coverage row now say so; Santa Monica's 48-unit beach is unchanged.
- **Tool count: 296.** Tests: 243 files, 1,984 passed, 32 skipped.

## 0.0.265-alpha - 2026-11-24

- **The breakable brush reacts in the running engine.** A scratch map's `func_breakable`
  wall was fired with `ent_fire break_wall Break` at 8 s; its `OnBreak` output echoed
  `HSMCP_BREAK_BROKEN` at 21.8 s, and `run_map_test` matched it. The class, `health`,
  `material` and output path are now evidence, not only a compile.
- **Tool count: 296.** Tests: 243 files, 1,984 passed, 32 skipped.

## 0.0.264-alpha - 2026-11-24

- **`run_nav_generate` can mark a real player, not the world origin.** A direct launch runs
  `listenserver.cfg` before the local player exists, so `nav_mark_walkable` marked the origin;
  that is invisible on a map whose origin is open floor, and fatal on a ladder, prop or slope
  there. New `via: "steam"` launches app 550 and retries `setpos` to `info_player_start` +
  `nav_mark_walkable` + `nav_generate` through the client console after the host spawns.
  `direct` stays the default and is unchanged.
- **A ladder nav path is proven.** The two-level test map generated 17 nav areas;
  `read_nav_ladders` reports one ladder (top 1 / bottom 2), and `nav_path` from the floor to
  the platform returns one `ladder-up` step (length 338, direct 338). This closes the open
  B4 item from 0.0.262. A live bot walk is still a play-test, not an automated capture.
- **`navGenerateConfig` tests** cover the setup-only config the Steam path uses.
- **Tool count: 296.** Tests: 243 files, 1,984 passed, 32 skipped.

## 0.0.263-alpha - 2026-11-24

- **`write_breakable` writes the brush breakables.** `func_breakable` (wall/door),
  `func_breakable_surf` (glass/tile window) and `func_physbox` (simulated brush), with the
  FGD's `material`, `health`, `BreakableType`, `propdata`, surface type and fragility. The
  surface variant warns that all but the visible face must be nodraw and the visible face
  four-sided. A `prop_wall_breakable`/`prop_car_glass`/`prop_car_alarm`/`prop_fuel_barrel`
  is a prop class and goes through `write_point_entity`, not `prop_static`.
- **Official physics/breakable patterns documented:** the class table (wall, surface,
  physbox, wall prop, car glass, car alarm, fuel barrel), the `prop_physics` `Color`
  input/`rendercolor` key for random car colours, and why `skin` is not a colour.
- **Verified with the real compiler:** a `func_breakable` wall and a `prop_physics` car
  compile in a sealed room. The live break reaction is not automated; the class and keys
  are what vbsp reads.
- **Tool count: 296.** Tests: 243 files, 1,983 passed, 32 skipped.

## 0.0.262-alpha - 2026-11-24

- **Tools++ L4D2 compiles emit AI ladders.** `run_compile` passes `-simpleladders` on the
  Tools++ chain; `func_simpleladder` is compiler output, absent from the FGD, and stock vbsp
  rejects the flag. A new compile test proves a `func_ladder` brush becomes
  `func_simpleladder` in the BSP.
- **`write_ladder` points are outside the climbing face.** The `func_useableladder` points
  were on the brush centre line, which the engine logs as `funcladder with blocked bottom
  point`; they are now offset 33 units along `facing` (player hull 32) and carry `angles` so
  the generated ladder normal is horizontal. Existing point expectations updated.
- **Clip families documented.** `func_playerinfected_clip` (players/infected),
  `func_clip_vphysics` (physics only), `func_block_charge`, world `TOOLS/TOOLSCLIP`,
  `func_nav_blocker` and `func_brush` solidity, with when each is the right one.
- **Measured ladder limit:** a ladder whose brush overlaps a solid upper platform makes nav
  report `Invalid ground position`/`No valid walkable seed positions`, because the compiler's
  ladder points are brush centres and `nav_mark_walkable` from a listen-server cfg marks the
  world origin before the player spawns. The compiler output is verified; the bot-path test
  remains open and is in the task list.
- **Tool count: 295.** Tests: 243 files, 1,978 passed, 32 skipped.

## 0.0.261-alpha - 2026-11-24

- **The brush-class decision table is documented.** New
  `references/mapping/detail-and-vis.md`: world vs `func_detail` vs `func_brush` vs
  `func_lod`, and `func_areaportal` / `func_areaportalwindow` / `func_occluder` /
  `func_detail_blocker`, with what each costs and the seal trap. `func_brush` defaults to
  `Solidity 1` (never solid); `func_lod`'s `Solid 0` is solid, `1` is not.
- **The "detail is not structural" rule is in the mistakes table.** Move visual-only
  brushes into `func_detail`, then compile and `read_leak`; a detail wall does not seal.
- **Santa Monica chapter 1 uses facade detail.** The beach-house parapets are one
  `func_detail` entity instead of world brushes; lint is clean, both chapters compile,
  nav, pass `nav_trouble_report`, map tests and the checkpoint transition.
- **Tool count: 295.** Tests: 243 files, 1,978 passed, 32 skipped.

## 0.0.260-alpha - 2026-11-24

- **`write_vmf_terrain` shapes a patch, not a row of sawteeth.** New `slope` and
  `profile` options; `profile` is a control-point heightfield for a dune that rises and
  falls again. Both measure the undisplaced world position, so neighbouring cells meet at
  the same height.
- **`sculpt_displacement` gains `plane` and `profile`.** `plane` is one ramp across every
  selected grid (`slope` remains per grid); `profile` follows control points. `noise` is
  documented as per-vertex, so its amplitude must stay under about a quarter of the vertex
  spacing.
- **Nav sampling of terrain needs a real mark.** The first 2048x2048 1:12 test (170 units of
  rise) produced 0 nav areas. **Corrected in 0.0.266:** that was the direct launch's
  `nav_mark_walkable` landing on the world origin before a player existed, not a height
  band. With `run_nav_generate(via: "steam")` the same patch generates 1,158 areas. Keep
  the spawn on a flat brush ring; use the Steam path when the origin is not open floor. New
  `troubleshooting/terrain-nav-empty.md`.
- **Santa Monica's beach is a displacement surface.** Waterline, dune crest and house line
  at 0/48/0 units, seeded noise 8, painted by height; the horizon pier and the beach are
  kept out of nav with `func_nav_blocker`. The full gate passes: both chapters navved,
  `nav_trouble_report` pass, transitions pass, no `NAV ERRORS`.
- **Tool count: 295.** Tests: 243 files, 1,978 passed, 32 skipped.

## 0.0.259-alpha - 2026-11-24

- **L4D2 BSP displacement lumps are corrected.** `DISPINFO` is lump **26** (176-byte
  `ddispinfo_t`), `DISP_VERTS` is **33** (20-byte records) and lump 22 is `PORTALS`; the
  old table named 22 DISPINFO and 26 DISP_VERTS, so it read PORTALS as terrain and saw
  "0 displacements" on maps full of it. `read_bsp_info`, `read_map_geometry` and the
  geometry limits now use the Source 2013 names.
- **`read_bsp_displacements`** reports count, power histogram, `DISP_VERTS` records,
  expected vertices, surface bbox and the first records (start, power, size, vertex range,
  face). Verified on stock maps: `c3m2_swamp` 247 / 11,127, power 2:166, 3:79, 4:2;
  `c1m1_hotel` 43 / 2,027; flat fixture 0.
- **Tool count: 295.** Tests: 242 files, 1,972 passed, 32 skipped.

## 0.0.258-alpha - 2026-11-23

- **Prop collision was a missing `solid` key, not a missing `.phy`.** The FGD says
  `prop_static` `solid` defaults to 6, but vbsp does not apply it: an omitted key compiles to
  `solidity 0`. Santa Monica's 382 `prop_static` instances all had `.phy` models and none of
  them collided. `write_prop` now writes the key (`6` for VPhysics, `2` for a bounding box,
  `0` only for decoration), `read_static_props` reports the compiled per-instance `solidity`
  and `nonSolidInstances`, and the campaign gate fails a non-decorative solidity-0 instance.
  The lint no longer reports `prop-static-not-solid` for `spawnflags 2` decoration.
- **Collision and nav are a pair.** A solid static car/bench on a narrow strip creates
  isolated nav areas; the official pattern is `prop_physics` for movable clutter (runtime
  collision, ignored for the nav island problem) and `prop_static solid 2` for wall-flush
  architecture. Santa Monica 003 was rebuilt: m1 336 wall boxes (`solid 2`), 27 open props
  (`solid 6`), 2 decorative (`solid 0`); m2 15/3; clutter is `prop_physics`; the finale
  approach strip was cleared of solid props that isolated 15 nav areas. Gate: `props`,
  `transition`, `nav_trouble_report` and both map tests pass.
- Skill: `troubleshooting/props-no-collision.md` (prevention, check, nav rebuild), the
  `solid` rule in `engine-limits.md`/`campaign-ready.md`, and the measured numbers in
  `coverage.md`.
- **Tool count: 294.** Tests: 242 files, 1,966 passed, 30 skipped.

## 0.0.257-alpha - 2026-11-23

- **A model is placed by a measured facing, not by a guessed yaw.** `write_prop` takes
  `facing`, `modelForward` (`x+`/`x-`/`y+`/`y-`) and `yawOffset`, and writes the entity yaw
  from them; `modelYaw` is unit-tested. `preview_model` gained `view: front|back|left|right`
  for the cases where one look is ambiguous, and `references/mapping/model-facing.md` records
  the measurements: sedan `x+`, `bench001` `y+`, food cart `x-`, rescue helicopter `x-`,
  arcade `x+`. Doors are not props: `write_door` owns the hinge and the leaf on local Y.
- **Campaign 003 corrected after the audit.** West benches `90→270`; safe-room bench
  `90→270`; shop benches `270/90`; food carts `0/180→180/0` (serving side toward the path);
  the rescue helicopter `270→90` (nose toward the approach); shop sign, arcade and double
  door `90/270→0/180` (the bay window keeps `90/270`, its width is local X). Rebuilt, navved,
  packed and gated: `transition` pass, both `nav_trouble_report` pass, both map tests matched,
  no `NAV ERRORS`.
- **`check_game_state` restores a missing `cfg/listenserver.cfg`.** A killed run whose install
  had no file to copy left the next `run_map_test` failing on `copyFileSync(missing →
  backup)`. A missing file is now reported (`listenserver-missing`) and `restore: true` writes
  the stock blank file; `run_map_test` also creates it if a sweep could not.
- **Tool count: 294.** Tests: 242 files, 1,963 passed, 30 skipped.

## 0.0.256-alpha - 2026-11-23

- **A map that never loads is now diagnosed as a tool bug, not a map bug.** Measured on this
  machine: `preview_model` launched the compile BSP instead of the nav-generated one (no
  string-table dictionary), generated a 31/37-character map name, and could kill the
  dictionary bake while the engine was still writing it. Any of the three leaves the client
  at the main menu with `Netchannel: failed reading message net_SignonState` and no
  `Loading:` line. The preview now uses `run_nav_generate`'s `maps[0].bsp` + nav, caps the map
  name at **30 characters** (31 failed, 30 loaded), waits for the BSP size to be stable for
  two seconds after the dictionary marker, and passes `replaceRunningGame: true`.
- **Interrupted runs are the other cause.** A killed run can leave `cfg/listenserver.cfg` with
  content and test maps in `maps/`; the next listen-server start executes that config. Run
  `check_game_state {restore: true}` and require `clean: true` before blaming the map. The
  campaign VPK was verified separately: its BSPs are byte-identical to the nav output and
  `check_campaign` passes; `sm01_beach` loaded in 16.87 s from the exact shipped pair.
- **Skill:** `troubleshooting/endless-loading.md` now lists the four causes (live exit,
  renamed stock BSP, >30-character name, compile BSP / incomplete dictionary) with the log
  lines, and `references/compiling/toolchain.md` and `references/mapping/engine-limits.md`
  state the two rules: ship the nav-generated BSP, and keep map names ≤30.
- **Tool count: 294.** Tests: 242 files, 1,961 passed, 30 skipped.

## 0.0.255-alpha - 2026-11-23

- **A chapter transition is checked by class, not by a door name.** The engine resolves
  `prop_door_rotating_checkpoint` near the safe room's `info_landmark`; 20 of the 57 stock
  chapters leave it unnamed, and names such as `door_checkpointentrance`/`saferoom_door` are
  common. `check_transition(first, next)` reads both maps and fails a safe room whose nearest
  checkpoint door is more than 1024 units from the landmark, a missing landmark, a missing
  arrival volume, or a BSP door origin inside world solid. A name is reported as **info**.
- **`run_campaign_gate` has a `transition` stage** for every mission pair, after the maps are
  built and before the finale. `transitions` reports each pair and its findings; a failing
  pair fails the gate.
- **`check_campaign_wiring` no longer rejects stock chapters.** A later chapter without
  `info_player_start` is spawned by its arrival volume (info, not an error); a stock arrival
  volume with `spawnflags 0` (`c1m3_mall`) is advice, because Disable Touch is the common
  pattern, not the contract; the lint's `l4d2-checkpoint-door-name` is now info.
- Measured: the largest landmark→checkpoint-door distance in the stock maps is 537 units
  (`c2m2_fairgrounds`); all 37 checkpoint doors on the loose stock maps have origins in open
  space. `c1m1_hotel`→`c1m2_streets` passes, and the Santa Monica pair passes.
- **Tool count: 294.** Tests: 241 files, 1,960 passed, 30 skipped.

## 0.0.254-alpha - 2026-11-23

- **A prop's class and collision are checked, not assumed.** `read_model_info` now reports the
  MDL `$staticprop` flag; `write_prop` warns when a `prop_static` would be deleted by vbsp and
  when a model has no `.phy`, and `collision: auto|clip|dynamic|physics|none` can add a
  `TOOLS/TOOLSCLIP` hull from the model bounds or write `prop_dynamic`/`prop_physics` instead.
  A model without `$staticprop` used as `prop_static` is now an **error** in `read_vmf_lint`
  (`prop-static-not-static-prop`), before the compile that used to exit 0 and drop it.
- **The gate's props list matches its count.** `missingPhysicsCount` counted decorative
  foliage while `missingPhysics` held only solid models, so a gate could print a number beside
  an empty list. The count is now the listed models, and decoration is reported separately as
  `decorativePhysicsCount`; a map whose only physics-less props are scenery passes.
- Measured on stock content: `models/props_fairgrounds/arcadegame01.mdl` has no
  `$staticprop`; `models/props/cs_office/trash_can.mdl` and
  `models/props_street/electrical_box02.mdl` do; `c1m1_hotel` has 60 no-`.phy` models, all
  scenery (skybox, rooftops, dead bodies).
- **Tool count: 293.** Tests: 240 files, 1,956 passed, 30 skipped.

## 0.0.253-alpha - 2026-11-23

- **The nav dump no longer claims flow.** `0x20000000` is `MOSTLY_FLAT`, not the escape route:
  the official maps have 0 `ESCAPE_ROUTE` spawn attributes and 1,384/1,582 `MOSTLY_FLAT` on
  `c1m1_hotel`. `read_nav_dump` now reports `goal-present`, `no-goal` or `empty`, a
  `mostlyFlat` count and `flowProven: false`; the live `nav_trouble_report`/`nav_analyze` is
  the flow oracle. The old `playable`/`no-flow` verdict was a false proof and made a goal look
  like a flow. Tests cover the constant, the goal and the "no flow field" case.
- **Tool count: 293.** Tests: 238 files, 1,948 passed, 30 skipped.

## 0.0.252-alpha - 2026-11-23

- **A compile that deletes a prop is no longer `ok`.** vbsp refuses a `prop_static` from a
  model that must be dynamic (`Error! ... Deleted.`) and exits 0; `run_compile` reported
  `ok: true` and five Santa Monica props were silently absent. The compile-log parser now
  treats `Deleted.` as `vbsp-deleted-prop` and any other `Error!` as `vbsp-error`, so the
  stage and the compile fail. Tests cover both lines.
- **Tool count: 293.** Tests: 238 files, 1,948 passed, 30 skipped (the two new compile-log
  tests).

## 0.0.251-alpha - 2026-11-23

- **`read_vmf_lint` accepts an add-on soundscape name.** `env_soundscape.soundscape` is a
  CHOICES key in the FGD, but its five values are conveniences; the engine resolves any name
  defined in `scripts/soundscapes_*.txt`. The lint treated it as a closed enum and flagged
  every custom scape (measured: `SantaMonica.Rain`), which made a correct map fail the lint
  gate. The key is now open-ended for `env_soundscape*`, with a regression test.
- **Skill: how to keep a surface out of generated nav.** `func_nav_blocker` is a runtime
  blocker; a 3,000-unit outdoor map kept a byte-identical mesh after blockers were added over
  the sea and roofs. Use a steep wedge (`steep: true`) or a solid clip slab with less than the
  72-unit player headroom. The PLAYER_START nav region, not `info_player_start`, is where the
  engine spawns survivors; a moved start must move or remove both.
- **Tested on a two-chapter Santa Monica campaign:** both maps lint 0, compile 0/0/0, nav
  `playable` and fresh, live `nav_trouble_report` pass, `run_campaign_gate`
  campaign/props/finale/trouble/test ok. The findings that were not fixed here are listed in
  `.develop-diary/04-log/2026-11-23-santa-monica-playtest.md` (not committed).
- **Tool count: 293.** Tests: 238 files, 1,946 passed, 30 skipped.

## 0.0.250-alpha - 2026-11-23

- **Block-stored IK rules are closed as unreadable with the current knowledge.** The reference
  decompiler calls its IK-rule reader only for v44 models or `animBlock == 0`, so it does not
  recover L4D2's block rules either (90 of the hunter's 164 descriptors, 990 of the gambler's
  2202). There is no independent oracle for that layout, so the decompile reports the count and
  does not invent lines. This completes the QC surface the study left open.
- **Tool count: 293.** Tests: 238 files, 1,945 passed, 30 skipped.

## 0.0.249-alpha - 2026-11-23

- **`ikrule` is written when the record is in the `.mdl`.** The 152-byte rule carries the chain,
  the type (`touch "<bone>"`, `footstep`, `release`, `attachment "<name>"`, `unlatch`), contact,
  fake origin/rotation, floor, height, radius, the influence window in frames (wrapped modulo
  the last frame with `usesequence`) and the target slot. A/B on `v_rifle`: **44 rules
  written, stock `studiomdl` compiles, 60 rules present in the recompiled model** (studiomdl
  expands them over the sequences that use the clip).
- **Block-stored rules are counted, not invented.** Most character rules live in the `.ani`
  payload (`animblockikruleindex`: 90 of the hunter's 164, 990 of the gambler's 2202); the
  decompile warns with the number and `read_model_animation` shows the per-sequence counts.
- **Tool count: 293.** Tests: 238 files, 1,944 passed, 30 skipped.

## 0.0.248-alpha - 2026-11-23

- **Weight lists are written only for bones the mesh uses, and stock `studiomdl` now
  compiles.** Stock aborts on a `$weightlist` entry for a vertex-less bone
  (`unknown bone reference`), which is what stopped `v_huntingrifle`: only 6 of its 63 bones
  carry LOD-0 vertices, while the animation layer references the finger bones. The decompiler
  filters entries to weighted bones and drops a list that becomes all-default. Measured
  weighted-bone counts: `v_huntingrifle` 6, hunter mesh 53, `survivor_gambler` 69. After the
  change `gascan001a` and `v_huntingrifle` both compile with the **stock** compiler (exit 0).
- **Skill**: the trade-off is written down — a weight on a bone that drives no vertex is not
  emitted, so an attachment riding such a bone keeps the default; `studiomdl++` still accepts
  the full list with a warning.
- **Tool count: 293.** Tests: 238 files, 1,944 passed, 30 skipped.

## 0.0.247-alpha - 2026-11-23

- **`activity` is written with its weight, and that fixes stock studiomdl.** A `$sequence`
  line ending in `activity ACT_...` with no number makes stock `studiomdl` stop with
  `Line N is incomplete`; the message names the QC line, not the SMD. The decompiler now
  writes the compiled `actweight` (`activity ACT_VM_IDLE_GASCAN 1`) and comments out a zero
  weight, which studiomdl also refuses. A/B: `gascan001a` compiles with the stock compiler and
  both activities read back with weight 1.
- **Blend clips are resampled to one frame count.** `gasCan_idle`'s blends decoded to 28, 61
  and 28 frames; studiomdl wants one length per sequence. The clip is resampled with a warning.
- **What stock still rejects is documented precisely**: a weight list on `v_huntingrifle`
  (`unknown bone reference 'ValveBiped.Bip01_L_Finger4'`), even though all 63 names match the
  SMD nodes; `studiomdl++` compiles it. The skill now says to use ++ for a decompiled character
  or viewmodel and stock only for models without weight lists.
- **Tool count: 293.** Tests: 238 files, 1,944 passed, 30 skipped.

## 0.0.246-alpha - 2026-11-23

- **`$weightlist` is written and verified by a recompile.** Non-default bone weights are
  common (35 of the hunter's 89 sequences, 355 of the gambler's 814, 18 of `v_huntingrifle`'s
  36). The decompiler writes one `$weightlist "weights_<sequence>" { "bone" weight ... }` per
  unique list and a `weightlist` line inside each sequence. A/B on `v_huntingrifle`: decompile,
  compile, read back -- **35 sequences, 17 with non-default weights** (the source has 36 and
  18; one sequence is skipped).
- **A dangling `addlayer` no longer aborts a compile.** studiomdl++ refuses the whole model when
  a layer names a sequence that was not written; those layers are dropped with a warning.
- **`check_game_state` now lists `testModels`.** A compiled test model left in the game's
  `models/` tree is reported like a test map (`test-model-present`), and the cleanup page says
  to remove it. Two such leftovers were found and removed during this work.
- **Stock `studiomdl` vs decompiled multi-blend SMDs documented.** On `gascan001a` and
  `v_huntingrifle` stock stops with `Line N is incomplete`, while `studiomdl++` compiles the
  same QC; the skill says to use the ++ compiler for decompiled models.
- **Tool count: 293.** Tests: 238 files, 1,944 passed, 30 skipped.

## 0.0.245-alpha - 2026-11-23

- **`addlayer`/`blendlayer` are written and verified by a recompile.** The autolayer records
  (`mstudioautolayer_t`, 24 bytes: target sequence, pose, flags, start/peak/tail/end) are read
  from the sequence descriptor, resolved to sequence and pose-parameter names, and written as
  `addlayer "<sequence>"` or `blendlayer ... <start> <peak> <tail> <end>` with
  `xfade`/`spline`/`noblend`/`poseparameter`/`local`, in frames rather than the stored phase.
  A/B on `gascan001a`: decompile, compile, read back -- `gasCan_idle` returned with
  **autolayers 1**.
- **The IK-rule claim is corrected in the skill.** The records are not in the `.mdl` at all for
  L4D2: 90 of the hunter's 164 animation descriptors and 990 of the gambler's 2202 use
  `animblockikruleindex`, and none use the in-file index. The decompiler reads the frames from
  `.ani` but not that rule block, so it reports the counts instead of inventing `ikrule` lines.
- **Tool count: 293.** Tests: 238 files, 1,944 passed, 30 skipped.

## 0.0.244-alpha - 2026-11-23

- **Sequence options are written from the flags, and verified by a compile.** `snap`,
  `hidden`, `autoplay`, `realtime` and `posecycle` now go into the `$sequence` block. A/B on
  `gascan001a.mdl`: decompile, compile with the real `studiomdl`, read the flags back --
  `pullpin`/`throw`/`melee` returned `STUDIO_SNAP` (0x2) and `a_gasCan_vaims` returned
  `STUDIO_HIDDEN` (0x400). `delta` is deliberately **not** written: the SMDs are baked frames
  and a `delta` line would make studiomdl read them as differences from the reference pose, so
  `gasCan_idle` loses that bit on a recompile and the skill says so.
- **Skill**: `model-authoring.md` carries the measured result and the exception;
  `coverage.md` and the study remainder record what is still open (`addlayer`, `weightlist`,
  `activitymodifier`, sequence `$keyvalues`).
- **Tool count: 293.** Tests: 238 files, 1,944 passed, 30 skipped.

## 0.0.243-alpha - 2026-11-23

- **Sequence IK rules, autolayers and weight lists are read and reported.** Stock L4D2 uses
  them heavily: 532 of `anim_gambler.mdl`'s 814 sequences carry IK rules, 380 of the common
  infected's 407, 51 of the hunter's 89, and gambler has 310 sequences with autolayers.
  `read_model_animation` now returns `ikrules`, `autolayers` and `weightlist` per sequence, and
  `decompile_model` warns with the totals. The `ikrule` QC line itself is **not** written:
  neither this decompiler nor Crowbar's v49 writer reconstructs it from the compiled records
  (Crowbar lists `ikrule` and `walkframe` as not done), so inventing it would be a guess.
  `walkframe` is not in `mstudioseqdesc_t` at all; the root-rotation correction is separate
  and already in place.
- **Skill**: `model-authoring.md` and `coverage.md` state the loss before a compile instead of
  after it.
- **Tool count: 293.** Tests: 237 files, 1,943 passed, 30 skipped.

## 0.0.242-alpha - 2026-11-23

- **Duplicate-name audit, and the copies it found are gone.** A scan of every exported name
  across `src/` found eight collisions, four of them real copies:
  - `crc32` lived in the VPK writer and again in the PNG encoder; both now import
    `formats/typescript/formats/crc32.ts`;
  - `NavFormatError` existed twice, so `instanceof` could disagree by import path; the binary
    reader owns it and `nav/bsp/nav.ts` re-exports it (its `offset` is optional now);
  - two modules exported a different array as `overlayTools`; the VMF writer's is
    `vmfOverlayTools`;
  - `BUILTIN_PROFILES` in the report module is `BUDGET_PROFILES`, so it cannot be confused
    with the game profiles.
  What is left is sanctioned and written down in `docs/reference/library-boundary.md`: a
  function and a tool sharing a name, and the two deliberate ray tracers (BSP-as-built versus
  VMF-as-read, with the import rule recorded in `space/scene.ts`).
- **Tool count: 293.** Tests: 237 files, 1,942 passed, 30 skipped.

## 0.0.241-alpha - 2026-11-23

- **The live approval queue is covered by tests.** `stage_live_edit`, `review_live_edit`,
  `apply_live_edit` and `read_edit_journal` already implemented the human gate; what was
  missing was proof. The new test runs the queue without Hammer open: staging records the
  commands and before-state and leaves the map untouched, approval moves the entry to
  `approved`, and a second approve, an address the saved map does not have, or a decision
  after rejection are all refused. The page in `references/testing/live-debugging.md` shows
  the four calls and what each one needs.
- **Tool count: 293.** Tests: 237 files, 1,942 passed, 30 skipped.

## 0.0.240-alpha - 2026-11-23

- **Non-campaign add-on measured end to end as far as the harness reaches.** A one-material
  pack validated (`pass`), packed to a 2-entry VPK, installed, and the game started normally
  with it mounted. The engine does not log an add-on's name, and the add-ons browser needs
  synthetic UI that the harness cannot drive, so the coverage row says the menu listing is
  unproven rather than claiming it.
- **Tool count: 293.** Tests: 236 files, 1,939 passed, 30 skipped.

## 0.0.239-alpha - 2026-11-23

- **`read_fgd_resources`**: the asset-bearing keyvalues of one class -- model, sprite, sound,
  decal, material, particle, scene, soundscape, instance file -- with the FGD default and what
  the type means for packaging. `vscripts` is filtered out because every class inherits it; it
  is noted where it matters instead. The tool also returns the L4D2 traps the schema cannot
  express: broken door sound overrides (the model's `door_options` is the real source),
  checkpoint door names, sprites not being VMTs, obsolete `point_viewcontrol`.
- **Skill**: tool index and parity carry the 293rd tool.
- **Tool count: 293.** Tests: 236 files, 1,939 passed, 30 skipped.

## 0.0.238-alpha - 2026-11-23

- **Instances verified through the compile.** A `write_instance` pillar fragment collapses
  into the map vbsp compiles: the collapsed VMF carries the brush at
  `[-64,736,0]..[64,864,240]`, `run_compile` reports `collapsed: 1`, and the map loads with
  **28 nav areas**. The spawn-view screenshot did not frame the pillar, so the coverage row
  says "verified in game (geometry)" rather than claiming a visual that was not seen.
- **Tool count: 292.** Tests: 235 files, 1,937 passed, 30 skipped.

## 0.0.237-alpha - 2026-11-23

- **`write_displacement` refuses a face vbsp cannot split.** A displacement replaces one face
  and is never subdivided, so it must fit one lightmap: past 125 luxels per axis
  (`MAX_LIGHTMAP_DIM_WITHOUT_BORDER`) vbsp exits with `Bad surface extents - surface is too big
  to have a lightmap` and writes no BSP. The writer now measures the face with the same
  function `set_lightmap_scale` uses (`faceLuxels`) and refuses with the face size, the split
  length and the lightmapscale that would fit. Measured: a 2048x4608 floor at scale 16 failed
  (`128 > 126`); a 1024x2048 floor at scale 32 compiled.
- **Displacements verified in game.** That smaller bench floor with `power 3` and `seal: true`
  compiled, generated **157 nav areas**, loaded with no `NAV ERRORS`, and the screenshot shows
  the sculpted surface. The coverage row moved from "not L4D2-tested" to verified.
- **Tool count: 292.** Tests: 235 files, 1,937 passed, 30 skipped.

## 0.0.236-alpha - 2026-11-23

- **`write_test_bench` starts its hall at y = -256, and that is load-bearing.** The same
  2048 x 4608 hall built with its floor edge exactly on `y = 0` produced **0 nav areas**:
  `nav_generate` saved a 42-byte nav and reported `NavMesh Visibility List Lengths: min =
  999999999`. Shifted to `y = -256`, the same geometry generated **99 areas** and a `playable`
  mesh, and `nav_trouble_report expected: "finale"` passes 17/18 checks (only the informational
  "Missing Battlefield" reports). The builder's comment and the skill say not to "tidy" it back
  to the origin.
- **Skill**: the bench recipe in `references/testing/harness.md` carries the measured numbers
  and the 0-vs-99 finding.
- **Tool count: 292.** Tests: 235 files, 1,935 passed, 30 skipped.

## 0.0.235-alpha - 2026-11-23

- **`write_test_bench` builds a runtime host in one call.** A sealed hall of N bays divided by
  256-wide arches, `info_player_start`, `info_director`, `info_zombie_spawn`, a light per bay,
  and a **FINALE** nav region with a `trigger_finale` -- never a bare CHECKPOINT region, which
  is what paints `NAV ERRORS — Map is unplayable!` over a working map. It reuses
  `write_vmf`, `write_vmf_solid`, `addEntities` and `addBrushEntity`; the test compiles it with
  the stock `vbsp` and asserts no leak.
- **Skill**: the bench recipe in `references/testing/harness.md` is now the tool, with the same
  measured numbers (45 nav areas, 12 brushes, FINALE goal).
- **Tool count: 292.** Tests: 235 files, 1,935 passed, 30 skipped.

## 0.0.234-alpha - 2026-11-23

- **`check_vtf`**: header rules a texture can break without failing anything visible -- `NOMIP`
  set on a file that still stores mip levels (Valve's own Borealis bug), `NOLOD` with mips,
  one-bit alpha on a format that cannot hold it, non-power-of-two dimensions, a size over
  4096, and an animated or non-square cubemap. It reads the header only; `read_vtf` decodes,
  `check_vmt` checks the material that points at it.
- **Skill**: the VTF row in `coverage.md` names the new checks; the tool index and parity page
  carry the 291st tool.
- **Tool count: 291.** Tests: 234 files, 1,932 passed, 30 skipped.

## 0.0.233-alpha - 2026-11-23

- **`validate_addon` matches the content flags to the files.** L4D2's add-on browser groups by
  `addonContent_*`, so a model or texture pack without its flag installs and is listed
  uncategorised. The validator now maps missions/maps/models/materials/sounds/particles/
  vscripts to their flags and warns about each missing one, and it reports a map with no
  `missions/` file as a supported **single-map add-on** instead of an incomplete campaign.
- **Skill**: the flag table and the single-map rule are in
  `references/campaign/addon-and-deployment.md`; the coverage row for non-campaign add-ons
  moved from "not yet" to a verified static contract.
- **Tool count: 290.** Tests: 233 files, 1,927 passed, 30 skipped.

## 0.0.232-alpha - 2026-11-23

- **A test run no longer takes a player's session, and no longer stacks windows.** The four
  launching tools refuse to start when `left4dead2.exe` is running and this harness did not
  start it: Steam allows one instance per account, and two instances produce
  `Disconnect: No Steam logon`. A run records the pid it launched in
  `<stateDir>/running-game.json`; if the process is killed before it can clean up, the next run
  closes that game instead of adding a second one, and stops only the pid it launched rather
  than every `left4dead2.exe` by image name. `replaceRunningGame: true` is the explicit
  permission to close a game the harness did not start. Measured: a game started directly,
  recorded, then closed by the guard — zero processes left.
- **`write_options_probe` survives a plain map.** `SessionOptions` is a global a scripted mode
  installs; on a `+map` run it does not exist and reading it threw `the index 'SessionOptions'
  does not exist`. The probe now tests `getroottable()` and prints `SessionOptions=absent`.
- **Special-infected limits measured on a plain coop run**: `z_boomer_limit` through
  `z_charger_limit` read 1, `z_special_spawn_interval` 45 s, `director_no_specials` 0, and a
  2048x4608 bench hall produced 16 commons after a teleport but no specials inside the
  ~2-minute Steam session. Recorded in `coverage.md`.
- **Tool count: 290.** Tests: 232 files, 1,924 passed, 30 skipped.

## 0.0.231-alpha - 2026-11-23

- **`read_vrd`**: reads a hand-authored `.vrd` procedural-bones file (quat-interp helpers,
  triggers, aim constraints) and reports what a compile would swallow -- a missing
  `<basepos>`, a `<trigger>` with nine numbers instead of ten, an aim rule without vectors, a
  tag outside a block. `read_model_procedural` remains the compiled side.
- **`read_model_keyvalues`**: a model's `$keyvalues` block and its parsed `door_options`.
  L4D2 takes a door's open/close/pound sounds from the model, so a recompile without that
  block loses the sound infected make when they pound on it. Measured on
  `checkpoint_door_02.mdl`: `open Doors.Checkpoint.FullOpen1`, `move Doors.Checkpoint.Move1`.
- **Skill recipes from the reference study**: viewmodel skeleton via `$UnlockDefineBones` +
  generated `$definebone`, survival nav with `BATTLEFIELD` + `NOT_CLEARABLE`, multi-chunk VPK
  (`vpk.exe -M`) and what to verify with `verify_vpk`.
- **Tool count: 290.** Tests: 232 files, 1,924 passed, 30 skipped.

## 0.0.230-alpha - 2026-11-23

- **`read_vmf_lint` checks the worldspawn values the engine reads as behaviour.** It reports
  `l4d2-timeofday-unused` for anything outside 0/2/3 (the message names midnight/morning/
  afternoon), and `l4d2-worldspawn-choice` for a `skyname`, `musicpostfix` or
  `detailmaterial` L4D2 does not ship. The tables, the 13 useful damage types and the
  `info_game_event_proxy` event list are in `references/mapping/worldspawn-and-damage.md`.
  The lists are in the linter because srctools flattens quoted `(choices)` into free text and
  turns a numeric list into a min..max range, which would have accepted `timeofday 1`.
- **`NAV ERRORS - Map is unplayable!` is now diagnosed and prevented.** Measured: a 45-area
  hall with a CHECKPOINT region but no checkpoint door/changelevel fails the engine's
  "Missing Checkpoint" on 43 areas and shows the panel while the map plays; the same hall
  with FINALE + `trigger_finale` passes and the panel is gone. New
  `troubleshooting/nav-unplayable.md`, and `references/nav/attributes-and-flow.md` states
  that a goal needs an end, not just an attribute.
- **`check_game_state` repairs a killed run's `listenserver.cfg`.** A run whose process was
  killed leaves `sv_cheats 1` and a `map ...` line behind, and the next launch would execute
  it. `restore: true` now recognises the harness's own first line: it restores
  `listenserver.cfg.hsmcp-backup` if there is one, otherwise writes the stock blank comment.
  A file the user wrote is never touched.
- **Tool count: 288.** Tests: 230 files, 1,920 passed, 30 skipped.

## 0.0.229-alpha - 2026-11-23

- **`write_special_infected_probe` refuses an endless-loading host.** A VMF that carries an
  `info_changelevel` or a `Director.WarpAllSurvivorsToCheckpoint()` chain is rejected by name,
  because with the next chapter missing the engine restarts the same map forever (measured: 53
  `Host_NewGame` lines for one map and no `Loading:` line). `stripExit: true` removes those
  entities through the same `applyVmfOps` path as `edit_vmf` and returns them in
  `strippedExits`.
- **A 38-area chapter cannot host a natural special-infected spawn.** Five reports over 100 s,
  survivors teleported and `director_start` issued, logged 0 commons and 0 specials; the
  requirement is now recorded in the skill, not retried.
- **Tool count: 288.** Tests: 229 files, 1,919 passed, 30 skipped.

## 0.0.212-alpha - 2026-11-22

- **`write_bsp_overlay`**: patches one compiled overlay's texinfo, render order, U/V ranges,
  four UV points, origin or basis normal in place. The record stays 352 bytes and no lump or
  face offset moves, so a compiled decal can be corrected without vbsp. `out`, `backup` and
  `dryRun` work as on the other compiled-map writers; every changed field is read back.
- **`read_bsp_overlays`** shares the same record reader, so the reader and writer cannot
  disagree about the layout.
- **Tool count: 271.** Tests: 222 files, 1,887 passed, 33 skipped.

## 0.0.211-alpha - 2026-11-22

- **`check_vmt` follows a patch chain**: the include is resolved, and if it is itself a
  patch the chain continues (up to 16 links). Every `insert`/`replace` is applied and the
  reply reports the base shader, the effective `$basetexture` and every effective texture.
  A cycle or a missing link is a finding; the old one-link report is gone.
- **Tool count: 270.** Tests: 222 files, 1,885 passed, 33 skipped.

## 0.0.210-alpha - 2026-11-22

- **`write_vtf` writes animated textures**: `frames` takes an ordered list of PNGs, writes
  one VTF with `frameCount` matching, and verifies every frame through the reader, not just
  the first. Every frame must share dimensions; the error names the odd one out.
- **Tool count: 270.** Tests: 222 files, 1,884 passed, 33 skipped.

## 0.0.209-alpha - 2026-11-22

- **`read_asset_catalog` honours the material browser's exclusions**: the
  `debug/engine/hud/vgui/voice/console/sblitz/particle/dons_decals` roots are omitted from
  the material categories, with `hiddenMaterialCount` saying how many were left out.
  `includeHidden: true` browses them. The list is data from the FGD exclusion set, not a
  guess.
- **Tool count: 270.** Tests: 222 files, 1,881 passed, 33 skipped.

## 0.0.208-alpha - 2026-11-22

- **`auto_visgroups` role mode**: `by: ["role"]` with a `roleFgd` reads that FGD's
  `@AutoVisgroup` tree and writes it under `Auto/Roles/`, so the tree is
  `Clips/Infected`, `Props/Doors` and the rest of the mapper's role grouping instead of one
  group per class. The FGD is input data, never copied or shipped; without one the
  class/material mode remains the default.
- **Tool count: 270.** Tests: 221 files, 1,880 passed, 33 skipped.

## 0.0.207-alpha - 2026-11-22

- **`read_vmf_lint` names dead keyvalues**: `prop_door_rotating.health` and `.axis` are
  still declared by the stock FGD, but L4D2 ignores them. `dead-keyvalue` reports both with
  the reason, so a mapper expecting a breakable door or a custom hinge is told before the
  compile.
- **Tool count: 270.** Tests: 221 files, 1,879 passed, 33 skipped.

## 0.0.206-alpha - 2026-11-22

- **`read_vmf_lint` catches AABB-region traps**: `func_detail_blocker`,
  `func_block_charge` and `func_nav_avoidance_obstacle` use the brush's axis-aligned
  bounding box. A brush with a non-axis-aligned face now gets
  `aabb-region-nonaxis-aligned`, naming the brush and class, because the region it affects
  is larger than the shape the mapper drew.
- **Tool count: 270.** Tests: 221 files, 1,878 passed, 33 skipped.

## 0.0.205-alpha - 2026-11-22

- **`read_vmf_lint` reports FGD-obsolete spawnflags**: a set bit whose `SPAWNFLAGS` label
  says `OBSOLETE` is now a finding with the bit, the label and the replacement the label
  names. `func_door` bit 1 is the first case: it still compiles, but the door does not start
  open.
- **Tool count: 270.** Tests: 221 files, 1,877 passed, 33 skipped.

## 0.0.204-alpha - 2026-11-22

- **`read_vmf_lint` checks enumerated FGD values**: a key declared by the class is not
  enough when its value comes from a `CHOICES` block. `invalid-keyvalue-choice` reports a
  value such as `trigger_finale.type 3` or `info_survivor_position.hideweapons 2`, which the
  engine silently replaces with the default, and names the allowed values from the stock
  FGD. String keys with suggestions and `spawnflags` bit fields are not touched.
- **Tool count: 270.** Tests: 221 files, 1,876 passed, 33 skipped.

## 0.0.203-alpha - 2026-11-22

- **MCP prompts for the skill routes**: `l4d2_task`, `l4d2_hud_override`,
  `l4d2_material_edit`, `l4d2_compiled_light` and `l4d2_editor_sequence`. A prompt names the
  resource page and carries the caller's map/screen/material; the workflow text stays in one
  place.
- **Connection instructions rewritten**: they now describe the full toolkit (campaigns, nav,
  VScript, models, textures, materials, HUD, audio, particles, VPK) and point at the skill
  resources and prompts, rather than only VMF/BSP/compilers.
- **Skill route note**: `SKILL.md` says the same routes exist as prompts.
- **Tool count: 270.** Tests: 221 files, 1,875 passed, 33 skipped.

## 0.0.202-alpha - 2026-11-22

- **The skill is served as MCP resources**: every Markdown page under `skill/l4d2-hsmcp` is
  registered under `l4d2-hsmcp://skill/...`, so a client with only the server can read the
  entry page, the workflows and the references. `skill` is included in the npm package;
  `dist` alone was not enough for that promise.
- **Skill route pages for the new capabilities**: a HUD override, a material edit with patch
  resolution, a compiled-light fix, and the editor's own Run Map sequence. The route and
  reference tables in `SKILL.md` point at them.
- **The skill no longer hard-codes its own version.** It says to read `package.json` and
  gives `<version>` in the `addonAICredit` example, so a version bump cannot leave stale
  text behind.
- **Skill link test**: every workflow page must be routed from `SKILL.md`, and every
  backticked Markdown link must resolve under the skill or the repository.
- **Tool count: 270.** Tests: 221 files, 1,874 passed, 33 skipped.

## 0.0.201-alpha - 2026-11-22

- **`write_bsp_lightmap`**: patches one compiled face's baked LDR lightmap in place, by
  scaling every luxel and/or adding a per-channel offset. The LIGHTING lump keeps its
  length and every face offset, so no other lump or record moves; the result is read back
  through `read_bsp_lightmaps` and the average before/after is reported. `scale: 0` with an
  offset sets a flat colour.
- HDR RGBE is refused rather than edited as RGB, with the `-both`/`hdr: 'ldr'` path named.
  A dry run computes the patched bytes and writes nothing.
- Verified on an installed map with an LDR lump: a 0.5 scale changed only the chosen face and the
  file length stayed identical.
- **Tool count: 270.** Tests: 220 files, 1,871 passed, 33 skipped.

## 0.0.200-alpha - 2026-11-22

- **`check_vmt` resolves a patch's `include`**: with `materialsDirs` it locates the base
  material, reads its shader and `$basetexture`, and reports the resolved path. A missing
  base is a warning, an include that is itself a patch is named as the next link, and
  calling without material roots says the include was not resolved instead of implying it
  was fine.
- **Tool count: 269.** Tests: 220 files, 1,869 passed, 33 skipped.

## 0.0.199-alpha - 2026-11-22

- **`read_vmt` tree**: the reply now carries the whole nested material as `tree`, so a
  `Proxies` block or a patch's `insert`/`replace` is visible with its values, not only as an
  entry count.
- **`edit_vmt`**: changes existing values by a case-insensitive block path
  (`["Proxies", "AnimatedTexture", "animatedtextureframerate"]`) while copying every
  untouched byte. A missing block/key or a duplicate key is refused rather than created or
  guessed; `out`, `dryRun` and `backup` work as on the other writers. A file with missing
  braces is written closed and re-parsed, and every edited value is read back before the
  write.
- **Tool count: 269.** Tests: 220 files, 1,867 passed, 33 skipped.

## 0.0.198-alpha - 2026-11-22

- **`read_hud` from the game**: `fromGame: true` reads the stock `.res` out of
  `pak01_dir.vpk`, so an override starts from the file the game actually ships. The reply
  says `source: "vpk"` and names the resource path instead of a disk path.
- **`write_hud` batch offset**: `offset: { x, y, controls?, condition? }` translates every
  selected `xpos`/`ypos` by a pixel delta and preserves the `c`/`r` alignment (`c-180` + 20
  is `c-160`). Fractional values such as `f0` are left alone and listed in `offsetSkipped`,
  because adding pixels to a fraction would change the layout rule. Overlapping `edits`
  and `offset` are refused.
- `fromGame` reads a VPK that cannot be written; it requires `out` and writes the add-on
  copy. Verified on the stock `resource/ui/l4d360ui/audio.res`.
- **Tool count: 268.** Tests: 220 files, 1,862 passed, 33 skipped.

## 0.0.197-alpha - 2026-11-22

- **`read_hud`**: a VGUI `.res` screen as a flat control tree — path, `ControlName`,
  `fieldName`, `xpos`/`ypos`/`wide`/`tall`, visibility and every keyvalue. Conditions such
  as `[$WIN32]` and `[!$OSX]` are reported, not evaluated, so a control that only applies
  on another platform is still visible. `search` covers paths, names, values and conditions.
- **`write_hud`**: replaces a value in place or adds a missing key inside a control, with a
  `condition` selecting a conditional duplicate. Everything outside the changed value is
  copied byte for byte, so comments, indentation and tags survive. `out` writes an add-on
  copy; the result is parsed back before writing.
- **Condition-aware KeyValues**: `kv/lex.ts` and `kv/parse.ts` now keep `[condition]` tokens
  on pairs and blocks with their offsets. The VMF path is unchanged, and the offset-integrity
  test covers both placements. `srctools.keyvalues` parses `.res`, but evaluates the tags and
  drops them, which is why this read/write is intentionally TypeScript.
- Verified against the stock `resource/ui/l4d360ui/audio.res`: 39 controls, two condition
  placements, and a real value edit that left the file length unchanged.
- **Tool count: 268.** Tests: 220 files, 1,858 passed, 33 skipped.

## 0.0.196-alpha - 2026-11-22

- **`run_compile_sequence` no longer requires a game install for a file-only sequence.**
  The game directory was required before the sequence was even inspected, so a Copy File
  step failed on a bare Windows runner. Variables the machine cannot answer are now omitted,
  and a command that uses one fails the preflight by name instead of substituting an empty
  path. Compiler steps and `$gamedir`/`$bspdir` still require the game.
- The bare-runner failure was the useful oracle here: the file steps are plain `node:fs`,
  and only the editor's variables are game-specific.
- **Tool count: 266.** Tests: 219 files, 1,850 passed, 33 skipped.

## 0.0.195-alpha - 2026-11-22

- **`run_compile_sequence`**: runs one of the editor's Run Map sequences with the editor's
  own flags. Resolves `$path`, `$file`, `$gamedir`, `$bspdir`, `$bsp_exe`, `$vis_exe` and
  `$light_exe`; runs the compilers and the Change Directory/Copy/Delete/Rename steps; checks
  `ensure_file`; stops at the first failure. `$game_exe` is reported skipped because this
  server never launches the game, an executable that is not a compiler alias is refused, a
  map with `func_instance` is refused with a pointer to `run_compile`, and `dryRun` resolves
  every step without writing.
- **Windows argv splitter**: `splitWindowsArgs` follows `CommandLineToArgvW` and variables
  are substituted per token, so `$gamedir` containing spaces stays one argument. The
  alternative — substituting into the whole string and splitting afterwards — turned
  `D:\...\Left 4 Dead 2` into four arguments.
- **Tool count: 266.** Tests: 219 files, 1,850 passed, 33 skipped.

## 0.0.194-alpha - 2026-11-22

- **`read_compile_sequences` now reads real files.** It delegates the format to
  `srctools.cmdseq` through the sidecar instead of a TypeScript copy. The copy had the
  ensure-check flag and ensured path four bytes early (532/536, not 528/532) and expected
  the KeyValues root to be a sequence rather than `"Command Sequences"`, so its own fixture
  passed while both real editor files were misread.
- Special steps are reported as `special` (the number) plus a named `kind` and `run`:
  `change-directory`, `copy-file`, `delete-file`, `rename-file`, `copy-file-if-exists`.
  The KeyValues reader also handles Strata's escaped backslashes and Hammer++'s `parms`.
- **Tool count: 265.** Tests: 217 files, 1,834 passed, 33 skipped.

## 0.0.193-alpha - 2026-11-22

- **`read_vtf` details**: `details: true` also reads the format 7.3+ resource table (ID,
  flags, and either the inline integer or the payload size), every particle-sheet sequence
  with its frame coordinates, and Strata hotspot rectangles. The work is `srctools.vtf`
  through the sidecar; the default stays an 80-byte header read with no Python.
- The probe was the stock `fire_explosion_1.vtf` (two sequences, 50 frames each); the test
  builds a 7.4 VTF with a CRC integer resource and one sequence, so an empty table cannot
  pass for a decoded one.
- **Tool count: 265.** Tests: 217 files, 1,834 passed, 33 skipped.

## 0.0.192-alpha - 2026-11-22

- **`read_fgd_class` search**: when listing, `search` matches a case-insensitive substring in
  the classname, description, keyvalue names/displays, inputs or outputs, so “find the class
  behind this word” no longer needs an exact name or prefix. Prefix and search combine.
- **`read_fgd_autovisgroups`**: the FGD `@AutoVisgroup` tree with its parent and entity
  classes, the grouping Hammer shows in its entity browser. The stock L4D2 FGD has none, so
  the test supplies one and verifies a community FGD merge.
- **Tool count: 265.** Tests: 217 files, 1,832 passed, 33 skipped.

## 0.0.191-alpha - 2026-11-22

- **`read_choreo`**: reads a text VCD through `srctools.choreo.Scene`: map, FPS, duration,
  every event with type/start/end/parameters/flags, the actor/channel tree, and the sounds.
  A binary `scenes.image` is refused with a pointer to the other tool.
- **`read_scenes_image`**: reads `scenes/scenes.image` through
  `srctools.choreo.parse_scenes_image`: CRC, duration, last-speak time, sounds; `details`
  parses the embedded scene for event/actor counts.
- **Tool count: 264.** Tests: 217 files, 1,830 passed, 33 skipped.

## 0.0.190-alpha - 2026-11-22

- **The add-on author is configured, not hard-coded.** `addonAuthor` lives in
  `.hammer-mcp/config.json`; `read_addon_author` reports it and `set_addon_author` stores or
  changes it. `write_addoninfo`, `write_addon_scaffold`, `run_vpk_pack` and `write_campaign`
  use it when the caller omits `author`, and refuse with an instruction to ask the user when
  it is unset. The skill and campaign docs no longer show a person's name in examples.
- **`docs/tools/`**: a generated catalogue. The README has one row per **logical area** —
  VMF authoring, map compilation, BSP, rendering, VScript authoring, runtime harness, VPK and
  so on — with a count and a link; each page has logical tables and one row per tool with
  what it does. Areas are not source directories and are not merged: a new kind of tool gets
  a new row and page. `pnpm docs:tools` regenerates it and `test/tools/docs.test.ts` fails
  when the files fall behind the registry.
- **Tool count: 262.** Tests: 216 files, 1,826 passed, 33 skipped.

## 0.0.189-alpha - 2026-11-22

- **`read_model_bodygroups`**: body parts with their mixed-radix `base`, and the
  `$bodygrouppreset` table decoded with Crowbar's algorithm (walk parts backwards, subtract
  `base` from the mask, divide the value). No stock L4D2 model has presets, so the decoder is
  tested by injecting records into a real MDL.
- **Write-back stays blocked, now with evidence.** A QC carrying `$bodygrouppreset` makes
  L4D2's `studiomdl` answer `bad command $bodygrouppreset`; the compiler test records that.
  `decompile_model` reads the presets, warns that they are not emitted, and names
  `read_model_bodygroups` for inspection. Emitting the command would stop the compile.
- **Tool count: 260.** Tests: 214 files, 1,816 passed, 33 skipped.

## 0.0.188-alpha - 2026-11-22

- **Human-in-the-loop live edits.** `stage_live_edit` records a proposed edit (ops, exact
  shell commands and the before-state) without sending it; `review_live_edit` approves or
  rejects it as a guarded human decision; `apply_live_edit` sends only an approved entry and
  re-validates first; `read_edit_journal` is the queue and history.
- **Cross-call class+origin addressing.** The journal replays applied edits that are not yet
  in the saved VMF, so a second call can address an entity the first one created. Staged and
  approved entries also reserve addresses, so two pending creates cannot collide. Once the
  file is newer than an applied entry, the replay stops: the save (or a person's later edit)
  wins.
- `hammer_live_edit` now journals its own applied edits and refuses a pid whose title says a
  different map is open, instead of sending to the wrong editor.
- **Tool count: 259.** Tests: 213 files, 1,811 passed, 33 skipped.

## 0.0.187-alpha - 2026-11-22

- **`send_console_command`**: runs a console command in a live Source game through the
  engine's `WM_COPYDATA` channel to the `Valve001` window, the mechanism `-hijack` uses.
  Delegates to `srctools.run.send_engine_command`; no ctypes copy and no synthetic keys.
  The game does not need focus, and a missing window is reported by class instead of a silent
  no-op. Guarded, because a command can quit the server or change a cvar.
- Positive-path test requires a running game, so the suite covers the deterministic half:
  empty input, a missing window class, and the refusal message. The transport itself is
  srctools' tested function.
- **Tool count: 255**, sidecar 47 verbs. Tests: 212 files, 1,797 passed, 33 skipped.

## 0.0.186-alpha - 2026-11-22

- **`verify_vpk`**: structural verification of an archive, not just a listing. Checks duplicate
  paths, entries past the end of the directory or a numbered archive, referenced archives that
  are absent, every entry's CRC-32, and on version 2 the tree MD5, the archive-MD5 section's
  own MD5, the whole-file MD5, every archive chunk's MD5 and the optional signature.
- The verifier reuses the existing VPK reader; the directory/numbered-archive loader moved to
  `formats/vpkio.ts` so `read_vpk` and `verify_vpk` open the same file. Presence and size are
  checked with `stat`, so a structural pass over a multi-gigabyte game archive does not read
  the data.
- Measured on the stock `pak01_dir.vpk`: 22,273 entries, 34 numbered archives, zero structural
  issues; the structural pass takes under a second.
- **Tool count: 254.** Tests: 211 files, 1,794 passed, 33 skipped.

## 0.0.185-alpha - 2026-11-22

- **`check_assets`**: the source-side half of `map_dependencies`. It reads a `.vmf` before
  compiling and resolves solid materials (following `patch`/`include` and their textures),
  `prop_*` model siblings and the model's own materials, decals and overlays, sounds with an
  audio extension, `info_particle_system` effects, `logic_script` VScripts and the six skybox
  materials against the game's mount chain.
- Reuses the sidecar's `Resolver`, `_walk_material` and `_walk_model` from
  `map_dependencies`, so "missing" means the same thing on both sides. HDR-only skies
  (`sky_l4d_c1_1_hdr*.vmt`) count as present, which the first pass reported as six misses.
- **Tool count: 253.** Tests: 210 files, 1,783 passed, 33 skipped.

## 0.0.184-alpha - 2026-11-22

- **`carve_solids`**: Hammer's Carve, with the boolean delegated to
  `srctools.geometry.Geometry.carve`; pieces stay in the target's owner, the carver is removed
  unless `keepCarver`, and created faces take a material.
- **`hull_solids`**: one convex brush around selected vertices and/or explicit points, using
  srctools' `quickhull` plus `Geometry.from_dup_planes`.
- Selector schemas, the sidecar-VMF write scaffold and `assertGeometryUntouched` are single
  definitions now, not nine, three and three copies.
- Toolchain: pnpm pinned by `packageManager`, Node 22+, `os: ["win32"]`, Dependabot, and the
  same three gates in CI; TypeScript now rejects unused locals and parameters.
- **Tool count: 252.** Tests: 209 files, 1,776 passed, 33 skipped.

## 0.0.183-alpha - 2026-11-22

- `collapse_instances` delegates to the sidecar's `vmf_collapse`
  (`srctools.instancing`); the ~500-line TypeScript expander was deleted.
- **Tool count: 250.** Tests: 207 files, 1,760 passed, 33 skipped.

## 0.0.182-alpha - 2026-11-22

- **`collapse_instances`** expands every `func_instance` the way vbsp does, including nested
  instances, full origin/angles transforms, name fixup, `replaceXX` and parms.
- Fixed `fixup_style` in both instance writers: `0 = prefix`, `1 = postfix`, `2 = none`.
- **Tool count: 250.** Tests: 1,763 passed, 33 skipped.

## 0.0.181-alpha - 2026-11-22

- Single-hull collision is reconstructed from the root's full Euler pose, not just yaw; a
  model with no sequence is still refused because there is no pose to recover.
- `cara_84sedan` now writes 634 collision triangles that reproduce the PHY vertex set.

## 0.0.180-alpha - 2026-11-22

- Test collection no longer touches a null game directory, so a bare runner can collect and
  skip the toolchain suites instead of failing before they start.

## 0.0.179-alpha - 2026-11-22

- LOD options are read and written: `replacebone`, `replacematerial` (with the VTX negative
  offsets), `facial`/`nofacial`, `removemodel` and `use_shadowlod_materials`.
- `read_model_lods` reports the chains and the options rather than only their count.

## 0.0.178-alpha - 2026-11-22

- v15 tutorial navs: the per-area block is gated by the sub-version, and visibility stores
  area ids in v10..15 and indexes in v16.
- `read_nav_encounters` exposes spot encounters and their paths.

## 0.0.177-alpha - 2026-11-22

- `read_model_ani` reports the `.ani` container's blocks and clips.
- Nav places, hiding spots and visibility are read, including inherited merges and v15/v16
  storage differences; all 35 stock navs parse.

## 0.0.176-alpha - 2026-11-22

- `write_model_procedural` emits `.vrd` procedural bones (quat-interp and aim-at) and
  `read_model_procedural` reads them back.
- `read_model_lods` reads the chain distances, flags and replacements.

## 0.0.175-alpha - 2026-11-22

- `$jigglebone` is written from the compiled 140-byte procedure record and read back by
  `read_model_jiggle`.

## 0.0.174-alpha - 2026-11-22

- `read_model_eyes` exposes eyes and eyelids; L4D2's QC has no writable eye commands, so the
  decompiler says so instead of emitting invalid ones.
- Fixed the `localvar` emission that stopped survivor QCs from compiling.

## 0.0.173-alpha - 2026-11-22

- **`read_surfaceprops`** and **`check_surfaceprop`** read the game's own
  `scripts/surfaceproperties_*` table, including the `base` chain and the typo check.

## 0.0.172-alpha - 2026-11-22

- **`read_vta`** and **`write_vta`** read and author flex vertex animations directly.

## 0.0.171-alpha - 2026-11-22

- **`nav_path`**, **`nav_reachable`** and **`nav_los`** answer route, reachability and sight
  questions, ladders included.

## 0.0.170-alpha - 2026-11-21

- `read_model_collision` parses the PHY text: solids, parents, constraints and edit params.
- `read_model_skeleton` and `read_model_animation` expose bones, sequences, events, IK chains
  and includes; the decompiler writes the rest of the QC surface.
- `$includemodel`, `$contents`, `$cbox`/`$bbox`, `$definebone` and `$ikchain` are emitted.

## 0.0.169-alpha - 2026-11-21

- SMD triangles are written in the winding studiomdl expects (`0,2,1`), and animation SMDs
  subtract 90 degrees from the root bone's Z.
- VMF I/O normalises commas to ESC for L4D2, strips `$` outside quotes and reads UTF-8 with a
  cp1251 fallback.
- QC reading handles the BOM, `$lod` and blank bodies; PHY ragdolls emit `$collisionjoints`.

## 0.0.168-alpha - 2026-11-21

- **Flexes are written as a VTA.** `decompile_model` now emits `<body>_flex.vta` next to the
  reference SMD and references it from a `$model { flexfile ... }` block:
  - the basis frame lists every fixed LOD-0 vertex in VVD order;
  - each flex frame holds the deformed position and normal (`base + delta`);
  - the QC carries the source `flexcontroller` lines (type, range, name) and the rules
    rebuilt from the MDL's postfix ops, e.g. `%presser = presser`;
  - a part with flexes becomes a `$model` block because `$bodygroup` only understands
    `studio`/`blank`; its other alternatives stay bodygroups.
- **The flex reader was decoding the wrong format.** `mstudiovertanim_t` is a union, and
  StudioMDL's `WriteModel` writes the position and normal deltas with `SetDeltaFloat`:
  they are **float16**, not `short / 4096`. `read_model_flexes` and `ModelGeometry.flex`
  now return the true values; only a wrinkle's extra channel is fixed point. `FlexVertex`
  exposes `wrinkle`.
- **Verified by recompiling and comparing the deformed surface**, not the index order (the
  compiler welds corners, so its vertex order is allowed to differ):
  - `boomette`: 1,068/1,068 deltas, all 5,409 deformed positions within 0.00025 units;
  - `common_morph_test`: 593 source deltas → 356 after welding, all 1,720 deformed
    positions within 0.002; the five head alternatives, two blank parts and 32 skin
    families still compile.
- **Removed the DMX flex experiment.** StudioMDL++ drops DMX mesh deltas, and the stock
  compiler needs minutes on a character mesh and stack-overflows on full `boomette`; the
  VTA/SMD path compiles in about a second.
- **Remaining gap:** bodygroup presets; `warnings` say so.
- **Tool count: 231.** Tests: 194 files, 1701 passed, 33 skipped.

## 0.0.167-alpha - 2026-11-21

- **Multi-blend sequences are written as `$sequence` blocks.** The blend list is read from
  `animindexindex`, every animation is decoded to its own SMD, and the QC gets:
  - all animation SMDs on the block's first line;
  - `fps`, `activity`/`loop` where present;
  - `blendwidth` when the two group sizes differ;
  - `blend "<pose param>" <start> <end>` for each axis, using the MDL's pose-parameter names.
- **Verified by recompile:** `v_bat` has 13 sequences and 17 animation SMDs (13 sequences,
  2 of them 3-wide). `aims` comes back with `blendCount 3`, `groupSizes [3,1]`,
  `paramIndices [0,-1]` and the `-1..1` range intact; `idle01` keeps its own range.
- **Remaining gap:** flex writing and bodygroup presets; the decompiler's `warnings` say so.
- **Test stability:** the particle rewrite and VPK search tests now allow more time under a
  loaded full-suite run.
- **Tool count: 231.** Tests: 194 files, 1696 passed, 33 skipped.

## 0.0.166-alpha - 2026-11-21

- **External `.ani` animations are decoded.** The model's anim-block table is read from the
  v49 header (352/356), the sibling `.ani` is loaded beside the `.mdl`, and a clip is decoded
  from `block.dataStart + animOffset`. Both layouts are covered:
  - classic RLE track lists;
  - frame-by-bone clips (`STUDIO_FRAMEANIM`, 0x40), with per-bone flags, constants, Vector48
    positions, Quaternion48 rotations and Quaternion48S (`0x80`/`0x40`) rotations.
- **Verified on a real external model:** `anim_biker` has 325 anim blocks and 2,239 external
  animations. `a_RunSE` decodes to 39 frames; frame 20 differs from frame 0, and frame 38
  returns to the first pose, as a run cycle should. With the `.ani` missing, the clip is
  reported as skipped instead of emitted as the bind pose.
- **Remaining gaps:** multi-blend sequences and flex writing; the result still lists them.
- **Skill docs updated:** external `.ani` is no longer in the decompiler's gap list.
- **Tool count: 231.** Tests: 194 files, 1695 passed, 33 skipped.

## 0.0.165-alpha - 2026-11-21

- **Sectioned ("fast lookup") animations are decoded.** The decompiler now assembles a clip
  from its contiguous section track lists: `ceil(frameCount / sectionFrameCount)` sections,
  each with its own RLE streams, concatenated into one SMD with continuous times. The
  section-offset array does not carry useful starts for the early sections, so the reader
  advances to the next plausible bone/flags pair after each track list; the bogus trailing
  sections are ignored.
- **Verified by round-trip:** `car_camjoint` has 7 sequences; `escape_a` (180 frames) and
  `escape_b` (195 frames) decode, decompile to animation SMDs, and recompile with the same
  frame counts. `escape_a2` and `escape_b2` (51/45 frames) also survive.
- **External `.ani`, multi-blend sequences and flex writing remain gaps.** The result still
  lists them.
- **Skill docs updated:** sectioned clips are no longer in the decompiler's gap list.
- **Tool count: 231.** Tests: 194 files, 1694 passed, 33 skipped.

## 0.0.164-alpha - 2026-11-21

- **`decompile_model` writes shadow LODs.** A VTX LOD with a negative switch distance now
  becomes a `$shadowlod` block with `replacemodel` lines, instead of being skipped. Source
  keeps one shadow LOD per model, so the first record wins and the count is reported when a
  model had more than one.
- **Verified by recompile:** `hgibs` has LOD distances 0/10/20/30/-1; decompile → recompile
  returns the same five distances, including the negative shadow LOD.
- **Skill docs updated:** shadow LODs are no longer in the decompiler's gap list.
- **Tool count: 231.** Tests: 194 files, 1692 passed, 33 skipped.

## 0.0.163-alpha - 2026-11-21

- **New tool `read_model_flexes` (#231).** It reports a compiled model's flex descriptor
  names, controllers with their ranges, rules as QC-style expressions when the postfix ops
  are understood, and every body-part model's per-vertex position and normal deltas. Each
  flex returns a `sample` of its first `maxVertices` deltas with the vertex position, so a
  source and a recompiled model can be compared by position rather than by trust.
- **Verified on real flex models:** `boomette` reports `presser` with 1,068 normal-only
  deltas and `%presser = presser`; `common_morph_test` reports `fatness` with 593 position
  deltas. A missing model returns `found: false` instead of throwing.
- **Flex writing remains out of `decompile_model`.** A VTA and a DMX path were both taken
  through the compiler; the DMX respects the mesh size but the compiler's flex-delta mapping
  did not preserve the source values, so shipping it would silently move the wrong vertices.
  The tool and the decompiler's `warnings` state the gap.
- **Tool count: 231.** Tests: 194 files, 1690 passed, 33 skipped.

## 0.0.162-alpha - 2026-11-21

- **Flex data can be read from the `.mdl`.** The new `mdlflex` reader returns flex
  descriptors, controllers, rules and every mesh's per-vertex position/normal deltas (16-bit
  fixed point, 1/4096). `ModelGeometry` exposes `flex`, the LOD-0 fixed vertex list and each
  mesh's `vertexStart` so the data can be inspected without a DCC.
- **Writing flexes is still open.** A VTA/`flexfile` path was tried end to end: `$model`
  blocks, `flexfile`, controllers and rules compile, but the compiler's rebuilt vertex order
  does not match the VTA indices reliably (`common_morph_test` produced deltas on the wrong
  vertices), so `decompile_model` keeps flexes in `warnings` rather than shipping a model
  whose face is subtly wrong. DMX shape keys are the next route.
- **Tests:** `boomette`'s `presser` (1,068 normal-only deltas) and `common_morph_test`'s
  `fatness` (593 position deltas) are read and checked; the rule `%presser = presser` is
  reconstructed by the postfix-to-infix helper.
- **Documentation** now separates "flexes can be read" from "flexes are written".
- **Tool count: 230.** Tests: 193 files, 1687 passed, 33 skipped.

## 0.0.161-alpha - 2026-11-21

- **`decompile_model` writes every VTX LOD.** Each bodygroup model now carries its whole LOD
  chain (`ModelBodyPartModel.lods`), and the decompiler writes one SMD per LOD and a
  `$lod <distance>` block with `replacemodel` lines for each alternative. LODs are grouped by
  the VTX switch distance, so a bodygroup and its replacements stay in sync.
- **One pass builds every LOD of every model.** A single cursor per LOD walks the fixed VVD
  vertex list in body-part/model order; `geometry.lods` is still the flattened model-0 chain
  the preview and the simple QC path use.
- **Verified by recompile:** `hospital_bed` comes back with 900/618/409 triangles at
  distances 0/25/50. `checkpoint_door_01` keeps both parts and their LODs on recompile
  (3260/1506 for the door, 556/556 for the crossbar, and the empty value stays `blank`).
- **Shadow LODs** (negative switch distance) are skipped and reported. Remaining gaps are
  flexes, external `.ani`, sectioned clips and multi-blend sequences.
- **Skill docs updated** for `$lod`/`replacemodel` and the new round-trip evidence.
- **Tool count: 230.** Tests: 192 files, 1684 passed, 33 skipped.

## 0.0.160-alpha - 2026-11-21

- **`decompile_model` writes every bodygroup alternative.** `parseModelGeometry` now exposes
  `bodyParts`, with each body part's models and their LOD 0 meshes, while `meshes` and `lods`
  keep their previous meaning (model 0). The decompiler writes one SMD per alternative and a
  `$bodygroup` block per body part; an empty alternative becomes `blank`, so later value
  indices stay aligned. A single part with a single model still uses `$body "Body"`.
- **Verified by recompile:** `brokenglass_piece` has 3 alternatives of 12 triangles and 24
  vertices each and comes back as 3 models with the same counts. `checkpoint_door_01` has two
  parts; its second part's empty first value and crossbar second value survive as
  `blank` + `studio`, and the recompiled model has 2 parts and 3 models.
- **The VTX reader now walks every `vtxModel_t`,** not just model 0. A per-model helper keeps
  the strip parsing shared, and the MDL `vertexindex` byte offsets confirm that one cursor can
  walk all alternatives in body-part order.
- **Known scope:** LOD 0 only. LOD replacements, external `.ani` and sectioned clips,
  multi-blend sequences and flexes are still listed as gaps in `warnings`.
- **Skill docs updated** for `$bodygroup`, `blank` values and the recompile evidence.
- **Tool count: 230.** Tests: 192 files, 1681 passed, 33 skipped.

## 0.0.159-alpha - 2026-11-21

- **`decompile_model` writes skin families.** A model with more than one skin gets a
  `$texturegroup "skinfamilies"` block built from the MDL's skin table, with each material
  reduced to the bare name the compiler matches under `$cdmaterials`.
- **Verified by recompile:** `arcade_button` (3 families, 3 references) decompiles and
  recompiles to the same skin table. `small_cabinet_firstaid` also writes its four source
  columns; the compiler keeps the rows and remaps any name it cannot place, which is the
  compiler's decision rather than something the decompiler guesses around.
- **Skin families and bodygroups are no longer lumped together in `warnings`:** the remaining
  gap is flexes and bodygroup alternatives, and the QC comment says so.
- **Skill docs updated** for `$texturegroup` and the recompile evidence.
- **Tool count: 230.** Tests: 192 files, 1678 passed, 33 skipped.

## 0.0.158-alpha - 2026-11-21

- **`decompile_model` writes attachments and custom hitboxes.** Attachment records become
  `$attachment "name" "bone" x y z rotate <pitch> <yaw> <roll>`; L4D2's QC parser composes
  those three numbers as `Rz(yaw) * Ry(pitch) * Rx(roll)`, not in SMD order, so the writer
  reorders the decomposed matrix. Hitbox sets become `$hboxset`/`$hbox` lines. A set that
  studiomdl auto-generated (`STUDIOHDR_FLAGS_AUTOGENERATED_HITBOX`) is left out with a
  warning, because the next compile rebuilds it from the mesh.
- **Verified by recompile:** `smoker` decompiles to 4 attachments and 17 hitboxes; the
  recompiled model returns the same names, bones and positions, and the same hitbox group and
  bounds. Attachments that name the illumination point are skipped because `$illumposition`
  already writes it.
- **Fixed quaternion-to-Euler order.** The helper returned pitch/yaw/roll in a layout that
  lost a pure X rotation; it now returns the SMD `roll pitch yaw` order and handles the
  pitch=±90° gimbal case, so `RAWROT`/`RAWROT2` clips and the bind-pose skeleton keep all
  three axes.
- **Skill docs updated** for attachments, custom hitboxes and the new round-trip evidence.
- **Tool count: 230.** Tests: 192 files, 1676 passed, 33 skipped.

## 0.0.157-alpha - 2026-11-21

- **`decompile_model` decodes animations stored in the `.mdl`.** Each decodable sequence now
  becomes its own SMD (`time <frame>` blocks) and a `$sequence ... fps <fps> [activity]
  [loop]` line, so a decompiled prop keeps its spin or door swing. Raw 48/64-bit quaternions,
  raw 48-bit positions and the RLE position/rotation streams are handled, including the
  engine's rule that a frame past a block's stored values reuses its last one. The position
  value pointer follows the rotation one, so its offsets are based six bytes later when both
  channels are animated; stream-coverage checks on `v_bat` confirmed that base.
- **Skipped clips are named, not faked.** External `.ani` blocks, the sectioned fast-lookup
  layout, and multi-blend sequences are reported in `skippedSequences` with a reason. A
  sequence whose track list starts with the 255 terminator is decoded as the bind pose, which
  is what the engine plays. The one-frame `$sequence "idle"` fallback is written only when no
  real sequence can be decoded.
- **Verified by round-trip:** `l4d_gift`'s 31-frame `spin` recompiles with all 31 frames and
  the looping flag; `small_cabinet`'s 18-frame `open` moves its two doors to opposite sides of
  the cabinet; `cara_84sedan`'s one-frame idle and `v_bat`'s 3-wide `aims` blend behave as
  described (the blend is skipped with its reason).
- **Known scope:** LOD 0 and model 0 of each body part only. Flexes, hitboxes, attachments,
  bodygroup alternatives and skin families are not extracted; the tool returns those gaps in
  `warnings` instead of an unmarked, incomplete QC.
- **Skill docs updated** for animation decoding in `decompile_model`.
- **Tool count: 230.** Tests: 190 files, 1668 passed, 33 skipped.

## 0.0.156-alpha - 2026-11-21

- **New tool `decompile_model`.** It turns a compiled `.mdl` back into a QC, a reference SMD
  and a collision SMD. The reference mesh uses the model's real triangles, materials, UVs and
  VVD bone weights; the skeleton is the bind pose; the static-prop axis swap is applied so a
  recompile keeps the source orientation. The QC carries `$modelname`, a safe
  `<name>_decompiled.mdl` target by default, `$body`, `$cdmaterials`, `$surfaceprop`,
  `$staticprop`, eye/illumination points, `$collisionmodel` with `$concave` when needed, and a
  one-frame `$sequence "idle"` so studiomdl accepts the reference mesh.
- **Verified by round-trip:** `cara_84sedan` decompiled to 5,515 reference triangles and 634
  collision triangles, recompiled with the game's studiomdl; the recompiled hull is within 8
  units of the source on every axis.
- **Known scope:** LOD 0 and model 0 of each body part only. Animations, flexes, hitboxes,
  attachments, bodygroup alternatives and skin families are not extracted; the tool returns
  those gaps in `warnings` instead of an unmarked, incomplete QC.
- **Skill and parity docs updated** for `decompile_model`, the 230-tool catalogue, the model
  authoring workflow and the Hammer comparison.
- **Tool count: 230.** Tests: 189 files, 1657 passed, 33 skipped.

## 0.0.155-alpha - 2026-11-21

- **New tool `read_model_collision`.** It reads a model's `.phy` and reports its solids,
  convex pieces, triangles, vertices, `prop_data` block (name, mass, surfaceprop), and whether
  the `.phy` checksum still matches the `.mdl`. This is the shape audit `read_static_props`
  cannot do: more than one convex piece per solid requires `$concave`, or studiomdl keeps the
  first piece and the rest is walk-through. Takes an engine model path (`props_vehicles/
  cara_84sedan.mdl`) or a local `.mdl`/`.phy`. Verified: car 16 pieces / 634 triangles,
  hospital bed 5 / 200, shelf 1 / 12; all checksums match.
- **Skill documentation updated** for `read_model_collision`, the LOD/compiled-view
  capabilities, and model-authoring physics. The tool catalogue now states 229 tools.
- **Tool count: 229.** Tests: 188 files, 1655 passed, 33 skipped.

## 0.0.154-alpha - 2026-11-21

- **`render_bsp_view` selects model LODs by distance.** The VTX reader now parses every LOD
  and its switch distance; a prop picks the LOD the engine would for its distance to the
  camera. `c1m1_hotel` has 25 multi-LOD prop models. Examples: `hospital_bed` 900/618/409
  triangles at switch points 0/25/50, `shelves_metal1` 1194/811/325 at 0/30/70. The lobby
  render dropped from 57,626 to 55,622 triangles; the output reports `propLodCounts`.
- **VTX topology fields are auto-detected.** Both the L4D2 layout (with topology) and the
  older layout are parsed and the internally consistent one wins, rather than trusting the
  MDL version. Two real bugs were fixed on the way: strip flags are at `+18`, not `+26` (the
  old offset read zero and every tristrip was drawn as a triangle list), and a LOD's
  `meshOffset` is relative to the LOD entry, not the LOD array start.
- **There is no fixed three-language rule.** `src/README.md` now says languages are chosen
  by fit; the existing TypeScript/Python/PowerShell split is current practice, not a limit.
- **Tool count: 228.** Tests: 187 files, 1650 passed, 33 skipped.

## 0.0.153-alpha - 2026-11-21

- **VVD LOD-0 fixups are applied when reading model geometry.** The VTX's `meshVertexID`
  indexes the fixed vertex list, not raw VVD order; 3 of `c1m1_hotel`'s 188 prop models have
  fixups and were drawing connected but wrong triangles. Verified: fixed index 345 on
  `shelves_metal1` is raw vertex 569, as the fixup table says.
- **VTX fallback order** is now `.dx11/.dx90/.dx80/.sw/.vtx`, retrying the next candidate when
  the checksum belongs to another build instead of refusing the model.
- **Static props use `m_LightingOrigin`** when `HAS_LIGHTING_ORIGIN` (0x02) is set, instead of
  sampling the ambient cube at the prop's own origin (37 of 1,748 in `c1m1_hotel`).
- **QC command catalogue** gained the commands a decompiled QC carries (`$upaxis`,
  `$constantdirectionallight`, `$ambientboost`, `$noforcedfade`, `$includemodel`,
  `$jointsurfaceprop`, `$jointcontents`, `$controller`, `$screenalign`, `$bodygrouppreset`,
  `$shadowlod`, `$declareanimation`, `$declaresequence`, `$collisionmodel`, and others), so a
  real decompiled QC no longer warns about them.
- Study notes in `.develop-diary/04-log/2026-11-21-crowbar-study.md`. Crowbar is CC BY-SA 3.0
  and was read as a reference only; no Crowbar code was copied.
- **Tool count: 228.** Tests: 187 files, 1650 passed, 33 skipped.

## 0.0.152-alpha - 2026-11-21

- **Water is drawn as a blended surface.** `liquids/water*`, `sewer_slime` and toxin
  materials become liquid faces with a Fresnel-style alpha; the rasteriser draws all opaque
  faces first, then blends water far-to-near without writing depth, so the bed stays visible.
  Verified on `c2m1_highway` from its first player start: water faces drawn, road and banks
  visible through them.
- **Distance fog from `env_fog_controller`.** The renderer picks the controller named by the
  `fog_volume` containing the camera (smallest box wins) and falls back to the nearest enabled
  controller; fog is linear between `fogstart` and `fogend`, scaled by `fogmaxdensity`.
  Verified on `c1m1_hotel` (`fog_topfloors`, 1..2500) and `c2m1_highway` (`fog_master`).
- **VTF alpha and material cutouts.** The native decoder now returns per-pixel alpha for
  DXT1/DXT3/DXT5 and BGRA/RGBA/ABGR; materials with `$alphatest`/`$translucent` are alpha-tested
  per pixel. This fixed outdoor foliage cards, which had drawn as opaque black rectangles.
- **One MDL material directory applies to every material.** `urban_trees_dryleaves01` has two
  materials and one directory entry; without sharing it the bark material fell back to white.
- **Tool count: 228.** Tests: 187 files, 1647 passed, 33 skipped.

## 0.0.151-alpha - 2026-11-21

- **`render_bsp_view` draws static props.** It reads the `sprp` game lump (L4D2 version 9,
  72-byte records), loads each prop's MDL/VVD/VTX from the game's VPKs, applies origin,
  QAngle rotation, scale and skin, and draws LOD 0 with the model's own materials. Props are
  culled by distance and bounding sphere against the camera and by a triangle budget.
  Verified on `c1m1_hotel`: 1,748 props, all 188 distinct models parsed (32 multi-mesh),
  54 props and 57,626 triangles from a lobby camera.
- **Props are lit by the baked ambient cube.** `readAmbientLighting` reads
  `LEAF_AMBIENT_INDEX` and the HDR `LEAF_AMBIENT_LIGHTING` grid, finds the leaf containing the
  prop, and blends its six faces toward each triangle's normal. L4D2 stores 28-byte records
  (six `ColorRGBExp32` faces plus position); the HL2 388-byte 4×4 form is also read. Verified:
  `c1m1_hotel` has 7,053 leaves and 24,541 HDR samples; its LDR ambient lump is all zero.
- **Tool count: 228.** Tests: 185 files, 1643 passed, 33 skipped.

## 0.0.150-alpha - 2026-11-21

- **`render_bsp_view` textures the compiled faces.** It opens the game's `pak01_dir.vpk`
  directly, resolves each BSP material's VMT `$basetexture`, decodes the VTF's first mip
  (DXT1/DXT5/BGRA8888/BGR888 and the RGB layouts) and samples it per pixel. Texture UVs come
  from the BSP texture vectors and are clipped with the lightmap UVs; the result is
  `texture × lightmap`, with the material/lightmap average as fallback. Verified on
  `c1m1_hotel`: 9,116 textured faces, 8,828 per-pixel lightmapped faces.
- The native VTF decoder lives in `src/textures/typescript/formats/vtfdecode.ts`; no VTFCmd.
- **Tool count: 228.** Tests: 182 files, 1636 passed, 33 skipped.

## 0.0.149-alpha - 2026-11-21

- **Per-pixel lightmap sampling in `render_bsp_view`.** The rasteriser interpolates
  perspective-correct lightmap UVs across the polygon and samples the face grid bilinearly;
  a face cut by the near plane keeps its UVs. Corner colours remain as a fallback for a face
  without a readable grid, and the face average/material colour is the last resort.
- **Both lightmap formats are four bytes per luxel.** LDR is RGB+alpha and HDR is RGBE in
  L4D2; the first three bytes are visible RGB. The LDR reader had assumed three and produced
  shifted/garbage samples on a vrad-lit test room. Verified: a smoothly lit wall/floor/ceiling
  gradient; `c1m1_hotel` has 8,828 per-pixel lightmapped faces.
- **Tool count: 228.** Tests: 182 files, 1636 passed, 33 skipped.

## 0.0.148-alpha - 2026-11-21

- **`render_bsp_view` interpolates the lightmap, not just its average.** Each face corner
  samples the baked grid at its texture-space position; `SceneFace`/`DisplayFace` carry
  per-corner colours and the scanline filler interpolates them. Faces without a readable
  grid still use the average/material fallback. Verified on `c1m1_hotel`: 8,829 faces with
  HDR averages, 8,828 with per-corner gradients; a vrad-lit test room renders a smooth
  wall/floor/ceiling gradient.
- **Tool count: 228.** Tests: 182 files, 1636 passed, 33 skipped.

## 0.0.147-alpha - 2026-11-21

- **`render_bsp_view` renders the compiled map.** It reconstructs face loops from
  FACES/FACES_HDR, SURFEDGES, EDGES and VERTEXES, takes each face's colour from the baked
  lightmap average (LDR or HDR), and renders with the existing Source-camera rasteriser. No
  textures, props, fog or particles: form, occlusion and baked light. Verified on
  `c1m1_hotel`: 10,840 faces, 8,829 with HDR averages, and polygon areas match the BSP's own
  face area to within 1% on the sampled faces.
- **The scene face picked up optional baked `colour`/`shade`.** A VMF scene still uses the
  material hash and fixed light; a BSP scene supplies the lightmap average and sets shade 1.
- **Tool count: 228.** Tests: 182 files, 1636 passed, 33 skipped.

## 0.0.146-alpha - 2026-11-21

- **`read_bsp_lightmaps` reads the baked luxels, not just the budget.** LDR is three bytes
  per luxel; LDR maps are read from FACES, HDR from FACES_HDR and the four-byte HDR records.
  Verified on `c1m1_hotel`: the HDR lump is 8,770,812 bytes; face 0 averages 122/154/175 and
  its 21x5 lightmap writes as a PNG.
- **`read_bsp_vis` decodes the PVS.** Reads the `dvis_t` offset table and the fixed
  `ceil(clusters/8)`-byte vector per cluster, and lists one cluster's visible set. Verified on
  `c1m1_hotel`: 1,812 clusters, 227-byte vectors.
- **`read_bsp_overlays` reads the compiled 352-byte `doverlay_t`.** It lists faces, texinfo,
  resolved material, U/V ranges, four UV points, origin and basis normal. Verified: a
  `c1m1_hotel` record resolves to `decals/blood7`; a one-overlay test map resolves to
  `decals/blood1` with four faces and a +Z normal.
- **`read_lightmap_budget` accepts the HDR FACES lump**, so the budget and the samples agree
  on HDR-only maps.
- **Tool count: 227.** Tests: 180 files, 1634 passed, 33 skipped.

## 0.0.145-alpha - 2026-11-21

- **`run_input` sends a real key to a window.** Focuses with `SetForegroundWindow` /
  `SwitchToThisWindow` / `AttachThreadInput`, sends virtual-key down/up with `keybd_event`, and
  reports `focused` plus the `foreground` handle. That report is the point: a silent "sent"
  was the failure mode. Notepad stayed unfocused here, but the game window reported
  `focused: true`; ten synthetic `E` presses still left the rifle in the world, so Source's
  raw-input path ignored `keybd_event`. The game `E` pickup is still manual.
- **Density has a precise answer.** On stock `c1m1_hotel` copies,
  `ConfigurableWeaponDensity 0` left 0 `weapon_spawn` at 30 s and `100` left 6; specific
  `weapon_ammo_spawn` (1) and `weapon_first_aid_kit_spawn` (9) did not change. Density controls
  `weapon_spawn`, not the specific `weapon_*_spawn` points.
- **Tool count: 224.** Tests: 177 files, 1631 passed, 33 skipped.

## 0.0.144-alpha - 2026-11-21

- **Behaviour, not just presence.** `write_entity_probe` can attach its echo to a natural
  output (`event: "OnEndFollow"`), so the intro camera is proven to take the view and release
  it. On the test map the event fired at 21.0 s after `holdSeconds: 8`.
- **Item spawners produce items.** `write_class_probe` writes a VScript think that counts live
  entities by classname and optionally prints their origins. A `weapon_rifle_spawn` with
  `Must Exist` (spawnflags 2) produced `weapon_rifle 1`. `write_saferoom_stock` now accepts
  `keyvalues`, including that flag. Saferoom medkit/pills/ammo still counted 0 in the
  flow-less test map: the team starts stocked and density is a probability, not a count.
- **Rescue closet nav, proven at runtime.** `write_nav_attribute_region` writes
  `func_nav_attribute_region` with the L4D2 bits (RESCUE_CLOSET 65536, CHECKPOINT 2048, ...);
  `write_nav_probe` samples the live mesh with `TerrorNavArea.HasSpawnAttributes`. The rescue
  area reported `HAS` at 23.5 s. The nav text dump written during generation still said 0,
  because the region applies when the entity spawns.
- **Borders: the Director obeys them.** In a two-room map the no-border control spawned 30
  infected, all at x<-96. A border at x=-100 spawned 1 at x=-39 (the allowed side), and a
  border at x=120 spawned 0 because the entire nav area was behind the plane. The count drop is
  the smaller allowed area, not a failure. On a stock `c1m1_hotel` copy,
  `ConfigurableWeaponDensity 0` left 0 `weapon_spawn` at 30 s and `100` left 6; specific
  `weapon_ammo_spawn` (1) and `weapon_first_aid_kit_spawn` (9) were unchanged, matching the
  wiki's split between configurable and specific spawners.
- **Pickup and rescue interaction remain manual.** A `weapon_first_aid_kit` and a
  `weapon_rifle`, each with an `OnPlayerPickup` echo, a VScript teleport onto the item and a
  PowerShell `SendKeys('e')` produced no pickup event; the rifle stayed in the world. The
  medkit's base lacks `OnPlayerPickup`; the rifle has it and still needs a real `E` press. A
  real rescue needs a dead survivor and a living one opening the closet. The entity and the
  RESCUE_CLOSET nav bit are verified; the interaction is not.
- **Tool count: 223.** Tests: 176 files, 1630 passed, 33 skipped.

## 0.0.143-alpha - 2026-11-21

- **A runtime oracle for entity wiring.** `write_entity_probe` adds an `OnUser1` echo to every
  entity with a given targetname and a `logic_auto` that fires each probe on `OnMapSpawn`. It
  returns the `markers` for `run_map_test`; a missing echo is a real absence in the running
  map, not a write failure. The entity primitives stay reachable: the tool is a shortcut over
  `write_point_entity` and the `edit_vmf` output writer.
- **Simultaneous markers.** `run_map_test` now has `markerOrder: "any"`: the default moves a
  cursor forward for a sequence, while `any` searches each marker independently in the whole
  log. Several `OnMapSpawn` outputs land in one burst, and a cursor would hide all but the
  first. Marker patterns from `write_entity_probe` use a boundary so `..._camera` cannot be
  satisfied by `..._camera_timer`.
- **Nameable saferoom stock and camera wiring.** `write_saferoom_stock` accepts a `targetname`
  prefix (`stock_medkit`, ...) and returns `targetnames`; `write_intro_camera` names its
  `logic_auto` `<camera>_auto`. Both are probeable at runtime.
- **Verified end to end.** vbsp++ compiled a sealed test room with a rifle spawner, saferoom
  medkit/pills/ammo, an intro camera with its auto/timer, a rescue point and an infected
  border; all nine probes matched at 11.2 s. A `weapon_pistol_spawn` was gone by the time a
  later probe fired — the Director removes it when survivors already carry pistols.
- **Tool count: 220.** Tests: 173 files, 1619 passed, 33 skipped.

## 0.0.142-alpha - 2026-11-21

- **The newest viewer that actually works.** `run_hlmv` prefers HLMV++ and probes it for
  4.5 s. The current L4D2 HLMV++ build loads a model and then crashes with `0xc0000005`
  (fault offset `0x64616564`) on this machine; the tool detects that, launches stock HLMV,
  and reports `viewer: "hlmv"` plus `fallbackReason`. On a machine where HLMV++ survives,
  `viewer` is `"hlmv++"`. Older HLMV++ L4D2 builds and Windows 7/8 compatibility layers were
  tried and did not help; the evidence is in
  `skill/l4d2-hsmcp/troubleshooting/hlmv-screenshot.md`.
- **StudioMDL++ is the default model compiler.** `run_studiomdl` uses
  `studiomdl++.exe` from Tools++ when it is installed, falls back to stock `studiomdl.exe`,
  and reports `compiler` in the result so a build never hides which chain ran. The brush
  compile test asserts the field.
- **Tool count: 219.** Tests: 172 files, 1612 passed, 33 skipped.

## 0.0.141-alpha - 2026-11-21

- **HLMV opens stock models instead of the red ERROR card.** HLMV cannot load a model from a
  VPK unless the model's directory exists loose; `run_hlmv` now creates that empty directory
  tree before launching. Verified on `models/props_doors/checkpoint_door_02.mdl`: the model
  loads and the UI is captured. The 3D viewport is still black in this desktop capture, so
  `preview_model` remains the rendered fallback; the load itself is no longer an error.
- **Tool count: 219.** Tests: 172 files, 1599 passed, 33 skipped.

## 0.0.140-alpha - 2026-11-21

- **Gameplay wiring has its missing entities.** `write_item_spawns` places the L4D2
  `weapon_*_spawn` classes, with count/skin and a classname override for a spawner the enum
  does not list. `write_saferoom_stock` lays a medkit/pills/ammo/pistol row as item spawners.
  `write_intro_camera` writes a `point_viewcontrol` and a `logic_auto` that enables it
  OnMapSpawn, with an optional `logic_timer` disable. `write_rescue_closet` writes the rescue
  point and ordered survivor positions; `write_zombie_border` marks where infected spawning
  stops. Each is a shortcut over the point-entity primitive.
- **Tool count: 219.** Tests: 172 files, 1599 passed, 33 skipped.

## 0.0.139-alpha - 2026-11-21

- **The files the toolkit writes can be read back as data.** `read_addoninfo` exposes the
  manifest fields and the AI credit; `read_localization` detects UTF-16LE/UTF-8 and returns
  the token table and duplicates; `read_workshop_vdf` returns the build fields (with VDF
  backslash escaping undone); `read_mission_poster` reads the poster block;
  `read_detail_sprites` lists detail types, density and groups.
- **Tool count: 214.** Tests: 171 files, 1594 passed, 33 skipped.

## 0.0.138-alpha - 2026-11-21

- **The addon loop is now one folder plus one install.** `write_addon_scaffold` creates the
  addoninfo (with `addonAICredit`) and a `mapspawn_addon.nut` starter; `install_addon` copies a
  finished VPK or staging folder into `left4dead2/addons`, refusing an existing destination
  unless told to replace it.
- **Poster, detail sprites and particles.** `write_mission_poster` sets a mission's `poster`
  block, including a widescreen variant, without losing the modes. `write_detail_sprites`
  appends a named `detail.vbsp` type with its sprite rectangle, size, amount and alpha.
  `check_particle` reads a PCF, resolves child names to systems and checks renderer materials
  under supplied roots.
- **Tool count: 209.** Tests: 170 files, 1592 passed, 33 skipped.

## 0.0.137-alpha - 2026-11-21

- **Five more entity families, all as shortcuts over the primitives.** `write_prop` covers
  `prop_static`/`prop_dynamic`/`prop_physics` with model, angles, skin and solid, and checks
  the model with `read_model_info` when available. `write_physics_constraint` writes hinge,
  length, ballsocket, slide or ragdoll between two names. `write_ladder` writes the
  `func_ladder` brush plus the `func_useableladder` point L4D2's AI uses. `write_scene` writes
  a `logic_choreographed_scene` with its `.vcd` and targets. `write_ambient_generic` writes a
  sound emitter with its soundscript name, volume and radius.
- **The tool-factory rule is now explicit in three places.** `CONTRIBUTING.md` section 4,
  the top of `SKILL.md`, and `references/tools/primitives.md`: we build tools for making
  parts, not a fixed parts catalogue; a preset that is the only path is a defect.
- **Tool count: 204.** Tests: 169 files, 1589 passed, 33 skipped.

## 0.0.136-alpha - 2026-11-21

- **QC gained the blocks a real model needs.** `write_qc` writes `$bodygroup` alternatives,
  `$lod`/`$shadowlod` with `replacemodel`, `$hboxset`/`$hbox` sets, and
  `$bbox`/`$cbox`/`$illumposition`/`$eyeposition`. A bodygroup option that is both studio and
  blank, or a non-positive LOD distance, is refused rather than written.
- **`check_model` validates before and after the compiler.** A QC is parsed through its
  include tree and checked for `$modelname`, geometry (`$body`/`$bodygroup`/`$model`),
  `$cdmaterials`, diagnostics, bodygroups, LODs, hitbox sets and attachments; an MDL is read
  through `read_model_info` for sequences, skins, hitboxes and bounds. It does not compile;
  `run_studiomdl` is the compiler.
- **Tool count: 199.** Tests: 168 files, 1584 passed, 33 skipped.

## 0.0.135-alpha - 2026-11-21

- **The entity layer has universal primitives, not a closed menu.** `write_brush_entity`
  takes any classname, a box volume, arbitrary keyvalues and outputs; `write_point_entity`
  does the same for a point class at an origin. The trigger/mover/logic builders are
  shortcuts over this path, and a class with no named builder is still one call away.
  This is the design rule in `references/tools/primitives.md`: every capability must be
  reachable through a general operation, and deleting a convenience tool must not remove it.
- **Tool count: 198.** Tests: 167 files, 1580 passed, 33 skipped.

## 0.0.134-alpha - 2026-11-21

- **UI materials and cubemap layout.** `write_loading_screen` turns a PNG into the VTF and
  `UnlitGeneric` VMT a campaign poster or map thumbnail needs, deriving `$basetexture` from
  the path under `materials/`; `write_cubemap_grid` lays `env_cubemap` samples on a regular
  grid inside a bounds box (128-sample cap).
- **`write_addoninfo` writes the manifest without packing.** It carries the appid, title,
  author, version, tag and `addonAICredit`, and parses the result back as KeyValues.
- **`check_vmt` and `check_sound` validate the files before a pack.** The VMT check names an
  unknown shader, a missing `$basetexture`, a filesystem path or `.vtf` in the texture name,
  non-numeric compile flags, duplicate keys and, with material roots, missing textures. The
  sound check reports a WAV that is not 16-bit PCM at 22050/44100 and every soundscript wave
  that is absent.
- **Tool count: 196.** Tests: 167 files, 1578 passed, 33 skipped.

## 0.0.133-alpha - 2026-11-21

- **Every packed addon carries AI provenance.** `run_vpk_pack` appends
  `"addonAICredit" "Created by AI via L4D2-HSMCP <version>"` to `addoninfo.txt` by default;
  the version is read from the toolkit's `package.json`, so it moves with the build. The same
  key is asked for in the skill when a manifest is written by hand, and `validate_addon`
  reports its absence as information.
- **Triggers, movers and logic have guided builders.** `write_trigger` writes the brush volume
  and the class-specific keys (`wait`, `damage`/`damagetype`, `speed`/`pushdir`, `gravity`) and
  refuses a teleport or look trigger with no `target`; `write_mover` writes
  `func_movelinear`, `func_rotating` or `func_tracktrain` with the origin at the volume centre
  and refuses a tracktrain with no path; `write_logic` writes the point class and its
  `connections`, with `RefireTime`, `InitialValue`, `startvalue`/`max` defaults. L4D2 has no
  `func_pendulum`, so the mover enum does not offer one.
- **Compiled:** a sealed room with a `trigger_multiple`, a `func_movelinear` and a
  `logic_relay` reaches vbsp with no leak and all three classes in the entity lump.
- **Tool count: 191.** Tests: 166 files, 1572 passed, 33 skipped.

## 0.0.132-alpha - 2026-11-21

- **Shipping an addon has an offline path.** Four tools close the gap between a working
  staging folder and a Workshop build. `write_content_manifest` adds or removes an entry in
  the particle, soundscript or soundscape manifest the engine actually reads; a file that is
  not listed is never loaded, which is the usual reason a custom asset ships silent. It
  normalizes paths, skips duplicates case-insensitively, preserves comments and writes the
  stock `soundscaples_manifest` spelling for a new soundscape manifest.
- **`write_localization` writes and updates `lang`/`Tokens` files.** Closecaption is
  UTF-16LE with a BOM; an existing file keeps its encoding, a new one defaults to UTF-16LE,
  and existing tokens are updated in place with the rest of the file left alone.
- **`write_workshop_vdf` prepares the SteamCMD build file** with appid 550, content folder,
  preview, visibility, title, description and change note. Uploading remains a Steam action;
  the file and paths do not.
- **`validate_addon` checks the folder before it is packed.** It parses `addoninfo.txt`,
  reads every `.nut` as Squirrel, follows the three manifests and warns about referenced files
  that are absent (they may be stock), and warns when closecaption is not UTF-16LE.
- **Tool count: 188.** Tests: 165 files, 1561 passed, 33 skipped.

## 0.0.131-alpha - 2026-11-21

- **A local VScript addon test: bots carry pills and adrenaline but cannot use them above 20 HP.**
  The addon is test content and is not part of this repository. A `mapspawn_addon` starts a
  `logic_script` think function. When a bot brings pain pills or adrenaline into its hands
  while total health (permanent plus temporary) is at least 20, the poller switches it to
  another carried weapon; the item stays in the inventory, so the bot can carry it or give it
  to a teammate. Below 20 the addon does nothing and the bot is free to use it. This replaced
  an earlier hidden-inventory prototype that removed the item; the request was to let the bot
  keep it. Verified on `c1m1_hotel`: three bots at 30 HP were switched to the pistol and still
  carried all three pills; at 10 HP there were no lock lines and no `pills_used` above 20.
- **Medkits are deliberately out of scope.** Bots use them exactly as vanilla; the request was
  pills and adrenaline. The "they use medkits in the safe room" observation was vanilla
  behaviour, not a failure of the pill rule.
- **The addon exposed a real VScript-checker mistake.** `read_vscript` said event hooks need
  a `logic_script`, even in `mapspawn_addon.nut`, which the engine loads as a global script.
  The message now distinguishes the four global addon scripts from files that need a loader,
  and the addon page records the harder half: an `IncludeScript` from `mapspawn_addon` does
  **not** register `OnGameEvent_*` hooks; they must live in the file the `logic_script` loads.
- **New skill page `references/scripting/addons.md`** covers pure VScript addons, the think
  runner, hook loaders, item control and probe testing with `run_map_test` and `scriptsDir`.
- **`run_vpk_pack` can install what it packs.** `install: true` copies the finished archive
  into the game's `left4dead2/addons`; the entry check now compares names case-insensitively,
  because vpk.exe lowercases `README.md` to `readme.md` and the old check called it missing.
- **Tool count: 184.** Tests: 164 files, 1553 passed, 33 skipped.

## 0.0.130-alpha - 2026-11-21

- **Campaign wiring is built, not just checked.** Six tools close the gap between a
  compile-clean map and a campaign the engine can walk. `write_safe_room` places a
  `prop_door_rotating_checkpoint` on its hinge through `place_door`, an `info_player_start`,
  four ordered `info_survivor_position`s and a director. `write_changelevel` writes the
  `info_changelevel` **brush volume** (an entity with no solids compiles to nothing) and its
  `info_landmark`, distinguishing departure from the arrival volume that stock chapters carry
  with `spawnflags 2`. `write_finale_setup` encodes L4D2's type set -- 0 standard, 1 gauntlet,
  2 custom, 4 scavenge, no 3 -- and refuses a custom finale with no script. `write_spawn_points`
  covers player, survivor, zombie and rescue spawns; `write_map_parameters` writes only the
  density keys chosen, under the FGD's names.
- **`check_campaign_wiring` follows the chain across files.** Given maps in chapter order it
  requires each non-final chapter's changelevel to name the next, compares the landmark pair,
  expects the arrival volume in the destination, checks the checkpoint doors by the names the
  engine looks up, and holds the last chapter to its mode's finale contract. It reads VMF and
  BSP, and on the test campaign it reports no errors.
- **One L4D2 fact corrected in the tools: there is no stock `trigger_escape`.** All 26 stock
  campaign BSPs ship zero of them; escaping is the finale's state machine and the nav FINALE
  areas. The builder does not write the legacy entity.
- **Verified by vbsp.** A sealed room with a departure changelevel, zombie spawn and gauntlet
  finale emits `info_player_start`, `info_zombie_spawn`, `info_changelevel`, `info_landmark`
  and `trigger_finale` in the entity lump. The safe-room builder needs the game's model hull
  and is exercised on this machine.
- **Tool count: 184.** Tests: 164 files, 1552 passed, 33 skipped.

## 0.0.129-alpha - 2026-11-21

- **World dressing has builders, not just `edit_vmf`.** Five tools encode the rules the
  compiler does not enforce. `write_light` writes a `light`, `light_environment`,
  `light_dynamic`, `env_sun` or `shadow_control`; its `_light`/`_ambient` are the four-number
  colour-plus-brightness form, and the environment gets angles and a pitch. `write_postprocess`
  wires an `env_tonemap_controller` through a `logic_auto` because the controller has no
  setting keyvalues at all, and writes `env_fade`, `env_shake` or `color_correction`.
  `write_decal` places `infodecal` on a surface, `write_rope` writes the linked
  `move_rope`/`keyframe_rope` pair, and `write_sprite` writes a sprite or a beam/laser with
  the `info_target`s those entities need to point at. Every builder reads its entity back and
  checks key names against the installed FGD when the sidecar is there.
- **L4D2 spells it `color_correction`.** The class is missing under the `colorcorrection`
  name other Source games use; the builder writes the game's own spelling and warns when the
  `.raw` file is absent or is not a `.raw`.
- **All five compile.** The sealed-room case in `tools-compile.test.ts` writes every entity
  and requires vbsp to emit `light`, `light_environment`, `env_tonemap_controller`,
  `logic_auto`, `infodecal`, `move_rope`, `keyframe_rope`, `env_beam` and `info_target` in the
  entity lump. The unit file reads each one back, including three separate `OnMapSpawn`
  outputs in a `connections` block.
- **Docs and skill pages move with the tools.** `references/mapping/world-dressing.md` states
  the rules per family; the coverage, parity and Hammer++ references name the builders.
- **Tool count: 178.** Tests: 163 files, 1532 passed, 33 skipped.

## 0.0.128-alpha - 2026-11-21

- **`check_bsp` judges the compiled file and its relationship to the source.** Every lump
  descriptor must lie inside the file and none may overlap another; the entity lump must have
  a worldspawn. With a VMF it also reports a stale compile (VMF newer than BSP), a skyname
  that differs, and entity classes present in the source but absent from the result --
  excluding the classes vbsp expands or removes (`func_instance`, `func_detail`,
  `func_group`). A truncated file is a problem, not a thrown exception. Tool 173.
- **Tool count: 173.** Tests: 162 files, 1516 passed, 33 skipped.
## 0.0.127-alpha - 2026-11-21

- **4-way displacement blends are not an L4D2 feature, and the documents now say so.** The
  check was done against the installed game, not against a wiki: 4,645 VMTs scanned, 68
  `WorldVertexTransition`, every one with two base textures; zero `$basetexture3`/`$basetexture4`
  and zero `Enable4WayBlends`. `stdshader_dx9.dll` exports `WorldTwoTextureBlend` and no
  four-way shader; `vbsp.exe` has an `alphas` block and no `alphas2`; `engine.dll` says
  "using WorldTwoTextureBlend on a non-displacement surface". `read_hammerpp` now warns that
  `Enable4WayBlends=1` has nothing to write. The last "verification gap" closes as an engine
  answer rather than a toolkit gap.
- **Tool count stays 172.** Tests: 161 files, 1512 passed, 33 skipped.
## 0.0.126-alpha - 2026-11-21

- **`review_map` runs the checklist in one call, and says what did not run.** Lint, the map's
  own rules file and organisation; when a compiled `.bsp` sits beside it, the budget report,
  lightmap and visleaf statistics and the dependency walk; `deep` adds the room segmentation
  and the longest sight lines. Each section carries its own error, so a missing sidecar or an
  uncompiled map produces "incomplete", not a stack trace or a clean verdict that hides it.
- **`compare_renders` renders the same camera against two VMFs and diffs the frames.** Changed
  pixel count and fraction, mean and maximum channel delta, the bounding box, and a difference
  image with changed pixels red. It uses the offline flat-colour renderer, so the frames are
  comparable: same camera, material hashes and geometry; textures, lightmaps and props are
  outside what it can show.
- **Tool count: 172.** Tests: 161 files, 1512 passed, 33 skipped.
## 0.0.125-alpha - 2026-11-21

- **`diff_vmf` compares what a mapper means by changed.** Brushes added, removed or changed
  (volume, bounds, materials, displacement count), entities added, removed or changed
  (keyvalues and outputs), and worldspawn keys. Matched by Hammer id, so a tool that
  regenerates ids reads as all-added/all-removed -- honest, because the ids really are
  different. A textual diff of a map is unreadable; this is the review tool a machine edit
  needed. Tool 170.
- **Tool count: 170.** Tests: 159 files, 1506 passed, 33 skipped.
## 0.0.124-alpha - 2026-11-21

- **Hotspot texturing: the last Hammer++ data format is covered.** A `.rect` file is plain
  KeyValues, not binary: an optional `output_scale`, then a `Rectangles` block with one
  `rectangle` per panel. `read_rect` and `write_rect` handle it, and `align_faces` takes
  `fitRect` to fit a face onto one rectangle instead of stretching the whole texture over it.
  Verified by the UV algebra: a 256x128 face fitted to a 32..96 / 64..128 hotspot spans
  exactly those coordinates, with scales 4 and 2. L4D2 ships no `.rect` file, so the grammar
  round-trip is the format oracle; the math is checked against the VMF axes.
- **Tool count: 169.** Tests: 158 files, 1502 passed, 33 skipped.
## 0.0.123-alpha - 2026-11-21

- **`read_bsp_faces` reads the compiled result, not the source.** Material, smoothing-group
  bitmask, lightmap footprint and texture vectors come out of FACES, TEXINFO and the texdata
  string table. It is the oracle the face tools needed: a 30-degree turn, a scale of 32 and
  group 13 are now checked against what vbsp wrote, not against what the `.vmf` asked for.
  Tool 167.
- **Terrain is compiled end to end.** A 16-cell sealed patch is subdivided to power 3,
  sculpted with seeded noise, painted to alpha 200 and sewn; the result has no seam and vbsp
  accepts it. The displacement rows stop saying `tool`.
- **Instances are expanded before vbsp.** vbsp has no `func_instance` support and exits with an
  access violation when handed one. `run_compile` now collapses them through srctools, under
  the map's own name, and falls back to a clear refusal when the sidecar is absent. Verified:
  the fragment's light is in the BSP entity lump.
- **`run_pack` writes the ZIP itself.** bspzip needs a Steam install and a VConfig setup, writes
  to a second file rather than in place, and can leave modal error dialogs; it is gone. The
  native writer appends the archive, moves lump 40 and compares every entry byte for byte.
  Verified on `c1m1_hotel`: 1720 → 1721 entries. BSP lump roundtrips (including LZMA) and
  compiled-entity add/update/remove are covered by the same offline test file.
- **Weather compiles.** A rain volume and a fog controller reach the entity lump in the sealed
  room.
- **Tool count: 167.** Tests: 156 files, 1490 passed, 33 skipped.

## 0.0.122-alpha - 2026-11-21

- **An active cordon now changes the compile, as it always claimed to.** `set_cordon` wrote the
  block and `run_compile` passed the whole file to vbsp, so a "one-room test" compiled the city.
  The compile copy is now filtered the way Hammer filters it: a brush whose bounds intersect the
  box is kept whole, a point entity by its origin, a brush entity by its brushes, and an entity
  with no origin and no brush is kept and reported. The filtered copy is compiled under the map's
  own name in a temp directory and its `.bsp`/`.lin` moved back, so `changelevel` names still
  match. `ignoreCordon: true` compiles the whole map. Proven by a control: a leaky open box
  outside the cordon leaks when ignored and is absent from the BSP when applied.
- **Five more Hammer++ rows are verified by the compiler, not by reading.** One room now also
  proves a brush rotated 30 degrees, scaled non-uniformly and mirrored; a counter assembled from
  several brushes; a two-plane (3-point) clip with four convex pieces; a hint slab; and a
  `func_areaportal` filling a sealed doorway. The last two run vbsp **and vvis**. The first
  areaportal attempt leaked because a doorway to the void is not two areas -- the test now has a
  second sealed room beyond the doorway, which is what a portal actually separates.
- **The coverage documents match the code again.** Propper++ (`brush_to_model`), the 3D-skybox
  builder, displacement sealing and the overlay compile had all been recorded as gaps after they
  were closed. `test/tools/coverage.test.ts` now fails when a Tool column names something not
  registered, when a catalogue count drifts, or when a registered tool is absent from the skill.
- **Tool count: 166.** Tests: 155 files, 1483 passed, 33 skipped.

## 0.0.121-alpha - 2026-11-21

- **The displacement leak is explained, and `seal_displacements` repairs it.** The previous entry
  left the cause open; it is not the grid. A `dispinfo` lifted verbatim out of a Hammer-written
  fixture leaks exactly the same way, so `startposition`, its winding and `triangle_tags` are
  innocent. The mechanism is stronger than "the surface moved": **vbsp takes a displaced brush
  out of the hull entirely and emits its surface separately**, so the brush's own volume is void
  and the leak trace runs through it. Measured on one room: bare, it compiles; displaced, it
  leaks; displaced plus a plain duplicate, it compiles. `seal_displacements` writes that
  duplicate -- same planes, no `dispinfo`, tool material -- and `write_displacement` takes
  `seal: true` to do both in one call. A second run recognises its own work and adds nothing.
- **Hollow, vertex edit and overlay now have the compiler's word too.** One sealed room is
  hollowed, has a top edge broadened by `move_vertices`, and receives an `info_overlay` on its
  floor; vbsp accepts the result with no leak. The displacement pair above runs in the same file,
  so the room itself is never the variable.
- **A 3D skybox is now one call.** `build_skybox` copies the selected brushes at 1/16 scale
  around the map origin, places them in a sealed `TOOLS/TOOLSSKYBOX` room chosen outside the
  playable map, and puts the single `sky_camera` at the scaled origin. It refuses a room that
  overlaps the map or leaves the world bounds, and a selection whose scaled origin lands
  inside a copied brush -- which vbsp rejects as "entity in solid volume" rather than as a
  leak. Verified by vbsp: the map plus its second sealed volume compiles with no leak.
- **Tool count: 166.** Tests: 153 files, 1469 passed, 33 skipped.

## 0.0.120-alpha - 2026-11-21

- **`auto_visgroups` fills the tree the way Hammer++'s Auto Visgroups does.** One visgroup per
  entity class and one per world-brush material, both halves written, existing groups reused so
  a second run adds nothing. A solid joins the group of its **dominant material by face area**,
  so one large wall beats four trim faces; tool textures are skipped. On the test campaign it
  builds 14 class groups and one material group over 34 solids with no warnings.
- **`clip_solids` is verified against vbsp.** A sealed room with an interior block cut in half
  compiles with no leak (`tools-compile.test.ts`, skipped where no toolchain exists).
- **Found a real defect: a displaced face stops sealing.** The same sealed room leaks the moment
  its floor (or wall) gets a `dispinfo`, and seals without it. The leak trace runs straight
  through the displaced brush. The writer's structure matches a stock map's displacement block,
  so the next step is comparing against what vbsp expects from `startposition`/`triangle_tags`
  rather than adding a test that hides it.
- **Tool count: 164.** Tests: 151 files, 1442 passed, 33 skipped.

## 0.0.119-alpha - 2026-11-21

- **`align_faces` fits to the texture's real size.** Hammer's Fit knows the VTF's dimensions;
  the offline path assumed 512 texels and warned. It now asks the sidecar for each material's
  VTF size (a 32-pixel preview decode is enough) and uses it, keyed by the material name as the
  `.vmf` stores it. A 64x64 `TOOLS/TOOLSTRIGGER` face is no longer stretched as if it were 512;
  the 512 fallback and its warning remain only for a material that cannot be read.
- **`align_faces` takes `game`** for that lookup, like the other asset-aware tools.
- **Tool count stays 164.** Tests: 151 files, 1440 passed, 33 skipped.

## 0.0.118-alpha - 2026-11-21

- **The gas can is the spawner.** `weapon_scavenge_item_spawn` is the entity the player uses;
  there is no separate `weapon_scavenge_item` (Valve's level-design docs and the AlliedMods
  plugins both say so), so the empty `FindByClassname` was never the bug. The spawner takes
  `SpawnItem`, `TurnGlowsOn`/`Off` and `glowrange`, and the test campaign's cans now carry them.
- **`jointeam Survivor` + `god` works.** The client becomes a survivor with the survivor HUD and
  the teleported can glows in front of it, roughly 40--120 units away depending on where the
  player looked when `ent_teleport` ran. A scavenge round restarts on its countdown and resets
  teams, so the `e` press has to land inside a round the client is a survivor in; the pickup
  remains unproven.
- **Tool count stays 164.** Tests: 151 files, 1439 passed, 33 skipped.

## 0.0.117-alpha - 2026-11-21

- **A killed run no longer leaves a hidden addon.** `addonsToHide` renames an archive to
  `*.off`; a run killed mid-flight skipped the restore and the campaign disappeared from the
  menu, which is scanned at startup. `run_map_test` restores every `*.vpk.off` before hiding
  anything and returns `addonsRestored`.
- **The campaign menu is reachable with synthetic input.** `PLAY CAMPAIGN` (SendInput click) ->
  `Down` into the hover flyout -> `Single Player` (Enter) -> `Right` on `CAMPAIGN` ->
  `Down` to `AddOn Campaign...` -> the list shows `HSMCP Test by NexPG` with the description
  written into `addoninfo.txt`. The last `SELECT` inside that list did not accept Enter, Space,
  `e` or a synthetic click in this build, even with the row highlighted -- a real pointer or the
  gamepad button is still needed there.
- **Scavenge:** `jointeam Survivor` + `god` puts the client on the survivors and a teleported
  can glows about 120 units away -- at the edge of the use range, which fits "the cans are too
  far". The round's countdown restarts the round and resets the team, so the test needs a
  stable round or a re-join after each restart. The pickup stays unproven.
- **Tool count stays 164.** Tests: 151 files, 1439 passed, 33 skipped.

## 0.0.116-alpha - 2026-11-21

- **FBX in-between shapes become their own flexes.** A `BlendShapeChannel` with several shapes
  used to keep only the largest-weight shape; now every shape exports, the largest keeping the
  channel name and the others taking the weight as a suffix (`Smile_25`). Source flexes are one
  control each, so an in-between is a flex an animator drives. Fixture and test added.
- **`$sequence` blocks are checked further:** `fps` must be greater than zero, and an `event`
  whose last argument is a negative frame is reported. Tests cover both.
- **Scavenge: the team can be switched.** Typing `jointeam Survivor` into the console puts the
  local client on the survivors (the HUD, the four survivors and the gas-can glow are all in
  the screenshot), and `ent_teleport` moves a can to the crosshair. The picked-up count still
  stayed 16: a scavenge round restarts on a wipe and the restart resets the team, which also
  destroys the scheduled timers. The pickup needs a stable round (or a re-join after each
  restart), and remains unproven.
- **Campaign menu:** Enter on `PLAY CAMPAIGN` does not open the mode flyout -- it is a
  pointer-only hover menu, while SendInput absolute clicks do reach the game. The exact click
  sequence is still not settled.
- **Tool count stays 164.** Tests: 151 files, 1439 passed, 33 skipped.

## 0.0.115-alpha - 2026-11-21

- **Flex normal deltas.** `gltf_to_dmx` reads a morph target's `NORMAL` accessor and the
  shared DMX writer emits `normals`/`normalsIndices` beside the positions (one entry per
  position that has a normal delta); the result carries `flexNormalDeltas`. The skinned
  morph fixture now includes a normal delta and asserts three of them. FBX shapes still carry
  positions only.
- **`run_map_test` can launch without the console.** `console: false` drops `-console` so a UI
  test's keystrokes reach the game instead of the VGUI console text field; `-condebug` still
  writes `console.log`, so markers keep working.
- **Synthetic input, measured.** `SendInput` with absolute coordinates *does* reach the game:
  a click on `PLAY CAMPAIGN` opened its flyout. `SetCursorPos` plus `mouse_event` does not move
  the game's cursor at all. Full menu navigation is still flaky -- the mode carousel and the
  flyout share screen space and a trained sequence of clicks has not been settled -- so a
  campaign start from the menu is not proven yet. A console-less scavenge run showed why no
  pickup could be tested: with `+map` the local client joins the **infected** team (the Spitter
  spawn screen and `SCORE 0 / 16` are in the screenshot), so `e` was never a survivor use key.
- **Tool count stays 164.** Tests: 151 files, 1437 passed, 33 skipped.

## 0.0.114-alpha - 2026-11-21

- **`read_qc` reads `$definebone` as a graph.** A parent no `$definebone` declares, a bone
  declared twice and a parent cycle are reported with the bone that caused them; the compiler
  only complains late and vaguely about these. `$sequence` now also checks that an `activity`
  weight is numeric and that `loop`/`snap` are used as flags, not with a value.
- **The test campaign has a scavenge goal.** `game_scavenge_progress_display`
  (`progress_display`), the gascan `model`, `spawnflags`, `disableshadows`, `glowstate`, the
  `OnItemPickedUp` output and per-can targetnames went into the VMF and the map was recompiled.
  It did not make the cans usable: after `ForceScavengeStart` the map still has only the
  `weapon_scavenge_item_spawn` entities, `ent_teleport` moves one but its `Use`/`Touch` inputs
  do not count a pickup, and a synthetic mouse click does not reach the game (its UI uses raw
  input) -- keyboard navigation does, but the campaign flyout is pointer-only.
- **Campaign-menu start is blocked on input, not on the game.** The main menu is reachable and
  keyboard-navigable (`PLAY CAMPAIGN` -> screens open with Enter), but flyouts such
  as `Quick Match / Single Player` need a real pointer. Keyboard-only automation cannot pick a
  chapter yet.
- **Tool count stays 164.** Tests: 151 files, 1437 passed, 33 skipped.

## 0.0.113-alpha - 2026-11-21

- **`run_map_test` can run commands minutes into a match.** `schedule` takes
  `{ atSeconds, command }` entries; the harness writes `hsmcp_schedule.nut`, which spawns a
  `point_servercommand` and one `logic_timer` per entry, and `script_execute`s it. A command
  cannot contain a comma, a double quote or a newline, because `AddOutput` carries it
  comma-separated -- the generator refuses instead of writing a broken timer. Verified in
  game: four entries armed, markers at 62.7 s, 78 s and 92.8 s, `scheduleArmed: 4`.
- **Survival passed the Bronze threshold.** With `director_stop 1` applied 20 s after the
  start (waves stop, the timer keeps running) the round reached `04:50.24` against a
  `07:00.00` Silver Standard -- the Bronze bar is crossed, with the caveat that the last
  4.5 minutes had no waves. Tank waves were proven separately (tank at 65 s, wipe, restart).
- **Scavenge pickup is still open, and now it is clear why.** After `ForceScavengeStart` the
  dev map has only its 16 `weapon_scavenge_item_spawn` entities; no `weapon_scavenge_item`
  exists to be used, and a player has no `UseTarget` method, while `EntFire` on the classname
  does nothing. A pickup needs a map with a real scavenge goal.
- **Tool count stays 164.** Tests: 150 files, 1435 passed, 33 skipped.

## 0.0.112-alpha - 2026-11-21

- **A written `.pcf` renders now.** The bug was the child graph: the engine reads
  `children` as `DmeParticleChild` wrappers carrying `name` and a `child` element reference,
  while `Particle.export` wrote the system elements themselves. Such a file registers (no
  `unknown particle system`) and draws nothing. `write_particle` rebuilds every `children`
  array as wrappers and returns `childWrappers`. Proven in game: a stock `fire_01l4d.pcf`
  copied through `source`, shipped in an addon whose manifest excludes the stock file, drew
  fire from five `info_particle_system` entities -- the same run was empty before the fix.
- **Renamed copies render too.** `renames` and the wrapper fix together produce a system that
  draws; the earlier "registers but does not draw" report was this bug.
- **Stock survival maps start with a direct call.** `EntFire("director", ...)` only works on a
  map with an entity named `director` (the test map has one, stock maps do not);
  `ForceSurvivalStart()` called from the script starts the round on `c1m4_atrium` at once
  (`OnSurvivalRoundStarted: Survival started`). The `survival_*` wave convars are unknown
  commands in this build, and `director_stop 1` before the start prevents the round, so a
  4-minute bronze capture still needs a scheduled marker.
- **Scavenge on a stock map:** the player joined team 3 (infected) and
  `GetScavengeItemsRemaining()` returned 0, so a can pickup is still unproven; the test map's
  16/16 accounting remains the evidence for the mode.
- **Tool count stays 164.** Tests: 150 files, 1431 passed, 33 skipped.

## 0.0.111-alpha - 2026-11-20

- **`write_particle` can rename systems.** `renames: { "fire_barrel_big": "my_barrel" }` with
  `source` rewrites the name and every child reference, verified by reading the file back.
  The stock `name` option has to be rewritten too: `Particle.export` copies options over the
  element, so setting `particle.name` alone left the old name in the file.
- **Rename rendering is still open.** A renamed copy shipped in an addon with a manifest
  registered (no unknown-particle line) but eight entities in an eye-height ring drew nothing,
  while the stock system had rendered in the same room. Registration and rendering are
  different problems for a written file.
- **Survival waves run in game.** After `ForceSurvivalStart()`, a Tank arrived 65 s into the
  round (`Damage Taken from "Tank" - 98 in 5 hits`, `Tank Count = 0`), wiped the team, and the
  engine restarted the map. `[SURVIVAL]:` stage lines never appear because this install has no
  loose `survival.nut` (`Script not found (survival)`); the C++ director drives the waves.
  A 4-minute bronze run still needs an arena the bots can hold.
- **Tool count stays 164.** Tests: 150 files, 1431 passed, 33 skipped.

## 0.0.110-alpha - 2026-11-20

- **VScript event hooks run in game.** A `logic_script` entity with `"vscripts" "hookprobe"` in
  the compiled BSP loaded the file (`hsmcp_hookprobe executing script: hookprobe`) and
  `OnGameEvent_player_spawn` fired for userids 2-5; the same file run through `script_execute`
  registered no hooks. `EntFire("director", "RunScriptCode", ...)` already ran in the survival
  and scavenge probes.
- **`read_vscript` explains that split** with an `info` rule (`nut-event-hook-needs-entity`)
  instead of letting a file with `OnGameEvent_*` look ready for `script_execute`.
- **A particle `effect_name` is the bare system name.** `fire_barrel_big` renders; a
  `pcf/system` path such as `fire_01l4d/fire_barrel_big` logs `Attempted to precache unknown
  particle system` and draws nothing. Valve's own `c1m1_hotel` entities use
  `window_glass`/`emergency_light_strobe`. Both the stock map and the test map were watched
  rendering the fire once the prefix was gone.
- **`read_particle` keeps typed options.** Colours, vectors, quaternions and times used to be
  dropped (scalar-only), so reading a system and writing it back lost its colour and size
  initializers — the reason a rebuilt fire registered but stayed invisible. They now come back
  as `{ "type": "vector3", "value": [..] }`, which is the shape `write_particle` accepts.
- **`read_particle` takes `effectName`** and resolves a map's `effect_name` exactly, flagging
  the path form with the rule in `hint`.
- **Custom particle registration:** a `.pcf` shipped in an addon with a
  `particles/particles_manifest.txt` line registered its system (no unknown-particle line; the
  same map without the addon did report it unknown). A rebuilt copy registered but did not
  visibly draw, so `source` rewrites remain the supported way to copy a stock system.
- **Tool count stays 164.** Tests: 150 files, 1430 passed, 33 skipped.

## 0.0.109-alpha - 2026-11-19

- **Survival round started in game.** A probe called `ForceSurvivalStart()` through
  `EntFire("director", "RunScriptCode", ...)` on `hsmcp_test_m1`; the log shows
  `OnSurvivalRoundStarted: Survival started` and the screenshot shows the HUD timer at
  `00:07.44` against a 4:00 Bronze Standard. The full wave to bronze is not timed.
- **Scavenge round started and its item accounting is live.** The same path called
  `ForceScavengeStart()`; `OnScavengeRoundStarted: Scavenge started` and
  `GetScavengeItemsRemaining()`/`GetScavengeItemsGoal()` returned **16 / 16**, with the
  screenshot showing `SCORE 0 / 16` and the enemy team at 0. A gas-can pickup and score
  are still not automated.
- **The engine's mode scripts are absent as loose `.nut` here** (`Script not found
  (survival)` / `<map>_survival`); the C++ director starts and runs the round, which is
  why the scripted `[SURVIVAL]` stage lines are not the evidence. `check_modes` still warns
  that the test map has no radio trigger: `ForceSurvivalStart` is not the player-facing path.
- **Tool count stays 164.** Tests: 150 files, 1428 passed, 33 skipped.

## 0.0.108-alpha - 2026-11-19

- **`check_modes` checks a mode against the maps it lists.** Scavenge needs
  `weapon_scavenge_item_spawn` (an error when none); survival needs a
  `trigger_finale`/`func_finale` (a warning, because the timer otherwise stays at `00:00`);
  a coop/versus campaign whose last chapter has neither a finale nor an `info_changelevel`
  has no ending; a map repeated inside one mode and a mode name outside
  coop/versus/survival/scavenge/mutation*/community* are warnings. A BSP that exists only in
  a VPK is reported as skipped, never passed.
- **Verified against the test campaign:** scavenge finds 16 gas-can spawns; survival on
  `hsmcp_test_m1` is flagged for having no trigger; the coop last chapter (`hsmcp_test_m2`)
  has a finale; an unknown mode and a duplicate map are reported.
- **Long in-game proof:** Steam stayed logged on long enough for the custom finale to run
  through stages 1-6, `HSMCP_ESCAPE_STARTED`, `HSMCP_ESCAPE_TOUCHED` and `Map: credits`.
- **A capture failure no longer loses a matched run.** `run_map_test` catches a
  `captureWindow` error after the last marker and returns `captureError` instead of throwing:
  the game window closing on the credits map was turning a successful timeline into an
  exception.
- **Tool count: 164.** Tests: 150 files, 1428 passed, 33 skipped.

## 0.0.107-alpha - 2026-11-19

- **`read_vscript` checks a `.nut` as Squirrel without running it.** The source is stripped
  of comments and string literals first, so `printl("the end")` is not a Lua terminator. Lua
  habits (`end`, `elseif`, `then`, `nil`, `~=`, `--[[`) are errors; unbalanced
  `{}`/`()`/`[]` name the line the delimiter opened on; `IncludeScript` with a `.nut`
  extension or a `scripts/vscripts/` prefix is a warning, as is a missing load banner.
- **The DirectorOptions custom-finale table is checked.** `A_CustomFinale_StageCount` must
  be positive; every stage up to it must exist (an error when missing); a stage beyond it or
  a stage type the file never defines is a warning; a missing `OnBeginCustomFinaleStage` is
  information. An unknown DirectorOptions key is information, not an error, because the
  catalogue is not the engine's full set.
- **`write_vscript` uses the same checker** and refuses a script that would not compile.
  The old `local` warning was wrong — `local` is valid Squirrel — and is gone.
- **Tool count: 163.** Tests: 149 files, 1425 passed, 33 skipped.

## 0.0.106-alpha - 2026-11-19

- **FBX shape keys become Source flexes.** `fbx_to_dmx` reads `BlendShapeChannel` and its
  `Shape` geometries, computes the delta as the shape's `Vertices` minus the base mesh at
  the control points its `Indexes` names, and writes a DMX model source with one
  `DmeVertexDeltaData` and `DmeCombinationInputControl` per channel plus the combination
  operator. A channel with several in-between shapes exports the largest `FullWeights`
  entry and reports the others.
- **The DMX graph is now shared, not copied.** `dmxmodel.py` holds the Scene/joint/mesh/
  delta/operator assembly and the `deltaStateWeights` detail that makes `studiomdl` write a
  rule; both `gltf_to_dmx` and `fbx_to_dmx` build the same neutral data and call it.
- **Proven with the real compiler:** a skinned triangle with one `BlendShapeChannel` "Smile"
  and three +4 deltas produces a DMX with `DmeMesh`/`DmeVertexDeltaData`/
  `DmeCombinationInputControl`/`DmeCombinationOperator`, and `studiomdl` reports
  `flexdesc`, `flexcontroller` and `flexrule` all at least 1. The QC needs no `$flex`.
- **Tool count: 162.** Tests: 148 files, 1416 passed, 33 skipped.

## 0.0.105-alpha - 2026-11-19

- **FBX collision models.** `fbx_to_smd` takes `collision: "box"` or `"hull"`, the same
  choice as `gltf_to_smd`. The AABB honours `collisionThickness` on a flat axis; the hull is
  outward-wound and falls back to the box with `fbx-hull-fallback` when the mesh is
  coplanar. The shape builder is shared with the glTF path, not copied.
- **The QC gets the collision model.** With the `qc` block the generated file carries
  `$collisionmodel "<name>_phys.smd" { $mass N }`, and the result reports the shape's
  `mode`, triangle count, bounds and byte-verified write.
- **Proven with the real compiler:** a tetrahedron with `collision: "hull"` produces four
  hull faces, `studiomdl` writes `tetra.phy`, and `read_model_info.hasPhysics` is true; a
  flat triangle reports the box fallback and its warning; the QC round-trips `$mass 25`.
- **Tool count stays 161.** Tests: 148 files, 1414 passed, 33 skipped.

## 0.0.104-alpha - 2026-11-19

- **A window is closed only when the process list says it is gone.** `run_hlmv` and
  `open_in_hammer` waited for nothing: they spawned `taskkill` and set `closed: true`
  unconditionally, which is how two HLMVs survived their own calls. The kill is now
  synchronous, retried, and verified; the results carry `closed` and `closedProcesses`.
  `run_map_test` does the same for the game and returns `gameClosed`.
- **Only windows the tool opened are touched.** The pids are snapshotted immediately before
  the launch; a person's HLMV or Hammer is never a target. Hammer is asked to close through
  its window first (so it records a clean shutdown) and force-killed only if it remains.
- **A server stopped mid-call no longer leaves a window behind.** `<stateDir>/windows.json`
  records a window before its launch and drops it after a verified close; the MCP server
  sweeps the ledger at startup. `<stateDir>` is `.hammer-mcp` by default.
- **Evidence:** `run_hlmv` on a stock model returned `closed: true`,
  `closedProcesses: [pid]`, empty before/after lists and an empty ledger; a simulated crash
  (HLMV started by hand, recorded, then swept) closed the pid and cleared the ledger;
  `open_in_hammer` closed the preview map's editor with the same result.
- **Tool count stays 161.** Tests: 148 files, 1410 passed, 33 skipped.

## 0.0.103-alpha - 2026-11-19

- **FBX animations are exported.** `fbx_to_smd` follows `AnimationStack -> AnimationLayer
  -> AnimationCurveNode -> AnimationCurve` (the channel links are `OP` with `d|X`/`d|Y`/
  `d|Z`), samples the keys at `animationFps` and writes one SMD per stack beside the bind
  SMD, with the same node table. The `qc` block adds a `$sequence` per animation.
- **Frames are converted into the bind parent's space**, not the rest parent's:
  `inverse(bind_world[parent]) * anim_world[bone]`. A cluster bind pose that differs from the
  node rest pose therefore does not make the model jump at frame zero.
- **Time is KTime ticks** (46,186,158,000 per second) or seconds for an ASCII export; the
  range decides. Cubic tangents are sampled linearly, the same documented fallback the glTF
  path uses for `CUBICSPLINE`. Multiple layers are merged and reported; a curve target
  outside the skeleton is skipped with `fbx-animation-target`.
- **Proven with the real compiler:** a two-key translation curve becomes a 31-frame SMD at
  30 fps; bone 1 is at X=0 on frame 0 and X=10 on frame 30; `studiomdl` compiles the bind
  SMD and the animation SMD through one QC and `read_model_info` reports `sequenceCount >= 2`.
- **Blend shapes are still counted, not exported**: SMD has no morph target, and flexes
  belong to the glTF/DMX path.
- **Tool count stays 161.** Tests: 147 files, 1406 passed, 33 skipped.

## 0.0.102-alpha - 2026-11-19

- **`run_map_test` now proves an ordered sequence, not one line.** `markers` is a list of
  `{name, pattern, withinSeconds}` assertions searched one after another from the end of the
  previous match. The result carries a `timeline` (the line and time for each step) and
  `missing` (the first step that did not happen and everything after it). A `Loading:` line
  can no longer satisfy a later finale step.
- **The commands trap is documented and worked around.** `cfg/listenserver.cfg` runs at
  server start, before the map's entities exist, so `ent_fire finale ForceFinaleStart` there
  does nothing. A probe installed with `scriptsDir` and started by `script_execute` uses
  VScript `EntFire(..., delay)` to act after spawn; `point_servercommand` runs `sb_add` and
  `director_start` the same way. The probe must be written without a BOM.
- **`via: "steam"` launches through `steam.exe -applaunch 550` without `-insecure`**, waits
  for the game process and captures it. That is the normal-client path; on this machine it
  still drops at about two minutes with `STEAMAUTH failure code 8` / `No Steam logon`, so a
  long finale remains blocked by the Steam account rather than by the launcher.
- **Evidence from the live run:** with a probe adding survivor bots and starting the
  Director, `Allowing spawning` appeared at 93 s with the survivor in the finale area; the
  client dropped before the 90 s finale could finish. The marker harness reported exactly
  that timeline and the missing finale steps.
- **Tool count stays 161.** Tests: 147 files, 1405 passed, 33 skipped.
## 0.0.101-alpha - 2026-11-19

- **FBX is read natively, both encodings.** `read_fbx` describes a binary 7.x or ASCII file
  (axes and units, models, geometries, materials, bones, skins, clusters, animation stacks)
  and `fbx_to_smd` writes the SMD `studiomdl` accepts. The parser is ours: the 7.x record
  layout, the zlib-compressed property arrays, the polygon-index sign bit and the ASCII
  grammar are read directly, with no SDK or third-party importer.
- **The conventions are the ones that make a rig correct.** The bind pose comes from each
  cluster's `TransformLink` rather than node TRS (the rest pose), the hierarchy is written
  parent-first, weights that do not sum to 1 are normalised, and UVs are flipped to cancel
  SMD's own inversion. `axis: "auto"` follows `UpAxis`; `scale` is a deliberate flag because
  FBX centimetres and Source inches are not the same number, and `UnitScaleFactor` is
  reported either way.
- **Omissions are reported, not hidden.** Animation stacks and blend-shape deformers are
  counted and named; SMD has no morph target and this path writes the bind pose only.
  Binary 7.5's 64-bit records are attempted with a warning rather than guessed at.
- **`preview_model` closes the blank-HLMV gap.** It tries HLMV, measures the luminance
  spread of the captured viewport, and when the canvas is a flat rectangle it builds a
  sealed dev-textured room sized from the model, places the model's lowest point on a
  pedestal, compiles it, generates a nav and captures the real game window. The measurement
  is a new PNG reader on the TypeScript side: all five filters, grey/RGB/RGBA.
- **Live Hammer edits check their address before touching the editor.** The shell channel
  addresses an entity by class + origin, with no id, so `hammer_live_edit` now reads the
  saved VMF first and refuses a create where that class already sits, or an edit where the
  address is empty or shared by several entities. It also states the undo truth: create,
  delete and rotate are in Hammer's history, a keyvalue change is not.
- **`read_qc` checks command structure.** A catalogue of the common QC commands validates
  argument counts, numeric bounds, `$bodygroup`/`studio`/`blank`, `$sequence` block numbers
  and events, and reports unknown commands as warnings. It was run over 49 real viewmodel
  QCs from the wild: zero errors and zero unknown commands.
- **Tool count: 161.** Tests: 146 files, 1402 passed, 33 skipped.

## 0.0.100-alpha — 2026-11-19

- **Convex-hull collision for glTF.** `gltf_to_smd` now takes `collision: "hull"` beside
  `"box"`: the model's vertices go through `srctools.math.quickhull`, every face is checked
  against the centroid and its winding flipped until it points outward, and the result is
  written as the `<name>_phys.smd` for `$collisionmodel`. A shape a box would approximate
  with a lot of empty space now has a hull that follows it.
- **Flat models fall back, loudly.** A triangle or any coplanar cloud cannot bound a volume;
  the converter writes the box instead and reports why. The result's `mode` says `"hull"` or
  `"box"`, so a caller never has to guess which physics shape it got.
- **Proven with the real compiler.** A tetrahedron produces a four-face hull and compiles to
  a `.phy` with `hasPhysics: true`; the flat case is checked for the box fallback and its
  warning. Tool count stays 158.
- Tests: 143 files, 1378 passed, 33 skipped.

## 0.0.99-alpha — 2026-11-19

- **Particle files can be written, not only read.** `write_particle` builds a binary `.pcf`
  from JSON systems, or rewrites an existing loose/game-relative file through `source`.
  Systems carry options, renderers, initializers, emitters, forces, constraints, operators
  and child references; options are plain JSON scalars or `{type, value}` for an explicit DMX
  type. Child names must exist in the same file; the writer points at the same elements
  rather than copying them.
- **The writer is checked by a stock file, not only by its own fixture.** The test rewrites
  `particles/fire_01l4d.pcf` (59 systems) and parses the result back; every system keeps its
  children, materials and operator counts. A dangling child in a stock file cannot be
  referenced, so it is dropped and named in `warnings`.
- **Format.** A PCF is a DMX with `format=pcf`; version 2 is the L4D2 default, version 1 is
  accepted. The file is parsed back with the PCF reader before the call returns, and
  `verified` reports whether the system set survived. In-game rendering is not yet judged.
- **Tool count: 158.** Tests: 143 files, 1376 passed, 33 skipped.

## 0.0.98-alpha — 2026-11-19

- **glTF shape keys now become Source flexes.** `gltf_to_dmx` writes a DMX model source with
  one `DmeVertexDeltaData` per morph target and the `DmeCombinationInputControl` /
  `DmeCombinationOperator` that pair them. L4D2's `studiomdl` reads the DMX directly and
  registers `flexdesc`, `flexcontroller` and `flexrule` records; the QC needs **no `$flex`
  command**. The bind skeleton comes from `inverseBindMatrices`, the mesh is one body with
  face sets per material, and the optional QC block points `$body`/`$sequence` at the DMX.
- **The rule trigger was found by A/B compiling.** `DmeMesh.deltaStateWeights` and
  `deltaStateWeightsLagged` must carry one `(0, 0)` per control. With empty arrays the
  compiler writes the flex payload but `flexruleCount` is 0, so nothing drives the flex;
  with the weights it writes one rule per control. `controlValues` use the
  BlenderSourceTools `(0, 0, 0.5)` triple. The test compiles the generated DMX with the real
  `studiomdl.exe` and asserts all three header counts.
- **The result is inspectable.** `read_model_info` now reports `flexdescCount`,
  `flexcontrollerCount` and `flexruleCount`, so a compiled morph model can be checked
  without parsing the MDL by hand.
- **Scope, stated honestly.** Position deltas only; normal deltas are legal but empty arrays
  compile. A delta beyond ±8 is clamped by studiomdl and reported. Animations remain the SMD
  path (`gltf_to_smd`): a DMX animation log is a separate piece of work.
- **Tool count: 157.** Tests: 143 files, 1374 passed, 33 skipped.

## 0.0.97-alpha — 2026-11-19

- **`brush_to_model`: the Propper++ path without the plugin.** A VMF brush is already a
  closed convex volume; `checkVmfSolids` rebuilds its hull and `orderedLoop` winds each
  face, so the converter triangulates the brush's own geometry rather than reimplementing
  plane clipping. The VMF `uaxis`/`vaxis` become UVs (divided by `textureSize`, V inverted
  for SMD), the material directories become `$cdmaterials`, and the origin can stay in
  world space or move to the brush's centre/base. `collision: "brush"` uses the brush
  itself (`$concave` for several solids), `box` writes an AABB, `none` omits the `.phy`.
- **The whole path is proven.** The test writes a 64Ã—64Ã—64 box through the repository's
  own VMF writer, converts it, checks the UVs against the `uaxis` formula, compiles it with
  the game's `studiomdl.exe`, and reads back one bone, one skin and `hasPhysics: true`.
  Displacements are refused rather than flattened.
- **Tool count: 156.** Docs: `references/mapping/brush-to-model.md`; the coverage table's
  Propper++ row is no longer a gap. Tests: 142 files, 1371 passed, 33 skipped.

## 0.0.96-alpha — 2026-11-19

- **The licence is GPL-3.0-only again, and the README says it plainly.** At the owner's
  request the `or-later` grant was removed; the front page now carries only
  `GPL-3.0 — Copyright (C) 2026 NexPG`, the link to `LICENSE`, and the Valve disclaimer.
  The upstream MIT notices are untouched and remain compatible with GPLv3. `package.json`,
  `third_party/NOTICE`, `NOTICES.md`, `CONTRIBUTING.md`, `third_party/README.md` and the
  skill all state the same licence.
- **glTF animations become SMD sequences.** `gltf_to_smd` now samples every animation at
  `animationFps` (default 30) and writes `<name>_<animation>.smd` with the same bone table
  as the bind pose. `STEP` and `LINEAR` are exact; `CUBICSPLINE` is resampled linearly and
  says so. Animation-only bones are added to the bind SMD even when export is off, so the
  two files cannot disagree. `animations` filters by name.
- **Collision for compiled props.** `collision: "box"` writes `<name>_phys.smd`, a closed
  box around the model (with `collisionThickness` as a minimum on flat axes), and the QC
  block adds `$collisionmodel` with `$mass`. `buildQc` gained a first-class `collision`
  spec. A `prop_static` compiled from the result has a `.phy` and is solid; the test
  compiles one and checks `read_model_info.hasPhysics`.
- **Morph targets are named in the report.** SMD still cannot carry them, but
  `read_gltf` returns `mesh.extras.targetNames` and `gltf_to_smd` lists the ignored names,
  so the follow-up (one SMD/DMX per expression) is planned rather than guessed.
- **The physics material matters.** The generated collision SMD uses the material name
  `phys`: with the render fallback `debug/debugempty`, studiomdl reports a collision
  volume and then writes a 0-byte `.phy`. The end-to-end test compiles the box and asserts
  both the `.phy` file and `hasPhysics`.
- **Tool count: 155** (no new tool names; the new work is in the existing glTF and QC
  tools). Tests: 141 files, 1366 passed, 33 skipped.

## 0.0.95-alpha — 2026-11-19

- **glTF/GLB is now a model source.** `studiomdl.exe` has no glTF loader (its extension
  probe chain is `fbx xml obj vta phys sma smd mpp dmx vrm`), so a Blender `.glb` used to
  mean a DCC re-export or a separate compiler. `read_gltf` describes the document without
  converting it; `gltf_to_smd` reads `.gltf` and `.glb` itself — JSON, GLB chunks, external
  and `data:` buffers, interleaved and sparse accessors, triangle lists/strips/fans, node
  TRS or matrices, skins with `inverseBindMatrices` and `JOINTS_0`/`WEIGHTS_0` — and writes
  the SMD through the same writer the rest of the toolkit uses. The optional `qc` block
  writes the QC in the same call.
- **The conventions are the ones a Source model needs.** Geometry stays in mesh space by
  default (what a Blender `+Y up` export writes), the bind pose comes from the IBM rather
  than node TRS (the "Use Rest Position Armature = off" case), and SMD V is inverted so
  studiomdl's parse-time inversion leaves the glTF UV intact. `axis`, `useNodeTransforms`,
  `parts`, `scale` and `flipV` cover hand-authored files. Morph targets and animations are
  counted and reported, not silently dropped: SMD has no morph target and this path writes
  one bind-pose frame.
- **Proven against the real compiler.** The test suite converts a static and a skinned glTF,
  runs the game's own `studiomdl.exe`, and reads the result back with `read_model_info`
  (the skinned model keeps both bones). That test also documented an official behaviour
  that looks like a bug: `$staticprop` rotates the geometry by studiomdl's default
  `Rz(90°)`, so a compiled static prop's hull is rotated relative to its SMD.
- **`$modelname` convention fixed.** `studiomdl` resolves `$modelname` inside the game's
  `models/` directory, as the stock QC prefabs do (`props_junk/box.mdl`). `write_qc` now
  strips a leading `models/`, the QC reader warns about that prefix instead of warning
  about the correct form, and `run_studiomdl` finds a model an old QC wrote to
  `models/models/...` and says why.
- **Tool count: 155.** Parity, the skill catalogue and the test layout are updated in the
  same commit.

## 0.0.94-alpha — 2026-11-19

- **The project is now GPL-3.0-or-later.** The `only` was removed at the owner's request.
  Everything still borrowed is MIT (Sycatle, EpicMorg, sourcepp), which is compatible with an
  or-later GPL. `package.json`, README, `CONTRIBUTING.md`, `third_party/NOTICE`,
  `NOTICES.md`, `third_party/README.md` and the skill now state **GPL-3.0-or-later**, and
  README carries the standard "either version 3, or any later version" grant. The MIT
  notices are untouched and still govern the MIT portions.
- **`edit_static_props`: baked props can be fixed without a recompile.** `read_static_props`
  could only say what vbsp baked; this changes skin, solidity, tint, scaling, fade, renderfx
  or flags, or adds/removes a prop. The BSP is rebuilt through srctools and read back. A
  model/origin change or an addition is reported as leaving the compiled `visleafs` stale
  until vbsp runs again; that is a culling warning, not a silent one.
- **Tool count: 153.** Parity, the skill catalogue and the test layout are updated in the
  same commit.

## 0.0.93-alpha — 2026-11-19

- **A second pass over the upstream projects, this time module by module, not
  tool by tool.** The first pass removed the trees and kept the tool surface. This pass
  took the mechanisms the libraries had that the tools did not expose:
  - **BSP lumps, including LZMA.** `read_bsp_lump` / `write_bsp_lump` address all 64 lumps
    by name or index and decode Source's `LZMA` framing (`signature, size, packed size,
    properties`), which the old reader could only detect and refuse. A compressed entity
    lump is now readable and writable, and the write preserves the L4D2 field order.
  - **VTF compression and conversion.** Our own DXT1/DXT5 range-fit encoder fills the gap
    srctools leaves (`Saving DXT1 not implemented`); `write_vtf` now takes DXT, and
    `convert_vtf` rebuilds an existing texture in another format or size, verified by
    measured error. `extract_vtf` turns any `.vtf` into a PNG — including a texture no VMT
    names, and a chosen face of a cubemap — which the material preview could not do.
    `write_cubemap_vtf` assembles six named PNG faces into one cubemap and verifies each.
    `write_vtf` sets the one-bit/eight-bit alpha flag and average reflectivity, so a
    transparent texture is not left flagged opaque and a bright one does not light its
    surroundings as black.
  - **Deep model data.** `read_model_info` now returns per-sequence activities, flags,
    events (type, cycle, options) and bounds; hitbox geometry on the bone each box
    follows; the model name inside each body part; per-skin material tables; `$cdmaterials`,
    surfaceprop, mass, eye/illumination positions, view bounds and `$includemodel`. These
    are mdlpp's structs, not a label list. `dmx_to_smd` converts a DMX model export to
    SMD with its skeleton: node hierarchy, local bone transforms as XYZ Euler angles and
    per-vertex joint weights. The convention is verified against BlenderSourceTools' own
    cube export — node names, parents, all four rotations, twelve triangles, UVs and
    weights match. A file without a joint list falls back to one root bone and says so.
  - **Soundscripts.** `read_soundscript` reads one file or the whole game through
    `scripts/game_sounds_manifest.txt`, follows `#base`/`#include`, reports first-definition
    duplicates, strips sound characters and says whether each wave exists (13k names in the
    stock game). `write_soundscript` appends one block without rewriting the file, and
    refuses a name already defined. `convert_wav` now scales an existing `smpl` loop to the
    new sample rate and writes it back (`keepLoop: false` drops it), so conversion is not
    lossy for looped ambience.
  - **QC variables and macros.** `read_qc` expands `$definevariable` and `$definemacro` at
    token level: bare tokens only, first definition wins (as studiomdl does), `\\` continues
    a macro body, and definitions in an included `.qci` are visible to the file that included
    it. A real QC that used to read as unknown `$Macro` now reads as the statements it
    produces. `$pushd` / `$popd` / `$cd` move scriplib's `qdir`, so an `$include` after
    `$pushd "parts"` resolves inside `parts/`, not next to the including file.
- **Windows close themselves.** `run_hlmv` now defaults `close: true` for every call (not
  only screenshots), with a short pause so a person can see the window before it goes.
  `close_windows` is the cleanup primitive for anything left behind: it lists HLMV/Hammer/
  game windows, closes HLMV and the game outright, and asks Hammer to close without
  force-killing an unsaved map unless `force: true`. A live run closed seven leftover HLMV
  windows that had piled up from earlier previews.
- **The licence record is unchanged and still honest.** No new upstream tree was copied;
  these are implementations in TypeScript and Python. sourcepp and EpicMorg remain credited
  for the translations that predate this pass.
- **Nav connections can be edited as data.** `edit_nav_connections` adds, removes or
  replaces the directional links of an area. Links are length-variable, so it rebuilds only
  the four count+id lists and copies the rest of every area record verbatim; `add`/`remove`
  mirror the opposite direction by default, `symmetric: false` is the one-way case, and the
  result is read back area by area. This is the repair path for bots that will not cross a
  threshold, without opening the game console.
  - **Soundscapes.** `read_soundscape` reads one file or the game's `scripts/soundscapes_*.txt`:
    looping beds, random one-shots, child scapes, DSP, fadetime and soundmixer, with every
    wave checked under `sound/`. `write_soundscape` appends one definition for an
    `env_soundscape`, refuses a duplicate name, and parses the result back.
  - **Particles.** `read_particle` opens a `.pcf` and lists every system with its child
    references, operator functions and the materials it draws. `read_game_content` only
    named files; a map pointing `info_particle_system` at a missing system renders nothing,
    and the compiler never complains. Verified against `fire_fx.pcf`: `fire_medium_01`
    carries the expected three children and material.
- **Tool count: 152.** Parity, the skill catalogue and the test layout are updated in the
  same commit.

## 0.0.92-alpha — 2026-11-19

- **The project is TypeScript, Python and PowerShell only.** The vendored source trees
  (sourcepp C++, EpicMorg C#) are gone. Nothing imported them at
  runtime, so no tool was lost with them; the toolchain that ships is the same `dist/` plus
  the Python sidecar.
- **What replaced the trees is capability, not a gap.** Seven new tools close the work the
  libraries made possible but the toolkit could not do:
  - `read_dmx` / `write_dmx` — the Blender/Crowbar datamodel, binary v4 and KeyValues2, as
    a JSON tree with element references kept as references (a model graph is cyclic).
  - `read_smd` / `write_smd` — skeleton, frames, materials, triangles, per-vertex weights and
    the diagnostics studiomdl otherwise reports only as a failed compile. With `write_qc`
    and `run_studiomdl`, a simple prop can be authored without a DCC.
  - `write_vtf` — PNG → VTF 7.4 with a full mip chain, no VTFCmd. PNG decoding is our own
    (every filter and colour type is tested), and the pixels are compared after a round-trip.
  - `read_wav` / `convert_wav` — a sound's format, duration and loop, and a conversion to the
    16-bit PCM mono/stereo at 22050/44100 Hz that L4D2 actually decodes. Peak and RMS are
    reported, so a silent or clipped source is visible before it ships.
- **Licences got smaller, not looser.** sourcepp and EpicMorg stay, narrowed to the files
  that are genuinely
  translations — deleting a vendored tree removes the copy, not the obligation.
- **The registry is data, not code.** `src/hammer/data/hammers.json` stays where it is and
  the sidecar reads it directly.

## 0.0.91-alpha — 2026-11-19

- **`src/` tidied: no dumped trees, no stray files.** The C++ trees now use `include/` +
  `source/` instead of `src/` inside `src/`, with the
  five CMake references updated. One icon serves both C# projects (`csharp/assets/`), and the
  Hammer build registry moved out of the C# code tree to `src/hammer/data/`.
- **The layout is documented where it is decided.** `src/README.md` now says why the native
  trees keep their internal layout (the build systems require it), what is not imported
  (submodules, upstream docs), and that non-code data gets a `data/` directory beside
  the language directories.
- **Nothing was built here and nothing pretends otherwise.** No CMake or dotnet is
  installed; `build/` and `obj/` stay ignored.

## 0.0.90-alpha — 2026-11-18

- **`run_pakfile_add`: the pakfile is written here, not by `bspzip`.** A map's embedded
  archive is a plain ZIP, so adding a material, model or sound no longer needs the game's
  `bspzip` and a Steam install. The archive is appended and lump 40 is moved to it, so the
  map's other lumps are untouched; the result is read back and every entry compared with the
  file it came from.
- **L4D2's lump descriptor order is respected.** Left 4 Dead 2 writes `version, offset,
  length` where every other Source game writes `offset, length, version`. The writer goes
  through the shared header reader, so it cannot patch the wrong slot and leave a map that
  reads from nowhere. Verified on the probe map, which is L4D2-layout.
- **The ZIP reader and writer are ours.** Stored and deflated entries, a fixed timestamp and
  sorted names, so the same input produces the same bytes; anything else — encryption,
  ZIP64, a data descriptor — is refused rather than written wrong.

## 0.0.89-alpha — 2026-11-18

- **The useful upstream implementations are now in the project.** They are filed by
  module, not by repository: `src/formats/cpp/` (sourcepp: bsppp, vpkpp, vtfpp, mdlpp,
  kvpp, dmxpp) and `src/hammer/csharp/` (the Hammer shell channel, the Core library and the
  build registry). Upstream READMEs, CI, docs, brand images and benchmark suites are not
  imported; the code and the build manifest of each language are.
- **`hammer_status` reports the exact build.** The editor's DLL is hashed and looked up in the
  vendored registry of 182 known builds: Hammer++ 8873 L4D2 x86 is identified as
  `hpp-l4d2-8873-x86`, with its shell support. An unknown build is `null`, not a guess.
  `modified` is `true` only when the title carries `*`; Hammer++ 8873 never marks it, so
  `null` is the honest answer and the schema says so.
- **Licences travel with the code.** Each vendored tree keeps its own `LICENSE`; the
  canonical copies and the record are in `third_party/`. `third_party/NOTICES.md` says which
  path belongs to which project and what it provides.
- **Build output is ignored.** `build/` and `obj/` are gitignored; none of these
  trees is built on this machine (no CMake or dotnet), and the TypeScript server does
  not import them.

## 0.0.88-alpha — 2026-11-18

- **Nav areas: read and edit.** `read_nav_areas` lists every area of a `.nav` with its
  attributes, L4D2 spawn attributes, place, centre, size and connection counts;
  `write_nav_areas` sets or clears those attributes in place. The parser handles L4D2's
  version 16 / sub-version 14 record, including the population string and the per-area spawn
  block, and was verified against the real `c1m1_hotel.nav`: 1 582 areas, population
  `c1streets`, 551 areas with spawn attributes.
- **Edits are masks, not replacement values.** An area can carry bits this project has no
  name for (`MOSTLY_FLAT`, `OUTSIDE_WORLD`), and writing a value built only from known names
  would clear them. A patch touches the named bits only, writes a `.bak` first, and reads the
  file back to prove the change landed. A wrong edit is one backup away from undone.
- **Runtime dependencies are no longer listed as borrowed code.** `srctools` is installed
  from `requirements.txt` and imported; its source is not vendored, modified or
  redistributed, so `third_party/NOTICES.md` no longer lists it and its licence file is gone.
  The notices now cover only what was taken into the source tree.

## 0.0.87-alpha — 2026-11-18

- **One project, modules by meaning.** `src/` is now eleven semantic modules — `hammer/`,
  `maps/`, `models/`, `textures/`, `nav/`, `scripts/`, `campaigns/`, `assets/`, `packages/`,
  `formats/`, `core/` — and a module that holds more than one language splits by language
  underneath (`typescript/`, `python/`). Those directories carry source only: no assets, no
  licences, no upstream trees.
- **No vendored repositories.** The parked upstream trees are gone.
  Everything used from them is ported into the module it serves and credited in
  `third_party/NOTICES.md` with the upstream file name; the trees could not be built here and
  nothing imported them.
- **`third_party/` is the paperwork.** `NOTICES.md`, `NOTICE` and `licenses/` — one verbatim
  licence file per borrowed work, linked from the notices. No code, no build files, no READMEs
  from upstream.
- **Credits live in the notices.** The README's credits table is a single link to
  `third_party/NOTICES.md`; the notices list only projects whose code or data is actually
  used, and say exactly what was taken.
- **The sidecar moved with its modules.** `src/core/python/main.py` is the entry point and
  puts every `src/*/python/` on `sys.path`, so each module keeps its own Python files. The
  client resolves the script through the repository root instead of a `sidecar/` sibling.
- **A refactor that had lost code was rebuilt, not patched.** The previous attempt dropped
  exports from `space/rooms.ts` and left 295 type errors; the tree now compiles with none and
  the full suite passes (120 files, 1 263 tests).

## 0.0.86-alpha — 2026-11-18

- **VPK without `vpk.exe`.** `read_vpk`, `run_vpk_extract` and `run_vpk_build` read and write
  Valve Pak directly: version 1 is written, versions 1 and 2 are read, numbered archives
  (`_000.vpk` …) are followed, and every entry's CRC is checked against the bytes on request.
  Verified against the real `pak01_dir.vpk`: eight sampled entries read with matching CRCs.
  `run_vpk_pack` still drives `vpk.exe` so the two writers can be compared.
- **`read_vtf`.** A `.vtf` header as data — version, size, flags, frames, format and whether
  it is a cubemap — from 80 bytes. The format table is the full `IMAGE_FORMAT_*` enum from
  sourcepp/vtfpp, not the six entries that turn up in map content.
- **`read_compile_sequences`.** What the user's editor does when they press F9: the binary
  `CmdSeq.wc` (804-byte records), Hammer++'s KeyValues `hammerplusplus_sequences.cfg`, and
  Strata's `cmdseq.wc`. Reports every step with its enabled flag, executable, parameters and
  compiler stage, so a difference from `run_compile` is a fact rather than a mystery. Layout
  ported from Hammer-MCP's `CompileSequences`; a truncated file is refused instead of
  half-read.
- **`read_model_info` gains the parts of a model that placement depends on.** Attachments
  with the bone each follows, body parts and hitbox sets, read from the header the way
  `mdlpp` documents it. `mstudioattachment_t` is 92 bytes in L4D2 — not the 60 of the older
  SDK — and the name index is relative to the entry itself; verified against
  `v_models/v_rifle.mdl`, which reports 7 attachments over 65 bones with the muzzle 35 units
  forward of the origin.
- **`read_qc` / `write_qc`.** The model source file, the gap between `run_studiomdl` and
  `read_model_info`. The reader follows `$include` with cycle detection and scriplib's
  16-deep limit, and reports the faults that stop a compile: no `$modelname`, no `$body`, a
  sequence declared twice, a model path outside `models/`. It keeps a backslash literal, as
  the grammar does. The writer builds a well-formed QC from parameters and reads it back
  through its own parser before reporting success.
- **`read_autosaves` / `restore_autosave`.** Hammer writes `<map>_NNN.vmf_autosave` into a
  folder the user picked, in one of three places depending on the editor: Hammer++'s
  `hammerplusplus_settings.ini`, the registry key stock Hammer uses, or nowhere. The tools
  find that folder, match autosaves to their map through `versioninfo.originalname` (two maps
  in different folders can share a base name), say which one is newer than the saved `.vmf`,
  and write it out as a normal `.vmf` without touching the original. Layout and locations
  ported from Hammer-MCP's `Autosaves`.
- **`read_vmt` / `write_vmt`.** The file between a face and its texture: shader, parameters,
  `Proxies` and `patch` blocks, `%compile*` flags and the textures it names. Parameter names
  are matched case-insensitively, as the engine does; a missing closing brace is repaired and
  reported, because shipped Valve materials contain them. Behaviour ported from Hammer-MCP's
  `VmtMaterial`. Checked against 300 real materials from `pak01_dir.vpk`: 0 failures, and
  every `patch` has its `include`.
- **Upstream source vendored.** `vendor/sourcepp` (MIT) keeps the upstream tree, its
  `LICENSE` file and the exact build commands, so the algorithm reference survives the
  removal of the temporary `.3d-projects` folder. Nothing there is compiled or published.
  `THIRD-PARTY-NOTICES.md` records the copyright lines and moves the project to the used
  table, and adds three SourceMod navigation repositories as reference-only, including why
  `sourcepawn-navmesh`'s GPL cannot cover the parser it credits to an unlicensed upstream.

## 0.0.85-alpha — 2026-11-18

- **Live Hammer / Hammer++ editing.** The editor's built-in shell channel
  (`Worldcraft_ShellMessageWnd`) is now available as `hammer_status`, `hammer_live_edit` and
  `hammer_menu`. The port creates/deletes/rotates point entities, sets keyvalues and runs
  Save, Undo, Redo, Run Map and Check for Problems in the open editor. Verified on Hammer++
  8873 x86: a `light` was created at `0 0 128`, saved, and read back from the VMF.
  Ported from **Hammer-MCP** (MIT); attribution is in `THIRD-PARTY-NOTICES.md`.
- **Licence compliance is rule 0.** `CONTRIBUTING.md`, `NOTICE`, `README.md`, `SKILL.md` and
  the new `THIRD-PARTY-NOTICES.md` state that every borrowed code, FGD, model or data file
  needs a compatible licence, its copyright/permission notice, a source header and a record.
  No licence means no copied code; reference only.
- **Optional external FGD.** `read_fgd_class` and `read_vmf_lint` accept an extra `fgd` path.
  The FGD loader tolerates community extensions such as `vector3` instead of rejecting the
  whole file. This lets a user load `L4D2-FGD-Edits` or another pack from disk without this
  repository redistributing it.
- **`open_in_hammer` waits longer and closes gracefully.** A forced `taskkill` sets
  Hammer++'s "did not shut down correctly" recovery flag; the tool now closes the main window
  first and only force-kills if it will not exit.
- **`run_map_test` waits for the old client to leave the process table** before launching;
  `taskkill` returns before the process is gone and the next `+map` could reach a dying client
  with an empty log.
- **Research reports live in the diary.** The Hammer++/L4D2 research report moved to
  `.develop-diary/04-log/2026-11-18-hammerpp-l4d2-research.md`; the upstream intake audit is
  `.develop-diary/04-log/2026-11-18-upstream-intake.md`.
- **Model and nav authoring references.** `references/mapping/model-authoring.md` covers
  QC/SMD, `studiomdl`, physics, viewmodels and player models; `references/nav/editing.md`
  is the console command set for repairing a generated mesh, with the manual steps named.

## 0.0.84-alpha — 2026-11-18

- **Hammer++ complete reference.** `docs/reference/hammerpp-complete-reference.md`
  inventories build 8873: every editor feature, the settings that change output
  (`IOParamNewDelimiter`, `vertices_plus`, HDR preview, instance collapse), the Tools++
  flags and limits (`-l4d2`, `-staticpropformat 9`, `-simpleladders`, AO, texture shadows,
  `-both`), the VMF blocks Hammer++ adds, and a feature → tool matrix.
- **L4D2 complete reference.** `docs/reference/l4d2-complete-reference.md` covers mission
  fields and modes, map flow, nav defaults and the 18 checks, Director defaults and
  `DirectorOptions`, the custom-finale stage machine (PANIC/TANK/DELAY/ONSLAUGHT), escape
  events, survivor/infected health and speed (`z_*` defaults), weapons from the installed
  scripts, `info_map_parameters` densities, entities, console surface, limits, assets,
  optimization and failure signatures.
- **`write_vmf_water`.** Writes a `func_water_analog` volume and a `water_lod_control`
  entity, checks that the material is an installed Water-shader material before writing,
  and rolls the file back if the brush write fails.
- **`place_door`.** Turns a model hull + opening + yaw into the hinge origin with
  `placeDoor`, writes the door entity, and warns when a checkpoint door is not named
  `checkpoint_exit`/`checkpoint_entrance`.
- **`open_in_hammer`.** Launches Hammer++ on a VMF and captures the editor window as a real
  image block. This is the one visual layer a file writer cannot reproduce: the 3D viewport,
  lighting preview, fog, sky, particles and gizmos. The tool does not drive the UI.
- **`read_hammerpp`.** Reads `hammerplusplus_settings.ini` by section, the game
  configuration and build programs, the FGD mount and the keybinding count, and warns when
  the I/O delimiter, precise vertex data, HDR preview or 4-way blends are wrong for L4D2.
- **Nav flags completed.** `read_nav_dump` decodes `no-threat` (0x80000) and `lying-down`
  (0x100000); the L4D2 `func_nav_attribute_region` list is in the references.
- **Honest gaps recorded.** Propper++ (brush → model), hotspot `.rect` lookup, 4-way blend
  verification and the preview-map fallback for HLMV remain open.

## 0.0.83-alpha — 2026-11-18

- **`run_campaign_gate`.** One guarded tool runs the campaign through mission check, VMF
  lint, compile, nav generation with the dictionary baked, static-prop collision, the
  finale contract, the engine's `nav_trouble_report`, and a map test that installs the exact
  BSP/nav pair it just produced. It stops at the first hard failure by default and reports
  `stoppedAt`; the shipping BSP is the nav-generated one, not the compile output.
- **`nav_trouble_report`.** Runs the engine's own checks and parses them into passes,
  failures and coordinates. L4D2 has no `nav_dump_selected_set_positions` (that command is
  Source SDK 2013); the selected set is saved with `nav_save_selected`, whose four corners
  and attributes are read back and cleaned up. Offline mode summarises a `_nav.txt` dump
  and refuses to claim the checks it cannot see.
- **`check_finale`.** Reads a VMF or BSP and checks the finale as a contract: type, custom
  script, `DirectorOptions` stage count against the defined stages, gauntlet
  `nav_flow_target`, outtro stats, the disabled arrival changelevel, the FINALE nav area
  under the trigger, `FinaleEscapeStarted` wiring, and a trigger that starts disabled with
  nothing to enable it. A type-2 trigger no longer returns early and skips the rest.
- **Static props know decoration.** `read_static_props` takes the source `vmf` and marks a
  model `decorative` when every instance carries `spawnflags 2`; `missingPhysicsSolidCount`
  is the number that matters, so grass and tree canopies stop reading as walk-through walls.
- **The engine found two geometry bugs the static checks could not.** m2's FINALE region
  stopped at y=3300 while the nav mesh's last row was at y=3225 (`Missing Finale check
  found 3 areas`), and a 32-unit hall floor step made four connections non-walkable. m1's
  32-unit swamp bank generated 40 sloped areas the engine called non-walkable. Both maps
  now pass every `nav_trouble_report` check.
- **Staging is one module.** `src/maps/typescript/game/stage.ts` owns hide/restore and BSP/nav installation
  for the map test, nav generation and the trouble report, instead of three copies that
  could disagree about what they had installed.

## 0.0.82-alpha — 2026-11-18

- **Deep research pass.** `docs/reference/l4d2-modding-research-2026.md` collects Hammer/
  Hammer++ setup, campaign/mission contracts, checkpoint/nav/finale rules, Director and
  game modes, entity classes, optimization and limits, the asset pipeline, and a gap table
  against this MCP. `docs/reference/l4d2-campaign-authoring.md` is the shorter synthesis.
- **Hammer++ I/O delimiter is a real failure mode.** Hammer++'s
  `Use special I/O delimiter (ESC)` (`IOParamNewDelimiter=1`) writes ESC-separated outputs;
  L4D2 expects commas and every output silently does nothing. This install had it set to 1
  and is now 0. `health` reports the setting; `read_vmf_lint` reports `io-esc-delimiter`;
  `normalize_vmf_io` rewrites an affected VMF and says why the next save will undo it.
- **Hammer++ health.** `health` reports `hammerplusplus.exe`, the settings file, the I/O
  delimiter and the x86/x64 caveat (L4D2 is 32-bit; current Hammer++ builds are x64, use the
  x86 build or the x86-64 beta).
- **FGD note.** The stock FGD omits `logic_script`; the lint tolerates it. The Tools++ FGD
  (`toolsplusplus.fgd` / `L4D2-FGD-Edits`) is the source for its extra entries.

## 0.0.81-alpha — 2026-11-18

- **Checkpoint doors use the names the engine looks up.** `checkpoint_exit` on the safe room
  being left and `checkpoint_entrance` on the one being entered. `checkpoint_exit_door` was
  close enough to look right and wrong enough that the transition logic could not find it.
  `read_vmf_lint` reports `l4d2-checkpoint-door-name`.
- **Door swing clearance.** `l4d2-door-swing-blocked` reports a prop within the leaf's width
  + 16 units of the hinge, the "door opens through the bench" bug.
- **Static prop collision audit.** `read_static_props` reads the compiled static-prop model
  set and reports models with no `.phy`; `read_model_info` now returns `hasPhysics` and
  `physicsPath`; `read_vmf_lint` reports `prop-static-no-physics` and
  `prop-static-not-solid`. `spawnflags 2` marks deliberate decoration. The campaign's trees
  and grass are decoration; buildings/props that must block are checked.
- **`write_vmf_terrain`.** One call builds a floor grid, a displacement on every top face,
  noise with a seed, and a sew. The underlying `write_displacement` / `sculpt_displacement` /
  `sew_displacements` remain the native path.
- **Boundary and detail pass.** Tree line plus a cliff band inside the skybox shell, 120
  grass props in the forest, stock facades/storefronts/dumpsters/lamps, deeper swamp, and
  the stock `mall_escalator` with **positive** roll (negative roll tilted it against the
  23-degree ramp).
- **Ten-guide research.** `docs/reference/l4d2-campaign-authoring.md` and
  `references/campaign/authoring-checklist.md` distil the campaign/addon, checkpoint/nav,
  finale, boundary, terrain, water and optimization advice, with the sources.

## 0.0.80-alpha — 2026-11-18

- **`preview_asset`: the eye.** A material is read through its VMT to the `$basetexture`
  VTF, decoded by the sidecar and returned as a real PNG over a checkerboard (no Pillow).
  A model is opened in HLMV and its viewport captured; stock VPK models are now accepted
  (HLMV previously refused every non-loose path). Use it before choosing a texture or a
  prop; a name is not a look.
- **`read_asset_catalog` sees the whole kit.** Categories now include building, roof,
  window, vehicle, foliage, street, interior, prop, fence, light, sign, terrain, escalator
  and stairs, and the reply carries material categories (brick, concrete, plaster, wood,
  metal, roof, tile, ground, grass, asphalt, water, glass, fabric, sign, building) with
  VMF-ready names. Bounds are returned for structural categories.
- **Terrain/water/boundary recipe.** `references/mapping/terrain-water-boundaries.md` gives
  the displacement order (`write_displacement` -> `sculpt_displacement` -> sew -> paint),
  the `func_water_analog` + `water_lod_control` contract, and the tree-line/facade/fog
  boundary rule.
- Campaign 002 gained stock building facades, storefront windows and doors, dumpsters,
  trash cans, street lamps, grass, a deeper swamp basin and a tree line at both map edges;
  the escalator is the stock `mall_escalator` on the 23-degree shaft, not four flat panels.

## 0.0.79-alpha — 2026-11-18

- **A rotating door's origin is its hinge.** `placeDoor` (`src/maps/typescript/vmf/door.ts`) turns
  `read_model_info` bounds plus an opening into the hinge origin and floor height. Both
  campaign checkpoint doors were at the centre of a 64-unit opening, so half the leaf went
  through the wall and half the doorway stayed open; they now hang two units inside the jamb.
  `read_vmf_lint` reports `l4d2-door-hinge-at-center`.
- **No-infected mode works without cheats.** `director_stop` is cheat-only and was ignored in
  a normal client, which put commons in the metro. Both maps attach a `logic_script` that
  sets `DirectorOptions.CommonLimit`, `MaxSpecials`, `TankLimit`, `WitchLimit` and
  `MobSpawnSize` to zero and re-applies them on a timer. The stock FGD does not declare
  `logic_script`; the lint now tolerates the class and its `vscripts` key.
- The `trigger_finale` model is a real stock asset (`models/props_placeable/radio_box.mdl`),
  not the FGD's absent `german_radio` default. The finale still needs a campaign-context test;
  the BTR escape remains the deterministic end.
- `read_vmf_lint`'s solid probe converts points to `srctools.math.Vec`; a list made every
  probe raise and return `None`, which is why the door/landmark rules silently passed.

## 0.0.78-alpha — 2026-11-18

- **Nav is generated on a dictionary-bearing BSP.** `run_nav_generate` now bakes the
  engine's string-table dictionary with a `-stringtables` changelevel *before* generating,
  so `savedBspSize` describes the file that ships. It returns `fresh`,
  `stringtableDictionary` and `shadowingArchives`, resolves bare add-on names against the
  game's `addons/`, and hides every installed VPK whose index contains the same map. The
  sidecar's `vpk_list` prefix filter was also returning nothing for a path prefix, which had
  made the shadow search silently ineffective. This is the root fix for the stale pair that
  produced "Map is unplayable".
- **The sky name carries its mode suffix.** Stock L4D2 maps store `sky_l4d_c1_1_hdr`, not
  `sky_l4d_c1_1`; the engine asks for `skybox/<skyname><side>.vmt`. `checkSkybox` groups by
  the full name, returns `suggested`, `write_vmf` stores it, and `run_compile` refuses a sky
  with no faces for the lighting mode it is about to build. The default sky is
  `sky_l4d_rural02_hdr`. This fixes the flat/void sky.
- **Asset discovery no longer needs a guessed name.** `read_game_content` accepts an empty
  pattern as a paged browse, and `read_asset_catalog` groups stock models into escalators,
  stairs, doors, vehicles, foliage, street, interiors, lights and signs, with hull bounds,
  plus every sky's LDR/HDR completeness and exact storable name.
- **Geometry that nav cannot cross is refused.** A `wedge` over 45 degrees and a stair rise
  over 18 units now fail unless `steep: true`; the message names the run/steps to use.
- **Lint catches door and landmark mistakes.** `l4d2-door-opening-too-wide` /
  `-too-narrow` compares the opening to the model's horizontal width;
  `l4d2-door-hinge-at-center` catches the door whose origin is in the middle of the opening
  (the origin is the hinge, so half the leaf goes through the wall); `l4d2-landmark-in-solid`
  ignores trigger/region volumes so it does not cry wolf.
- **Door placement is computed, not guessed.** `src/maps/typescript/vmf/door.ts` (`placeDoor`) turns
  `read_model_info` bounds plus the opening into the hinge origin and the floor height; the
  campaign uses it for both checkpoint doors. `read_vmf_lint` tolerates `logic_script`
  (the stock FGD does not declare it) so a VScript map is not reported as unknown.
- **No-infected mode works in a normal client.** `director_stop` is a cheat command and is
  ignored without `sv_cheats`; the maps now attach a `logic_script` that sets
  `DirectorOptions.CommonLimit/MaxSpecials/TankLimit/WitchLimit = 0` and re-applies it on a
  timer. The old `director_stop` output is gone.
- **Tool readout fixes.** `read_nav_dump` parses CRLF dumps (it returned zero areas on every
  real dump), and `read_bsp_entities` / `read_nav_dump` no longer treat an unparsed default
  `limit` as zero.
- **Canonical addon manifest keys** (`addontitle`, `addonauthor`, `addonversion`,
  `addonDescription`), and an engine-limits reference:
  `docs/reference/engine-limits-l4d2.md`.
- Campaign 002 now loads both chapters with no `NAV ERRORS`, uses stock escalator side
  panels on the 23-degree shaft, 16-unit stairs instead of a 51-degree wedge, 64x112 door
  openings around 58-unit doors, and a FINALE nav area at the BTR.

## 0.0.77-alpha — 2026-11-18

- **Nav generation now stages the BSP and nav mesh it actually produced.** The engine
  rewrites the BSP stringtable before writing the nav; the old tool returned only the nav,
  so a build paired a fresh mesh with a pre-generation BSP and the game reported
  "Map is unplayable". `run_nav_generate` now returns `bsp`, and the nav docs say to stage
  the pair and check `read_nav` for `fresh`.
- **`navSlopeLimit` is a tool argument.** L4D2's default rejects steep stairs and
  escalators; `navSlopeLimit: 0.5` allowed the 23-degree Moscow escalator to generate nav.
- Full findings from the first wish-to-campaign build are in
  `docs/reports/2026-11-18-wish-build-findings.md`.

## 0.0.76-alpha — 2026-11-17

- **The three new Hammer++ helpers were proven end to end.** A sealed probe map was built
  with `merge_solids` (two adjacent brushes to one), `move_to_surface` (a floating brush to
  the floor) and `create_instance_from_selection` (a brush extracted to a file, leaving
  `func_instance`). Stock vbsp then compiled it with exit 0; the only warning was the
  deliberately absent test material. The coverage table marks all three verified.

## 0.0.75-alpha — 2026-11-17

- **`references/mapping/level-design.md`.** Room and doorway sizes against the standing
  hull, one decision per room, cover heights, sightlines, verticality, lighting/weather and
  a first-chapter recipe that matches the campaign already proven in game. It is the layer
  between a wish and geometry: the tools measure, this page decides.
- The wish workflow and `SKILL.md` route a new build through it.

## 0.0.74-alpha — 2026-11-17

- **A wish-first campaign workflow.** `workflows/from-a-wish.md` turns a user's description
  into a spec (chapters, flow, mechanics, assets, done-means), then hands the spec to the
  build workflow. It requires every asset from `read_game_content`, every entity from
  `read_fgd_class`, and one evidence line per requested mechanic.
- The campaign checklist now opens with the brief and closes with per-wish evidence, so
  "map loads" cannot stand in for "the tank and the finale work". `SKILL.md` and README
  route a description through the new page first.

## 0.0.73-alpha — 2026-11-17

- **Three Hammer++ editing operations became one call each.** `merge_solids` replaces
  convex brushes with the one brush around them and refuses a non-convex or overlapping
  selection; `move_to_surface` drops or raises brushes to a traced floor or ceiling, with
  optional alignment to the surface; `create_instance_from_selection` writes a selection as
  an instance and leaves a `func_instance`, taking a brush entity whole.
- These were reachable through primitives before; they are helpers now, not new limits.

## 0.0.72-alpha — 2026-11-17

- **New troubleshooting page for mapping edits.** `troubleshooting/mapping-edits.md` covers
  a prefab pasted in the wrong place or invisible, a skewed texture, a moved brush that
  Hammer++ still draws at the old position, an overlay lost to a clip, and a brush entity
  that did not move. Each has symptom, cause, check and fix, with the tool that answers it.
- The stale capability list in `SKILL.md` is corrected: nav generation and model compilation
  are tools, and the unsupported list now names two-team rounds, a full Survival wave, the
  headless HLMV canvas and the genuinely manual design work.

## 0.0.71-alpha — 2026-11-17

- **Hammer++'s `vertices_plus` stays in step with geometry edits.** `transform_solids` and
  `move_vertices` move the exact face loop through the same matrix as the plane;
  `clip_solids` drops it from cut and surviving faces because their loop changed. Before
  this, a moved brush kept its old loop and Hammer++ would draw it where it used to be.
- Unknown Hammer++ root blocks still survive byte-for-byte; the coverage page now documents
  both behaviours.

## 0.0.70-alpha — 2026-11-17

- **`insert_prefab` now turns as well as moves.** It takes `rotate` (yaw degrees) and
  `pivot`; the whole fragment is transformed, including solids owned by brush entities.
  Point entities have their `origin`, `angles` and `angle` turned with the geometry, so a
  rotated prefab no longer leaves its entities facing the old way. Hidden solids and a
  nested `func_instance` still return warnings.
- The previous warning about brush-entity geometry not moving is gone because it now moves.

## 0.0.69-alpha — 2026-11-17

- **`insert_prefab` and `set_face_uv` were proven end to end.** A prefab brush plus an
  `info_target` was pasted into a copy of the test campaign, a face was given a skewed U/V
  pair, and vbsp compiled the map with no errors; the compiled BSP then loaded in game and
  was captured. The coverage table marks both verified.

## 0.0.68-alpha — 2026-11-17

- **`set_face_uv`: the face sheet's U/V vectors by hand.** `align_faces` derives axes from a
  mode, so it cannot make a deliberately skewed pair. The new tool writes the U and V
  vectors, their offsets and scales, and the side's `rotation`; an omitted vector keeps the
  face's current one. Geometry is checked untouched and the axes are checked against the
  same reader rules (no axis along the normal, no zero scale, no degenerate pair) before
  the write.

## 0.0.67-alpha — 2026-11-17

- **Coverage docs stopped claiming HLMV launch is missing.** `run_hlmv` launches the editor
  and `capture_window` returns its UI; only the 3D canvas needs an interactive desktop. The
  "genuinely missing" list now names that environment limit instead of an absent operation,
  and the mechanics table says the same.

## 0.0.66-alpha — 2026-11-17

- **`insert_prefab` validates what it appended.** A fragment pasted into a file without a
  trailing newline now starts on its own line, and the write is refused unless the target
  ends up with exactly the old entity count plus the prefab's root entities.

## 0.0.65-alpha — 2026-11-17

- **`insert_prefab`: paste a saved Hammer prefab into a map.** A prefab is a `.vmf`
  fragment, not a live `func_instance`. World brushes and root entities are inserted, every
  brush/side/entity id is remapped to a free one, and the fragment can be offset. Every
  inserted world brush is checked as a valid solid before the write.
- Brush-entity geometry is inserted but the offset is not applied inside it, and point
  entities without an origin cannot move; the tool returns a warning instead of pretending
  the whole fragment moved. The Hammer coverage table no longer has a `Prefabs` gap.

## 0.0.64-alpha — 2026-11-17

- **Split-screen was researched and tested.** The PC build has an unsupported
  `ss_enable 1` / `ss_splitmode 2` mode, usually driven by a community `split-screen.txt`,
  a controller and menu add-ons. Launching the map with `+ss_enable 1 +ss_splitmode 2` did
  not split the viewport here; the frame stayed single-player.
- `testing/multi-client.md` now separates the three paths: split-screen (one account, one
  client, unverified for two teams), a dedicated server with survivor bots and one client on
  Infected, and a second Steam account. Split-screen bypasses `No Steam logon` but does not
  by itself prove a Versus/Scavenge two-team round.

## 0.0.63-alpha — 2026-11-17

- **Multi-client testing was attempted and its limit documented.** Two clients start with
  `-multirun -windowed` (the second fails D3D in fullscreen), connect to the local listen
  server and load the map, but Steam drops the second with `No Steam logon` / failure code
  8: one account cannot authenticate twice. `-insecure` is not a workaround.
- New `testing/multi-client.md` lists the solo options: a dedicated server plus one client
  (survivor bots, client on Infected), a second Steam account, or split-screen; and says a
  single client only proves mode load/HUD, not a two-team round.

## 0.0.62-alpha — 2026-11-17

- **Survival's setup phase is documented.** Loading the map in `survival` gives the HUD but
  leaves the timer at `00:00.00`; the round needs a `trigger_finale` / `ForcePanicEvent`.
  Waiting 45 s without one produced no wave and no timer movement. `mechanics/survival.md`
  now says this explicitly, so a later test does not mistake the setup phase for a broken
  map or a finished wave.
- No functional changes.

## 0.0.61-alpha — 2026-11-17

- **Versus is verified to load.** The mission lists `hsmcp_test_m1` under `versus`, and
  `run_map_test` with `extraArgs: ["+mp_gamemode", "versus"]` loaded it in 33 s and ran
  `VSCRIPT: Running anv_versus.nut`. The map is playable with the same nav as coop. A
  single-player listen server does not populate both teams, so the full Versus HUD/round was
  not observed.
- New reference `mechanics/versus.md`: mission block, launch argument, the mode-script
  evidence, and the pitfall that Scavenge gas cans are map entities and show in Versus too.

## 0.0.60-alpha — 2026-11-17

- **Scavenge is verified.** The mission lists `hsmcp_test_m1` under `scavenge`, and the map
  has 16 `weapon_scavenge_item_spawn` points. `run_map_test` with
  `extraArgs: ["+mp_gamemode", "scavenge"]` loaded it in 32 s: the HUD showed
  `SCORE 0 / 16`, the `01:30.00` round timer, `SECONDS UNTIL ROUND BEGINS`, and a gas can in
  the frame. A full two-team round was not played.
- New reference `mechanics/scavenge.md`: mission block, the 16 gas-can points, the launch
  argument, HUD evidence, and the leak pitfall when a spawn sits outside the hull.

## 0.0.59-alpha — 2026-11-17

- **Survival mode is verified.** The mission file now lists `hsmcp_test_m1` under a
  `survival` mode, and `run_map_test` with `extraArgs: ["+mp_gamemode", "survival"]` loaded
  the map and showed the Survival HUD with the timer at `00:00.00` in 33 s. No special
  entity was needed beyond nav and a spawn; a full survival wave was not timed.
- New reference `mechanics/survival.md`: mission block, the launch argument, the HUD proof,
  and the pitfalls (`NAV ERRORS`, mission fallback, harmless `survival_record`).

## 0.0.58-alpha — 2026-11-17

- **Tanks and witches are verified.** Test timers at 12 s and 22 s issued
  `sv_cheats 1; z_spawn tank` / `z_spawn witch` from a `point_servercommand`.
  `run_map_test` matched `Damage Taken from "Tank"` in **59 s**, the log contains the
  calm-witch line, and the screenshot shows the death screen with the tank.
- The spawn and panic timers are now gated behind `HSMCP_SELFTEST`; a normal campaign build
  deploys them disabled, so the map does not spawn a tank on every load.
- New reference `mechanics/tanks-and-witches.md`: commands, the log lines that prove each
  entity, and the small-arena warning.

## 0.0.57-alpha — 2026-11-17

- **Crescendo/panic is verified in game.** The test map starts a panic event ten seconds
  after spawn with `director,PanicEvent`; the Director logs
  `STAGE_INITIAL_DELAY → STAGE_MEGA_MOB → STAGE_WAIT_FOR_COMBAT_TO_END → STAGE_DONE` and
  `run_map_test({ waitFor: "STAGE_DONE" })` matched in **51 s**. `ForcePanicEvent` produced
  the same stages.
- `OnPanicEventFinished` did not fire on this map, with either input, so the docs no longer
  present it as the only proof; the stage transition is the reliable evidence.

## 0.0.56-alpha — 2026-11-17

- **PANIC and TANK finale stages are verified in game.** The test finale runs
  PANIC → DELAY → TANK → DELAY → DELAY, then `HSMCP_ESCAPE_STARTED`,
  `HSMCP_ESCAPE_TOUCHED`, `Host_Changelevel` and the credits map in **137 s**. A final PANIC
  stage was replaced by DELAY: its commons did not clear and the stage hung. The TANK stage
  transitioned, but bots killing a tank is not proven.
- `verify-finale.mjs` now waits for `Host_Changelevel`, the line that actually appeared;
  `Map: credits` did not. The old wait caused a false timeout after the campaign had already
  reached credits.

## 0.0.55-alpha — 2026-11-17

- **`run_map_test` can install the BSP too.** `bsp` and `nav` are now both optional: the tool
  copies them beside the map, reports `bspInstalled`/`navInstalled`, and restores any
  previous files in a `finally`. The earlier `nav`-only version launched the main menu when
  the map itself was not installed.
- **Rain is verified visually.** A synthetic open-sky test map with `func_precipitation`
  loaded and the captured frame shows rain streaks. The same map's nav is `no-flow` (one
  area, no goal), so it still shows `NAV ERRORS`; that is a test-map nav defect, not a
  weather defect. The distinction is documented in `troubleshooting/nav-stale.md`.
- Fog was compiled and loaded but is not separately judged; the coverage says so.

## 0.0.54-alpha — 2026-11-17

- **`run_map_test` can install the nav with the map.** A loose BSP copied for a test does
  not bring its `.nav`, and the game opens on `NAV ERRORS — Map is unplayable!`. The new
  `nav` argument copies the mesh beside the map and restores the previous one in a
  `finally`; the result reports `navInstalled`.
- Found in the weather test: the first screenshot of the arena was an unplayable map with
  the nav error screen. Copying the nav fixed it. The finding is in
  `troubleshooting/nav-stale.md`.
- Weather entities were added and compiled, but the closed brick arena cannot prove rain or
  fog visually; that check needs an open-sky map and remains pending.

## 0.0.53-alpha — 2026-11-17

- **`write_skybox_copy`** (97th tool): the copy/scale/move half of a 3D skybox. It copies
  selected brushes at 1/16 scale around the map origin and moves them so the origin lands at
  `targetOrigin`, where `sky_camera` should sit. It warns when the map has no camera or the
  camera is elsewhere, and it refuses hidden or displaced brushes. Sealing the skybox area
  and choosing what to copy remain design work.
- With this, the only remaining limitation in the skill is 3D-skybox design; every Hammer
  operation has a tool.

## 0.0.52-alpha — 2026-11-17

- **`run_map_test` can show the agent the running game.** With `screenshot: true` it waits
  for the marker, lets the frame settle, captures the game window and returns a real MCP
  image block. The default method is `screen` because the game canvas is 3D; `window`
  (`PrintWindow`) produces a black canvas for the game renderer.
- Verified live: `run_map_test` matched `Host_NewGame on map hsmcp_test_m1`, captured a
  2560Ã—1440 frame after 2.5 s and returned a 2.7 MB PNG image block showing the campaign
  loading screen. The game process was stopped afterwards.
- The screenshot workflow is documented with the marker advice: match a post-load line such
  as `Loading: [0-9]`, not the first map-name line, before asking for a picture.

## 0.0.51-alpha — 2026-11-17

- **The agent can see a GUI.** `run_hlmv` now optionally captures the HLMV window and
  returns it as a real MCP image block; `capture_window` (96th tool) captures any window by
  process id or name. `window` mode uses `PrintWindow` and works while another window is in
  front; `screen` mode brings the window forward for a 3D canvas.
- HLMV launch fixed for this build: `VPROJECT` plus the game directory as cwd and a relative
  model path. `-game` produced `Unable to find gameinfo.txt`.
- Verified: HLMV launched on the compiled sample, the window title showed the model, and a
  real PNG image block came back. The 3D canvas is black on this sandbox desktop; that is an
  environment limit and is documented rather than claimed as a rendered model.

## 0.0.50-alpha — 2026-11-17

- **`run_hlmv`** (95th tool): launches the game's HLMV on one compiled model, after resolving
  it against the game's `models/` tree and refusing a missing file. It returns the process id
  immediately; HLMV is a GUI, so there is no screenshot and no machine-readable result.
  `read_model_info` remains the answer for bounds, sequences and materials.
- Verified live: the sample model compiled, HLMV opened on it (`processId` returned), and the
  test model directory was removed after the process was closed. Model preview is no longer
  a gap; only 3D-skybox layout remains in the skill's limitation list.

## 0.0.49-alpha — 2026-11-17

- **`export_vmf_map`** (94th tool): exports a `.vmf` to Valve's `.map` format 220. Every
  brush face keeps its three points, material, `uaxis`/`vaxis` and scale; every entity keeps
  its keyvalues and outputs. VMF-only data (visgroups, instances, displacements) cannot exist
  in the format and is reported as warnings instead of disappearing.
- With this, no Hammer parity row says "not covered". The remaining limitations are tracked
  in the skill coverage: HLMV preview, 3D-skybox layout and the checks that need a person at
  the screen.

## 0.0.48-alpha — 2026-11-17

- **Model authoring primitives** (91–93): `read_text_file` and `write_text_file` handle
  arbitrary QC/SMD/VMT source text with no template, and `run_studiomdl` compiles a QC with
  the game's own `studiomdl.exe`, reads `$modelname`, and proves the `.mdl`, `.vvd`, `.vtx`
  and `.phy` exist instead of trusting the exit code.
- Verified in game with Valve's `wood_railing001.qc` sample: compiled in **395 ms** into
  `models/hsmcp_test/rail.mdl` (1,864 bytes) plus `.vvd`, `.vtx` and `.phy`. The test model
  directory was removed afterwards; the source sample was not modified.
- Model authoring is no longer a gap: the remaining model-related gap is launching HLMV to
  preview a compiled model.

## 0.0.47-alpha — 2026-11-17

- **`run_build_cubemaps` can pack the result into a copy of the map.** `pack: true` with
  `outBsp` writes a new `.bsp` containing the built `.vtf` files and reports the pakfile
  count and how many entries were added. Nothing is packed unless asked; the game install
  is still restored.
- Verified in game: an HDR build packed one new entry into the copy, which then held six
  pakfile entries (five `.vtf`, one `.dct`). The generated copy and the materials directory
  were removed after the check.

## 0.0.46-alpha — 2026-11-17

- **`run_build_cubemaps`** (90th tool): builds a map's cubemaps with the engine's own
  `-buildcubemaps` launch mode — load the map, capture every sample, write `.vtf`, quit.
  Supports HDR, LDR or both, copies the files out, and restores the map, materials
  directory and hidden add-ons in a `finally`. Verified on the test campaign: HDR in 29 s
  (`c0_0_64_hdr.pwl.vtf`, 76,536 bytes), LDR in 24 s (`c0_0_64.pwl.vtf`, 4,968 bytes), both
  modes in one call; the game install was left clean.
- The engine launch mode replaces the earlier attempt to inject `point_servercommand` /
  `point_clientcommand` + `logic_auto`: that path logged an empty ` is not writable!!!`
  even with the original map name and a writable materials directory.
- The test campaign now compiles one `env_cubemap` at the arena centre, so the map has a
  non-empty CUBEMAPS lump to build.

## 0.0.45-alpha — 2026-11-17

- **README rewritten for readers, not maintainers.** It now answers what the project is,
  what an agent can do with it, what is required, how to install it, a typical campaign
  workflow, where the documentation is and what state the project is in. The internal
  architecture diagram, design-rule list and root-file table were removed; the root-file
  table moved to `CONTRIBUTING.md`, where contributor material belongs. The status is stated
  as alpha only, without a list of what is proven or finished.
- No functional changes.

## 0.0.44-alpha — 2026-11-17

- **The repository root is now a documented, tested set.** README lists the job of every
  tracked root file, and `test/support/structure.test.ts` fails when a new tracked file
  appears at the root without being added to the allowlist and the table. Machine-specific
  files (`.mcp.json`, `config.json`) and generated trees (`dist/`, `node_modules/`,
  `campaigns/`, `.develop-diary/`, `.hammer-mcp/`) are ignored by design, not clutter.
- Audit result: no redundant tracked root files. The config, tsconfig, lockfile, licence and
  history files all have a job; nothing was deleted.

## 0.0.43-alpha — 2026-11-17

- **Every experiment now has to leave a document for the agent.** The diary records the
  process; `skill/l4d2-hsmcp/troubleshooting/` and `references/` are what the agent reads
  while working: symptom → cause → check → fix, what each error means, what it affects, and
  what is verified in game versus static-only. Rule 14 in the diary and CONTRIBUTING.
- **The game install is cleaned after every run.** Test maps, `materials/maps/<test>/`,
  `.nav`, VPKs and backups are removed; modified originals are restored and checked. Rule 15
  and `references/testing/game-environment-cleanup.md`, with the checklist.
- **Cubemap findings documented.** `env_cubemap` is an internal, compile-time entity: Valve
  L4D2 maps have none in the entity lump but do have a non-empty CUBEMAPS lump, and injecting
  one into a compiled BSP logs `Attempted to create unknown entity type env_cubemap`. The
  `buildcubemaps` checklist, the meaning of the default-cubemap lines, the
  `is not writable!!!` errors and the add-on shadowing case are in
  `troubleshooting/cubemaps-do-not-build.md`. A complete `.vtf` build is still **not
  verified**; no test artefact was left in the game.

## 0.0.42-alpha — 2026-11-17

- **`edit_bsp_entities`** (89th tool): adds, updates or removes entities in a compiled
  `.bsp`. The new entity text is appended and only lump 0's directory entry moves, so the
  pakfile, brush data and lighting stay where they were. Compiled outputs are ordinary
  keyvalues. This is the primitive `buildcubemaps` needs: `point_servercommand` plus
  `logic_auto` in a copy of the map, without recompiling it. Refuses a compressed entity
  lump, an empty op list, and a result with no worldspawn; verified on the fixture BSP that
  the header points at the appended lump and the map still reads back.
- The compiled entity lump leaves `primitives.md`'s gap list. The remaining real gaps are
  the engine cubemap step and model authoring.

## 0.0.41-alpha — 2026-11-17

- **`subdivide_displacements`** (88th tool): Hammer's Subdivide. Raises a displacement's
  power from 2 or 3 to 3 or 4, samples the old grid bilinearly so the silhouette survives,
  rounds alpha, renormalises normals and keeps non-walkable triangle tags non-walkable. The
  warning names the seam that may crack if its neighbour was not subdivided, and the result
  is read back to prove power and vertex count. With this, `.map` export is the only Hammer
  operation still marked "not covered".
- The diary now states how proof works: file-format changes are proved by static readers and
  tests, but visuals and runtime behaviour are only `verified` after a game run. A batch of
  game checks is pending for weather, clone/skybox, exact alignment, mission extras and
  subdivision; none of them is called verified yet.

## 0.0.40-alpha — 2026-11-17

- **`copy_face_alignment`** (87th tool): Hammer's copy alignment. Copies one face's exact
  `uaxis`/`vaxis` -- direction, offset and scale -- onto selected faces, optionally with the
  material and an explicit lightmap scale. The axes are not recomputed from each target's
  normal, so brick carries on from the same place instead of restarting; faces pointing a
  different way are reported, and axes the reader rejects are refused. `FaceSelector` gained
  `sideIds`, so a caller can name one exact target face rather than a whole solid.
- The parity table's "Alt+click (copy alignment)" gap is closed; displacement subdivision
  and `.map` export are the two remaining "not covered" rows.
- This is the third named gap closed under the no-templates rule, after `set_worldspawn`
  and arbitrary mission keys.

## 0.0.39-alpha — 2026-11-17

- **`write_campaign` accepts arbitrary keyvalues at mission, mode and chapter level.** Its
  structured fields covered `Name`, the title, the author and the convar block, and nothing
  else: another menu. The `keyvalues` fields now write `Version`, `VersusCompletionScore`, a
  mod's own keys, anything the format allows. Structural keys keep their dedicated fields and
  are refused there, so the writer cannot emit two conflicting copies.
- The mission format is no longer listed as a gap in `primitives.md`; the remaining real
  gaps are the engine cubemap step, writing a compiled BSP's entity lump, model authoring and
  exact face-alignment copying.

## 0.0.38-alpha — 2026-11-17

- **The project rule is now written down: hands untied, not a menu.** An agent must be able
  to do everything Hammer++ can and more through general operations, not choose from
  prepared answers. `CONTRIBUTING.md` (rule 4), the README design rules and
  `skill/.../references/tools/primitives.md` state it: every shortcut must sit on a
  reachable primitive, an enum may only mirror the engine's complete list, and a missing
  capability is a named gap rather than a canned subset.
- **`set_worldspawn`** (86th tool): sets or removes any key on `worldspawn`, not the four
  `set_map_properties` knows. `worldspawn` is not an `entity` block, so `edit_vmf` could not
  reach it; that made the four-key tool a menu. `id` and `classname` stay protected, every
  change is reported, and the brush count is checked before writing.
- `set_map_properties` is now explicitly a shortcut over `set_worldspawn`, not the limit of
  what can be set.

## 0.0.37-alpha — 2026-11-17

- **`clone_solids`** (85th tool): Hammer's copy/paste. Copies selected brushes with fresh
  solid and side ids while keeping materials, texture axes and smoothing groups byte for
  byte, and can apply one move, rotation, scale or mirror to the copy. Copying plus scaling
  is the missing half of the 3D skybox workflow; sealing and layout remain manual. Hidden
  and displaced brushes are refused, `count` cannot be combined with a transform, and every
  copy is checked as a solid before the write. Verified on the campaign map: 37 solids in,
  38 out, the copy valid.
- `transform_solids` and `clone_solids` now share one matrix builder, so a pivot cannot mean
  two different things in two tools.
- The parity table covers Copy/Paste; the 3D skybox moves from "copy gap" to "layout gap".

## 0.0.36-alpha — 2026-11-17

- **`write_weather`** (84th tool): adds rain, snow, ash or a particle variant as a
  `func_precipitation` volume, and distance fog as an `env_fog_controller`. The precipitation
  types come from the stock FGD, the brush is checked by `read_vmf_solids`'s reader, and a
  second fog controller or an inverted fog range is refused. Static checks only: whether the
  weather looks right is an eye question, and the page says so.
- **The coverage tables no longer understate what exists.** `arch`, `sphere`, `torus`,
  `cone` and `stairs` were already in `write_vmf_solid`; the skill still called arch/torus a
  gap. The instances row now mentions `write_instance`, and a duplicate weapons row is gone.
- **The Hammer parity page stopped naming machines this project does not use.** It said the
  compilers run under Wine, cubemaps need `gmod-mcp`, and the server never talks to a live
  engine — all false for a Windows-only L4D2 toolkit that already runs the game.

## 0.0.35-alpha — 2026-11-17

- **Conventional Commits are a written project rule.** `CONTRIBUTING.md` and diary rule 11
  spell out the format: `type(scope): imperative summary`, allowed types, an optional scope,
  a body that explains why, and `!`/`BREAKING CHANGE:` for a break. A subject that does not
  parse is a defect even when the change is right.
- Two decisions shared the ID D33; the language decision is now D61 and the correction is
  recorded as D60.

## 0.0.34-alpha — 2026-11-17

- **CI runs on the machine the project targets.** The workflow moved from `ubuntu-latest`
  to `windows-latest` and from Node 20/22 to 22/24, and the pass-floor check is a `pwsh`
  step instead of `bash`. It now tests the platform the toolkit actually drives.
- **The suite no longer needs the Python sidecar to check VMF writes.** The instance and
  skybox tests assert the written VMF text directly, so a bare runner can prove the tools
  without a sidecar it does not have. This was the Ubuntu failure.
- **The layout rules are enforced by tests.** `test/support/structure.test.ts` fails the
  build on a loose `.test.ts` at the test root, an unlisted or empty test directory, a flat
  file in `docs/`, a `docs/` directory without an index, or a broken relative link in the
  README, `docs/` or the skill.

## 0.0.33-alpha — 2026-11-17

- **`write_sky_camera`** (83rd tool): places the single `sky_camera` a 3D skybox needs, with
  its scale, refuses a second one, and warns when the map has no `skyname`. The 3D skybox is
  now `partial` in the Hammer coverage: the camera is a tool, copying and scaling the
  geometry is still manual.
- **The project is organised into logical directories.** `docs/` is split into `campaign/`,
  `map/` and `reference/` with an index; `test/` now mirrors `src/` (`bsp/`, `vmf/`, `space/`,
  `render/`, `compile/`, `campaign/`, `kv/`, `tools/`) instead of 80 files in one folder, with
  `test/README.md` stating the rules. All imports, fixture paths and cross-links were updated;
  the suite still passes at 1055 tests.
- The diary rules now say it for every future change: a flat dump of files is a structural
  defect, and moving a file includes updating every link in the same commit.

## 0.0.32-alpha — 2026-11-17

- **`write_instance`** (82nd tool): places a `func_instance` from an instance `.vmf`, with
  origin, angles and fixup style. The file is resolved next to the target map and read first —
  a missing instance is an error, not an empty object — and nested instances are reported.
  Tested on the fixture: one solid, one entity, the entity appears in `read_vmf` with
  `fixup_style "1"`; a missing file is refused.
- Instances leave the Hammer gap list: reading (`collapseInstances`) and writing both exist.
  The remaining gaps are 3D skybox, engine cubemap building, arch/torus and model authoring.

## 0.0.31-alpha — 2026-11-17

- **`write_overlay`** (81st tool): puts an `info_overlay` decal on a brush face from a side id,
  a point on the face, a material and a size. The format is read from Valve's own
  `sdk_content/mapsrc/styleguide_urban.vmf`; the tool computes the basis normal/U/V, checks
  that the point is on the plane, and adds the entity. Tested on the campaign VMF: `side 3`,
  `decals/blood1`, 64Ã—64 → normal `0 0 1`, four corners, `lint 0`.
- Hammer's overlay tool is no longer a gap in `hammer-coverage.md`; an in-game look at the
  decal is still pending. The skill's Hammer-tab map gained the overlay row.

## 0.0.30-alpha — 2026-11-17

- The project goal is recorded in the charter and the diary: the agent must have **all** of
  Hammer++ and more. `references/mapping/hammer-coverage.md` is the scorecard: every feature,
  its tool, and an honest `verified` / `tool` / `gap` status.
- `read_game_content` gains `kind: "sound"` — the sound browser (635 `ambient` files on this
  install), alongside materials, models with sizes, and particles.
- The coverage page names the real gaps: overlays/decals, instances/prefabs writing, 3D
  skybox, building cubemaps in the engine, arch/torus primitives, and model authoring.

## 0.0.29-alpha — 2026-11-17

- The skill gains `references/mechanics/crescendo-and-panic.md`: the `func_button` /
  `trigger_once` → `director ForcePanicEvent` wiring, `OnPanicEventFinished`, and the nav
  Battlefield (256) / Battlestation (32) split, with the automated test recipe. Entity names
  are read from the installed FGD; the play test is still pending.
- A project rule now says the agent's documentation is part of the product: every error,
  command, self-test recipe, asset and mechanic needs a page, and a question the agent had to
  ask is a documentation gap to close the same day.

## 0.0.28-alpha — 2026-11-17

- The skill gains `references/mechanics/weapons-and-items.md`: all 37 `weapon_*` spawn classes
  read from the installed FGD, grouped by tier and use, plus the placement rules — spawn on a
  nav area, not inside the floor, and do not give `Must Exist` to safe-room items because it
  duplicates them after a transition.
- The mechanics table records the class list as verified and the placement as documented but
  not yet play-tested.

## 0.0.27-alpha — 2026-11-17

- **The finale is a real custom finale now.** `trigger_finale` type 2 loads
  `scripts/vscripts/<mapname>_finale.nut` automatically; the script declares an
  `A_CustomFinale_StageCount` list (PANIC/DELAY/TANK/SCRIPTED) and receives
  `OnBeginCustomFinaleStage`. After the last stage the trigger fires `FinaleEscapeStarted`,
  which opens the escape point.
- The test campaign's script runs two DELAY stages (a shipping finale would use PANIC and
  TANK), and the verification passes: `[HSMCP] finale stage 1/2` → `HSMCP_ESCAPE_STARTED` →
  escape touch → `Map: credits` at 70 s.
- Type 0 is gone from the test map: it starts but has no stage list and never reaches the
  escape phase.
- `FinaleEscapeFinished` alone still does not end the campaign even after the escape phase, so
  the test harness adds `changelevel credits` on the escape trigger. A shipping campaign would
  fire the input from a rescue vehicle script.
- The skill gains `references/campaign/custom-finale.md` with the stage table, the callback,
  the escape wiring and the type-0 warning.

## 0.0.26-alpha — 2026-11-17

- The skill gains `references/testing/live-debugging.md`: how an agent runs the game itself
  (`run_map_test`, `-condebug`, `+sv_pausable 0`, `+sv_cheats 1`), moves survivors
  (`WarpAllSurvivorsToCheckpoint` vs `WarpAllSurvivorsToFinale`, why `setpos` in a config
  silently does nothing), fires entity inputs, plants markers, and the recipes for testing a
  transition, a finale, nav attributes and spawning. It also names the false passes: a stale
  log, `Mission credits` at startup, and `Host_NewGame` versus `Map:`.

## 0.0.25-alpha — 2026-11-17

- **The campaign is completable again, and this time it is verified.** A 768Ã—768 arena with
  four cover pillars was added south of the main room; nav grew from 12 to 38 areas per map,
  and `MOB SPAWN ERROR` / special-spawn failures dropped to zero once the Director's safety
  range was lowered. The safety ranges are per-chapter mission convars, and `write_campaign`
  / `read_campaign` now read and write the `convar` block.
- The standard finale still never reaches its escape phase, so the test map ends with a
  deliberate `point_servercommand changelevel credits` from the escape trigger. That is a
  scripted end for the harness, not a template; a shipping campaign needs a VScript finale.
- Victory is verified by the credits map loading: `---- Host_Changelevel ----` then
  `Map: credits`, at 66 seconds. `Map:` is a changelevel; `Host_NewGame on map credits` is a
  direct `map` command, and `Mission credits ver 1 loading...` is startup noise.
- `verify-finale.mjs` waits for `Map: credits`. The mechanics table marks the finale victory
  verified with a scripted end, and the Director-driven escape phase still `not yet`.

## 0.0.24-alpha — 2026-11-17

- The nav-attribute trap is documented and fixed in the test map: FINALE must be applied
  liberally, while BATTLEFIELD stops infected spawning for as long as survivors stand in it.
  The finale corridor was both, so the Director had an empty spawn set. Battlefield is gone;
  FINALE now covers the whole eastern half.
- `info_zombie_spawn` points moved from between nav areas to two area centres.
- The remaining spawn blocker is the Director's safety range: on a ~700-unit map every area is
  closer than `z_spawn_safety_range` / `z_finale_spawn_safety_range` /
  `z_finale_spawn_mob_safety_range`. Setting them to 100 dropped `MOB SPAWN ERROR` from ~1800
  to ~60 in the first seconds and removed special-spawn failures, but a map this small still
  starves the Director later. The convars and the mission `convar` block are in the docs.
- `read_nav_dump` decodes the full spawn-attribute set (empty, battlestation, battlefield,
  rescue vehicle, rescue closet, no-mobs) instead of only checkpoint/finale.
- Victory is still not automated: the finale starts and the escape trigger fires, but the
  campaign does not reach the credits map. The user's observation stands — a stats crawl or
  credits means the survivors escaped; the correct marker is `Host_NewGame on map credits`,
  not `Mission credits`.

## 0.0.23-alpha — 2026-11-17

- **Correction: the finale victory is not verified.** 0.0.20 claimed it from
  `Mission credits ver 1 loading...`, but the engine loads every mission file at startup,
  credits included. The real marker is the map starting: `Host_NewGame on map credits`. A
  rerun with that marker did not win: `Finale started` and `HSMCP_ESCAPE_TOUCHED` appear,
  the credits map does not.
- The standard finale cannot spawn: 1662 `MOB SPAWN ERROR` and 47
  `Director failed to spawn a special` lines. `AdvanceFinaleState` on a timer did not move it
  to the escape phase. The map needs a real combat area with spawnable nav, then waves.
- `run_map_test` truncates `console.log` instead of deleting it. A delete that silently leaves
  yesterday's lines made a wait-for match return in five seconds on a stale marker.
- The finale map gets a Battlefield nav region; the spawn errors remain, so the region alone is
  not the fix.
- `verify-finale.mjs` now waits for `Host_NewGame on map credits`, not `Mission credits`.
  The mechanics coverage table marks the finale as start/escape verified, victory not yet.

## 0.0.22-alpha — 2026-11-17

- `read_game_content` now browses assets the way Hammer's tabs do, with the numbers that
  matter: `details: true` on a model returns its hull bounds (`mins`, `maxs`, `size`) — the
  size the model viewer shows and the number needed before placing a building — and
  `kind: "particle"` lists `.pcf` files for the Particle Browser. Verified against the
  install: 246 `props_urban` models with sizes, 52 particle systems.
- The skill gains `references/mapping/hammer-tabs.md` (every Hammer++ tab mapped to the tool
  that replaces it, and recipes for roads, skyboxes, buildings and street props) and
  `references/mechanics/coverage.md`, an honest table of which L4D2 mechanics are verified and
  which are still `not yet`.
- Mechanics coverage is now the project's definition of done: a row moves to verified only
  with in-game evidence. The open rows are the next blocks — spawn areas and waves, weapons
  and items, crescendos, tanks and witches, Scavenge/Survival/Versus, weather, VScript waves,
  displacements and instances.

## 0.0.21-alpha — 2026-11-17

- **`write_vscript`** (80th tool) writes a L4D2 `.nut`, refuses unbalanced braces, warns
  about Lua habits (`local`, `end`, `--[[`) and about a missing `printl`/`Msg` banner, and
  can attach the script to a map by adding a `logic_script` entity with `vscripts` set to the
  file's base name. A compiled map is refused by name, like every other `.vmf` tool.
- The scripting reference now points at the tool, so an agent can ship a script and attach it
  without hand-editing the VMF.

## 0.0.20-alpha — 2026-11-17

- **The finale is verified end to end.** `verify-finale.mjs` deploys a self-test build, starts
  the finale (`Finale started`), warps the team into the corridor, and the escape trigger
  fires `FinaleEscapeFinished`; the engine then loads `Mission credits`. That credits load is
  the victory marker.
- `env_outtro_stats` is presentation, not the win: `OnOuttroStatsDone` did not report during
  the run, and the campaign completed anyway. The docs and the skill now say so.
- The test escape zone moved into the finale corridor, so the warp lands inside it; the
  self-test uses `WarpAllSurvivorsToFinale` and `+sv_pausable 0`.
- Gate G is complete: spawn, bots, chapter transition, finale start, escape, victory/credits.
  What remains is combat quality: this tiny map cannot spawn a mob
  (`Director failed to spawn a special`), so waves and specials are the next block, not a
  completion blocker.

## 0.0.19-alpha — 2026-11-17

- **`run_nav_generate`** (78th tool) wraps the whole nav loop: loose copies, the VPK moved
  aside, `sv_cheats 1` + `nav_edit 1`, launch, wait for the mesh, collect `.nav` and the
  engine dump, clean the rotating backups, restore the config and the archives. It returns
  the mesh size, the dump, the decoded verdict and the flow warnings. Verified on both maps
  of campaign 001: `playable`, 12 areas, no flow warnings, everything restored.
- **`run_map_test`** (79th tool) launches an installed map with `-condebug`, waits for a
  console pattern, closes the game and returns the match and log tail. It is the automated
  half of a play test.
- The finale starts without a human: `trigger_finale` **type 0** plus `ForceFinaleStart`
  produces `Finale started`; type 2 without a finale script starts nothing. A finale map also
  needs the disabled arrival `info_changelevel` — without it the Director reports
  `No exit checkpoint could be found`. The lint gains
  `l4d2-finale-no-arrival-changelevel`, and the incorrect `l4d2-finale-type-standard` warning
  is gone.
- The escape trigger is touched after the warp (`HSMCP_ESCAPE_TOUCHED`), but victory and the
  outtro are not reached yet: the standard finale cannot spawn a mob (`MOB SPAWN ERROR`) on
  this test map, so its state machine does not advance to the escape phase. That is the next
  block: a combat area with spawn nav, then waves/rescue.
- `Director.WarpAllSurvivorsToCheckpoint()` fails on a finale map (no exit checkpoint); the
  self-test uses `WarpAllSurvivorsToFinale()`. `run_map_test` accepts `extraArgs`, used with
  `+sv_pausable 0 +sv_cheats 1` so an unfocused game does not pause.

## 0.0.18-alpha — 2026-11-17

- **The chapter transition is verified end to end without a human.** The engine needs two
  things, not one: every survivor inside the `info_changelevel` volume **and** the checkpoint
  door closed (`CheckpointDoorClosed`). `verify.ps1` builds with `HSMCP_SELFTEST=1`, the map's
  timer warps the team into the safe room and closes the door, and the game loads
  `hsmcp_test_m2` — recorded as `transition: PASS`.
- `read_nav_dump` (77th tool) parses the engine's `<map>_nav.txt`, decodes CHECKPOINT,
  PLAYER_START, FINALE and the escape route, and returns a `playable` / `no-goal` / `no-flow`
  / `empty` verdict.
- `read_vmf_lint` gains the L4D2 campaign rules: `trigger_changelevel`,
  `l4d2-changelevel-no-landmark`, `-landmark-missing`, `-no-brush`, `-no-checkpoint-door`,
  `-no-checkpoint-nav`, `l4d2-finale-type-standard`, `l4d2-no-director`. Three new tests.
- `run_vtf_convert` is registered again: it was defined and documented but never added to the
  tool list, and its argument still carried the Wine-era `Z:` prefix, which is wrong on
  Windows. It now passes the native path.
- Cleanup from the dead-code audit: unused imports in fourteen tool modules, dead constants
  (`LUMP_PAKFILE`, `MASK_NAMES`, the unused `.lmp` test path), the `garrys-mod` keyword, and
  stale GMod/Lua/Linux wording in descriptions and docs. The GMod-era measurement pages now
  carry a historical banner.
- The skill gains `references/mapping/editor-and-fgd.md` (Hammer++, Tools++ flags,
  L4D2-FGD-Edits and the rule that only the stock FGD is a shipping authority) and
  `references/testing/console.md` (nav/entity commands, `-condebug`, and why `setpos` in a
  config silently does nothing).

## 0.0.17-alpha — 2026-11-17

- The agent skill is added at `skill/l4d2-hsmcp/`, structured for progressive disclosure:
  a short `SKILL.md` router, then `references/` (campaign, nav, scripting, mapping,
  compiling, tools), `workflows/`, `troubleshooting/` and `checklists/`. `opencode.json`
  points at it so it is available in this repository.
- The skill documents only what the project has verified — mission rules, the safe-room
  transition, nav attributes and flow, the finale inputs, add-on VScript, the tool catalogue —
  and names what is not built yet instead of inventing it.
- Campaign 001: the checkpoint door stood on a solid wall. The corridor now ends in a real
  doorway and a safe room behind it, with the changelevel volume over the room floor. Nav was
  regenerated: 12 areas per map, CHECKPOINT on both safe rooms, FINALE in the radio corridor,
  and the flow path reaching the safe room.

## 0.0.16-alpha — 2026-11-17

- A chapter transition needs more than `info_changelevel`: a `prop_door_rotating_checkpoint`
  must exist (without one the changelevel never spawns), and the nav areas must carry
  CHECKPOINT, with PLAYER_START on the first map. `func_nav_attribute_region` applies those
  attributes during generation, and the `<map>_nav.txt` dump proves it: `0x800` is CHECKPOINT,
  `0x40` FINALE, and `0x20000000` marks the computed flow path.
- Campaign 001 now has all of it: a checkpoint door at the exit and at the second map's start,
  Mission Start + Checkpoint on the spawn area, Checkpoint in the exit corridor and Finale in
  the radio corridor. Nav regenerated with those attributes and the flow path present.
- `docs/campaigns.md` records the three non-optional requirements and explains why bots run
  ahead: they path to the goal area, not to the player.
- `nav.ps1` captures each generation's console log and reports flow and checkpoint errors, so
  a mesh that exists but has no goal is caught without a play test.

## 0.0.15-alpha — 2026-11-17

- An add-on VPK can carry VScript: `scripts/vscripts/hsmcp_finale.nut` is packed into the
  campaign, attached through a `logic_script` entity and verified in the running game — the
  `[HSMCP] hsmcp_finale loaded` banner appears in `console.log` with `-condebug`.
- The finale is now completable with entities: `trigger_finale` type 2 starts on **+use**,
  `FinaleStart` enables an escape `trigger_multiple` after ten seconds, and its `OnStartTouch`
  fires `FinaleEscapeFinished` and the outtro stats — the same inputs the Authoring Tools'
  rescue template uses. Stock campaigns never use type 0, so the earlier standard-finale
  attempt was replaced rather than tuned.
- `docs/campaigns.md` gains "The finale" and "VScript in an add-on", with the exact inputs and
  the console-log check.
- Campaign 001: exit corridor and changelevel (0.0.14) plus this finale; both maps rebuilt,
  nav regenerated (1346 bytes, fresh) and the 7-entry archive redeployed.

## 0.0.14-alpha — 2026-11-17

- Chapter transitions use L4D2's own mechanism: an `info_changelevel` brush with `map` and
  `landmark`, plus a matching `info_landmark` in both maps. Every stock chapter works this
  way; `trigger_changelevel` exists in `base.fgd` but is not part of the campaign flow, which
  is why the test campaign loaded and never advanced.
- Campaign 001 gets a visible exit: an east-wall doorway, a lit corridor and the changelevel
  brush at its end, replacing the invisible trigger brush. Both maps were rebuilt, nav was
  regenerated (1346 bytes, fresh against the new `.bsp`) and the archive redeployed.
- `docs/campaigns.md` gains "Chapter transitions" and "The finale": all stock finales use
  `trigger_finale` type 2 (Custom) with a VScript, so a script-free finale is still open.

## 0.0.13-alpha — 2026-11-17

- The upstream credit names the original developers' studio, **Project Society Studio**, and
  stops there: the README does not restate a copyright line, because `LICENSE-MIT` already
  carries the MIT notice verbatim.

## 0.0.12-alpha — 2026-11-17

- README drops the "What works today" feature table. The project has only just entered
  development, and the page now says so plainly: the map and campaign pipeline is the first
  piece being built, and the feature set will keep expanding.
- Upstream credit names **Project Society Studio**, which is how the original authors identify
  themselves; the MIT notice in `LICENSE-MIT` is unchanged.

## 0.0.11-alpha — 2026-11-17

- README gains a full Requirements section: L4D2 (app 550) and its Authoring Tools (app 563),
  Node, pnpm, Python/srctools, Windows, disk; recommended Hammer++ and standalone Tools++,
  the VTF tools, Steam for nav and testing; and the agent side (MCP client, skill,
  permission to run local tools and launch the game once per map for nav).

## 0.0.10-alpha — 2026-11-17

- README rewritten around what this project is: an agent toolkit for Left 4 Dead 2 maps,
  campaigns, VScripts, models and addons. It states the early-development status, how the
  pieces fit together, what works today and what is planned.
- `docs/campaigns.md` added: mission format and naming rules, addon layout, nav generation,
  deployment, and the checks `check_campaign` performs.
- Provenance points at `Sycatle/hammer-mcp`, the upstream this fork grew from; the MIT
  notice and copyright remain in `LICENSE-MIT`.

## 0.0.9-alpha — 2026-11-17

- Gate F answered: `nav_generate` runs in the client's listen server, not a dedicated
  binary, and it requires `sv_cheats 1` **and** `nav_edit 1`; without `nav_edit` it does
  nothing. The map must be loose, because a `.nav` cannot be written beside a map inside a
  VPK.
- `campaigns/001-hsmcp-test/nav.ps1` automates the loop: loose maps, generate, collect
  `nav/`, restore the game config, re-pack and deploy.
- Both maps now carry analysed nav meshes (version 16/14, `savedBspSize` matches), and the
  addon has 6 entries (two maps, two navs, mission, manifest).
- A transition needs a landmark: both maps carry `info_landmark landmark_transition` and
  `trigger_changelevel.landmark` points at it.

## 0.0.8-alpha — 2026-11-16

- The project moved to its own repository, `NexPG/L4D2-HSMCP`, with the full history. The
  old fork's remote is gone; metadata, clone URL and CI badge point at the new home.
- The upstream MIT notice and the provenance in `NOTICE` stay exactly where the licences
  require them.

## 0.0.7-alpha — 2026-11-16

- Campaign metadata is now shaped the way L4D2 matches it: the mission file's base name
  equals the VPK's (`hsmcp_campaign.txt` in `hsmcp_campaign.vpk`), `"Name"` is alphanumeric,
  and `"Image"` is set. The addon manifest carries `addonSteamAppID 550` and
  `addonContent_Campaign 1`.
- The staging tree is cleaned before a rebuild, so a renamed mission cannot survive and
  register a second campaign.

## 0.0.6-alpha — 2026-11-16

- `campaigns/` is ignored as a directory (root-anchored `/campaigns/`), not merely for the
  files inside it.
- Deployment keeps exactly one campaign in the game: the build removes earlier
  `hsmcp*.vpk` archives from `left4dead2/addons/` and copies the new one as
  `hsmcp_campaign.vpk`. History stays in the numbered campaign directories, where any run
  can be rebuilt and deployed again.

## 0.0.5-alpha — 2026-11-16

- Test campaigns are local only (`campaigns/` is ignored) and live in numbered directories:
  a README stating the date, project version, what was attempted and what came out, plus
  the source maps, staging tree, build script and packed VPK.
- The build script deploys the archive to the game's `left4dead2/addons/`, so a campaign
  can be opened in the game directly.
- `001-hsmcp-test` re-laid out under that convention.

## 0.0.4-alpha — 2026-11-16

- First campaign built through the tools: two sealed chapters with a transition and a
  finale, a mission file, an addon manifest and a packed VPK. `check_campaign` passes on
  the unpacked tree and on the archive itself.
- `campaigns/hsmcp-test/` keeps the source `.vmf` files, the mission and a `build.mjs` that
  reproduces the build; compiled maps and the VPK are build output.

## 0.0.3-alpha — 2026-11-16

- `run_vpk_pack`: packs a staging directory into an addon VPK with the game's own
  `vpk.exe`, writes the addon manifest when given one, and reads the archive back through
  the sidecar to prove every staging file made it in. Overwrites only on request.
- The pack output is an ordinary L4D2 addon tree: `addoninfo.txt`, `missions/`, `maps/`,
  `materials/vgui/maps/`.

## 0.0.2-alpha — 2026-11-16

- Campaign files: `read_campaign`, `write_campaign` and `check_campaign`. The schema was
  read from the game's own `missions/campaign1.txt` inside `pak01_dir.vpk`; a campaign can
  be written, checked against its maps and images, and the game's own campaigns can be
  checked in place.
- The sidecar can list and read VPK entries (`vpk_list`, `vpk_read`), so campaigns and
  their maps are checked without extracting a 1 GB archive.
- Sky checks accept Left 4 Dead 2's `_hdr`-prefixed sky faces, and dependency resolution
  does the same; `write_vmf` now defaults to `sky_l4d_c1_1`, a sky this game really has.
- The probe fixture is compiled by this game's own compilers (BSP 21, L4D2 field order),
  not inherited from Garry's Mod.
- Test environment: the repo root default was one level too high, which had silently
  skipped every game-content test on a normal checkout. With it fixed, 1020 tests pass on
  Windows against the real install.

## 0.0.1-alpha — 2026-11-16

First version of the Left 4 Dead 2 fork.

- Targets **Left 4 Dead 2 only** (BSP 21, `left4dead2.fgd`, game appid 550). Other Source
  games and the Garry's Mod subsystems were removed.
- **Windows only**: the game's own compilers run natively; the Wine/Proton layer and the
  Linux paths are gone.
- Reads L4D2's lump directory, whose field order differs from every other Source game.
  Counts on `c1m1_hotel.bsp` match Valve's `vbspinfo` exactly.
- Compiles with the stock chain and with standalone **Tools++** (`vbsp++.exe` family),
  naming the chain that actually ran.
- Python sidecar (srctools 2.7.0) installed and used for FGD, VMF and VPK work.
- 71 tools. Tests pass on Windows with the game installed (947 passed, 94 skipped at the
  time of writing).

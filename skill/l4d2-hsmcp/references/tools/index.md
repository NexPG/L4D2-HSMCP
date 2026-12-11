# Tool catalogue

343 tools. This page groups them by the job you are doing; each tool's own description is the
authority on its arguments. Every tool states its realm (`map` for files, `local` for a host
binary) and whether it is guarded. Writing and local tools need `confirm: true` or an entry in
`toolAllowlist`.

## Contents

- Start here
- Campaign files
- Entity families
- Shipping an addon
- Steam Workshop
- Campaign wiring
- Compiled map
- Source map
- Build and edit
- World dressing
- Displacements
- Look at it
- Runtime probes
- Source text and models
- Compile and ship

## Start here

| Tool | Use |
|---|---|
| `check_game_state` | reports and restores backups, hidden archives and a non-blank listenserver.cfg left by an interrupted run |
| `health` | game profile, compilers, FGD, sidecar, tool count, whether the build is stale |
| `read_addon_author` | the name used for `addonauthor`/`Author`, or null before it is configured |
| `set_addon_author` | ask once and store the person's author name for every addon and campaign |
| `review_map` | one-call audit: lint, rules, organisation, budgets, deps; `deep` adds rooms/sightlines |
| `compare_renders` | render the same camera against two VMFs and diff the frames |
| `read_hammerpp` | Hammer++ settings by section, game config/build programs, keybindings, warnings |
| `open_in_hammer` | open the VMF in Hammer++ and capture the editor window; closes by default |
| `hammer_status` | running editor, shell channel, main window and open map |
| `hammer_live_edit` | create/set/delete/rotate entities in the open editor through the shell channel |
| `stage_live_edit` | propose a live edit without sending it; records commands and before-state, validates class+origin |
| `review_live_edit` | approve or reject a staged edit as a human decision |
| `apply_live_edit` | send only an approved edit, re-validating the addresses first |
| `read_edit_journal` | the approval queue and the history of what reached Hammer |
| `hammer_menu` | save, undo, redo, Run Map, Check for Problems through the editor's menu |
| `read_source_games` | how the install was discovered, if `health` looks wrong |
| `read_autosaves` | Hammer autosaves of a map, and which is newer than the saved `.vmf` |
| `restore_autosave` | write one autosave out as a normal `.vmf` without touching the original |

## Campaign files

| Tool | Use |
|---|---|
| `read_campaign` | parse a mission file or an entry inside a VPK |
| `write_campaign` | write a mission file; refuses invalid structure |
| `check_modes` | per-mode contract: scavenge cans, survival trigger, campaign ending, duplicate maps, unknown mode names |
| `read_game_mode` | a `modes/<name>.txt` mutation definition: base, maxplayers, menu metadata, convars and the companion script |
| `check_mutation` | validates a mutation add-on: mode name/base/flags, script presence, MutationOptions, addoninfo |
| `write_mutation` | scaffolds `modes/<name>.txt`, `scripts/vscripts/<name>.nut` and `addoninfo.txt` for a new mutation |
| `read_special_infected` | effective special-infected limits from MutationOptions, DirectorOptions or z_*_limit convars, with impossible-set checks |
| `check_campaign` | verify chapters, maps, images against real files or VPKs |
| `run_campaign_gate` | one gate: mission, lint, compile, nav, collision, content audit (items/terrain/atmosphere/targetnames), finale + nav areas, trouble report, map test |
| `check_finale` | finale contract: type, script, stage list, FINALE nav, escape outputs |

| `write_addoninfo` | write `addoninfo.txt` with the AI provenance line before packing |
| `write_addon_scaffold` | addoninfo + `scripts/vscripts/mapspawn_addon.nut` starting layout |
| `write_addon_workspace` | one named workspace per addon: `plan/`, `templates/`, `logs/`, `src/`, `addon/`, `dist/`, `evidence/` |
| `read_addoninfo` | title, author, version, credit and every key in an addoninfo |
| `read_localization` | encoding, language, tokens and duplicates |
| `read_workshop_vdf` | the fields a workshop_build_item.vdf will send |
| `install_addon` | copy a VPK or staging folder into `left4dead2/addons` |
| `write_loading_screen` | PNG → VTF + `UnlitGeneric` VMT for a campaign poster or map thumbnail |
| `write_mission_poster` | set the mission `poster` block and its widescreen variant |
| `read_mission_poster` | read the poster block and its extra keys |
| `write_detail_sprites` | add a `detail.vbsp` sprite type |
| `read_detail_sprites` | list detail types, density and groups |
| `check_particle` | validate a PCF, its child systems and renderer materials |
| `write_cubemap_grid` | place `env_cubemap` samples on a regular grid inside a bounds box |
| `check_vmt` | validate shader, base texture, compile flags, texture files and a patch's include |
| `check_sound` | validate a WAV's format or a soundscript's waves |

## Entity families

| Tool | Use |
|---|---|
| `write_brush_entity` | any brush entity by class, volume and outputs — the universal escape hatch |
| `write_point_entity` | any point entity by class, origin and outputs |
| `write_entity_probe` | runtime presence check: makes a targetname echo a line when `run_map_test` fires it |
| `write_trigger` | a trigger as a brush volume: multiple, once, hurt, push, teleport, look, gravity |
| `write_mover` | `func_movelinear`, `func_rotating` or `func_tracktrain` with the volume and origin |
| `write_logic` | `logic_auto`, relay, timer, branch, compare, case, `math_counter`, `math_remap` with connections |
| `write_prop` | `prop_static`/`prop_dynamic`/`prop_physics` (+ `_override`); `collision: auto/clip/dynamic/physics/none`, and `facing`/`modelForward`/`yawOffset` with the axis measured by `render_model_views` |
| `write_breakable` | `func_breakable`/`func_breakable_surf`/`func_physbox` with material, health, BreakableType and propdata |
| `write_physics_constraint` | hinge, length, ballsocket, slide or ragdoll constraint between two names |
| `write_ladder` | `func_ladder` brush and the `func_useableladder` AI point |
| `write_scene` | `logic_choreographed_scene` with a `.vcd` and targets |
| `write_ambient_generic` | sound emitter with its soundscript name, volume and radius |
| `write_ambient_music` | L4D music cue (`ambient_music`), not an ambient_generic |

## Shipping an addon

| Tool | Use |
|---|---|
| `validate_addon` | check addoninfo, every `.nut`, the three manifests, closecaption encoding, game data files, and bundled `.nav` freshness against its `.bsp` before packing |
| `check_game_data_file` | validate melee registration, population weights, talker rules, level sounds, gamemodes convars and weapon scripts |
| `extract_nested_archive` | list or extract a `.7z` stored as a VPK entry (nested compiled sources) |
| `check_addon_binaries` | audit every model, WAV, VTF, particle and BSP in a VPK in one pass |
| `write_material_set` | generate many VMTs from one template and a name list, with dry run and per-file validation |
| `read_lump_patch` | read a `.lmp` BSP lump patch: header fields, payload preview and map-revision match |
| `write_lump_patch` | write a lump patch from a payload and its target BSP, taking revision from the BSP header |
| `check_addon_conflicts` | duplicate paths, plugin classes, globals and `ems/` settings across installed add-ons, with the providers and what to disable |
| `write_content_manifest` | add or remove a `.pcf`, soundscript or soundscape in the manifest the engine reads |
| `write_localization` | write or update a `lang`/`Tokens` file, keeping UTF-16LE for closecaption |
## Steam Workshop

| Tool | Use |
|---|---|
| `read_workshop_account` | the signed-in Steam account, L4D2 app ids, published-item count and Cloud quota before the first upload |
| `read_workshop_items` | the account's published, subscribed, favorite or played Workshop items |
| `read_workshop_item` | one item: description, tags, preview, additional images/videos, required items and statistics |
| `publish_workshop_item` | create a private item from a built VPK, then add media and required items |
| `update_workshop_item` | change content, preview, metadata, media, descriptors or required items on an owned item |
| `delete_workshop_item` | permanently delete an owned item |
| `read_workshop_vdf` | the fields an offline `workshop_build_item.vdf` carries; not the L4D2 upload path |
| `write_workshop_vdf` | write a `workshop_build_item.vdf` for inspection or archival; SteamCMD cannot upload L4D2 content |
## Campaign wiring

| Tool | Use |
|---|---|
| `write_safe_room` | checkpoint door, player start, four survivor positions and a director in one call |
| `write_safe_room_prefab` | paste a house prefab and wire the same safe room around a given opening/start |
| `write_changelevel` | an `info_changelevel` brush volume plus its `info_landmark`; departure or arrival |
| `write_finale_setup` | `trigger_finale` with the right type, script, start state and escape positions |
| `write_spawn_points` | player, survivor, zombie and rescue spawns as one family |
| `write_map_parameters` | the 18 item-density keys of `info_map_parameters` (or versus) |
| `check_gamemode_contract` | wired `OnCoop`/`OnVersus`/`OnSurvival`/`OnScavenge` outputs, dangling targets, map-parameter keys |
| `write_item_spawns` | L4D2 `weapon_*_spawn` item/weapon spawners at points |
| `write_saferoom_stock` | a row of medkit/pills/ammo/pistol stock |
| `read_item_density` | count `weapon_*_spawn` by layer, compare with a full-chapter budget and an official peer |
| `write_random_case` | `logic_case` + `PickRandom` + one output per case, for `Color`/`SetSkin`/spawn |
| `write_template_spawner` | `point_template` + `env_entity_maker` pair for a `ForceSpawn` set |
| `check_finale_contract` | one `trigger_finale`, type 0/1/2/4, script/spawn/nav-area contract |
| `read_script_catalog` | browse the `.nut`/`.nuc` trees by category, source/nuc presence and includes |
| `read_nuc_source` | compiled `.nuc` identity from the VPK plus the shipped plaintext `.nut` source, its functions and strings; no ICE decompiler |
| `check_director_options` | validate `DirectorOptions`/`MutationOptions` keys, types, signs and Min/Max |
| `write_director_options` | write or replace a `DirectorOptions`/`MutationOptions` table, preserving the rest of the `.nut`, and validate it |
| `write_intro_camera` | `point_viewcontrol` + `logic_auto`, optional disable timer |
| `write_rescue_closet` | `info_survivor_rescue` and ordered survivor positions |
| `check_ai_contract` | rescue points vs RESCUE_CLOSET areas, remarkables, blockers, hiding spots |
| `write_nav_attribute_region` | `func_nav_attribute_region` with CHECKPOINT/FINALE/RESCUE_CLOSET bits; the nav half of a closet |
| `write_zombie_border` | the infected spawn border marker |
| `check_campaign_wiring` | follow transitions across chapters: map, landmark pair, doors, finale |
| `check_transition` | one chapter pair both ways: changelevel, landmark, class-based checkpoint door near the landmark, arrival volume |
## Compiled map

| Tool | Use |
|---|---|
| `read_bsp_info` | header, version, all 64 lumps with offsets and sizes |
| `read_bsp_entities` | entity lump: histogram and filtered entity list |
| `read_bsp_faces` | compiled faces: material, smoothing mask, lightmap footprint, texture vectors |
| `read_bsp_displacements` | DISPINFO (lump 26)/DISP_VERTS (33): terrain count, power, vertex records, surface bbox |
| `read_bsp_lightmaps` | baked luxels: per-face average/min/max and one face's lightmap as PNG |
| `write_bsp_lightmap` | scale/add one face's baked LDR luxels without moving any lump or face offset |
| `read_bsp_vis` | PVS: cluster table, vector sizes, and one cluster's visible set |
| `read_bsp_overlays` | compiled overlay records: faces, material, UV basis, origin and normal |
| `write_bsp_overlay` | patch one compiled overlay's texinfo, UVs, origin or normal in place |
| `check_bsp` | header/lump integrity, and whether the compiled map still matches its VMF |
| `edit_bsp_entities` | add/update/remove entities in a compiled map, append-only |
| `read_map_extents` | real map size from the world model |
| `read_map_geometry` | what each lump holds and how close it is to the compiler ceiling |
| `read_map_report` | verdict per budget criterion, not just numbers |
| `read_nav_dump` | engine's `<map>_nav.txt`: areas, attributes, flow verdict |
| `read_nav_areas` | every `.nav` area: attributes, L4D2 spawn attributes, place, connections |
| `read_nav_places` | place table as data: 1-based place ids, area count, bounds, spawn attributes |
| `read_nav_hiding_spots` | hiding spots with position and IN_COVER/SNIPER/EXPOSED flags, by area and place |
| `read_nav_ladders` | ladder records: id, width, top/bottom points, length, direction and the five area ids |
| `read_nav_visibility` | visibility lists (area ids in v15, indexes in v16), attributes, inheritance and effective merge |
| `read_nav_encounters` | spot encounters: from/to areas and directions, hiding spots along the path with `t`, filters and checks |
| `write_nav_areas` | set/clear area and spawn attributes in place, with a `.bak` and a read-back |
| `write_nav_hiding_spots` | change an existing hiding spot's position or flags in place |
| `write_nav_ladders` | change an existing ladder record in place: width, points, length, direction or area ids |
| `write_nav_places` | add places to the place table or rename one without changing its id |
| `edit_nav_connections` | add/remove/replace directional links, mirrored by default |
| `nav_path` | A* between two points: areas in order, length, ladders, blocked-area handling |
| `nav_reachable` | whether a walker can get from one point to another, and the region size |
| `nav_los` | nav-level sight line, sampled against area boxes (not a brush trace) |
| `nav_trouble_report` | the engine's own nav checks, as findings with the selected areas' coordinates |
| `read_map_dependencies` | every asset the map references and where it will come from |
| `check_map_assets` | one ranked fix list from dependency, static-prop and source-lint audits |
| `read_prop_survey` | props by model and class, including unnamed `prop_dynamic` |
| `edit_static_props` | change or remove a baked prop's skin, solidity, tint, fade, flags |
| `read_static_props` | static-prop audit: missing `.phy`, per-instance compiled `solidity`, `nonSolidInstances`, models the player walks through |
| `read_model_collision` | what a `.phy` contains: solids, convex pieces, triangles, `$concave` requirement and `prop_data` |
| `read_pakfile` | files embedded in the map (lump 40 is a ZIP) |
| `read_materials` | material table and reuse |
| `read_lightmap_budget` | where lightmap resolution went |
| `read_visleaf_stats` | visibility quality and leaf counts |
| `read_sightlines` | longest unobstructed lines in a compiled map |
| `read_brush_volumes` | footprint and volume of every brush entity, by class |

## Source map

| Tool | Use |
|---|---|
| `read_vmf` | entities, outputs and brush counts, without judgement |
| `read_vmf_solids` | rebuild brushes from planes and check they are closed |
| `read_vmf_lint` | check against the installed FGD and compiler rules |
| `normalize_vmf_io` | rewrite `connections` separators: commas to ESC (default, L4D2's form) or ESC to commas |
| `read_vmf_leak` | sealed or not, without compiling |
| `read_vmf_rooms` | rooms, openings and how they connect |
| `read_vmf_surfaces` | faces sorted into floor, wall, ceiling, slope |
| `read_vmf_visibility` | can two points see each other, and what blocks |
| `read_vmf_trace` | ray or swept player box through the map |
| `read_vmf_sightlines` | longest clear lines from standable places |
| `read_vmf_nearest_surface` | exact distance to the nearest solid |
| `measure_vmf_clearance` | free width and headroom at a point |
| `measure_vmf_approach` | clear room in front of doors, buttons, props |
| `check_vmf_rules` | the map's own `rules.json` |
| `read_map_organisation` | visgroups, groups, cordon |
| `read_entity_report` | Hammer's Entity Report, filterable |
| `validate_io` | entity wiring against the FGD |
| `read_fgd_autovisgroups` | the FGD `@AutoVisgroup` tree and the entity classes in each group |
| `read_fgd_resources` | the asset-bearing keys of one class (model, sprite, sound, decal, material, particle, scene, soundscape, instance) plus the L4D2 traps the schema cannot express |
| `read_fgd_class` | keyvalues, inputs, outputs and source FGD of one entity class |
| `read_particle` | systems, children, operators, materials and typed options inside a `.pcf`; `effectName` resolves a map's `effect_name` |
| `write_particle` | build a binary `.pcf` from JSON systems, or rewrite/rename a stock file |
| `read_game_content` | find installed materials and models by name; an empty pattern browses a kind, paged with `offset` |
| `read_asset_catalog` | stock models grouped by kind (escalators, stairs, doors, buildings, roofs, windows, vehicles, foliage, street, interiors, props, fences, lights, signs, terrain) and materials by kind (brick, concrete, plaster, wood, metal, roof, tile, ground, grass, asphalt, water, glass, fabric, sign), plus every sky's LDR/HDR completeness |
| `read_model_catalog` | filter stock models by measured hull size, `$staticprop`, `.phy` and material |
| `read_model_orientation` | hull, footprint, long horizontal axis and origin-to-face distances of any model, stock or in an add-on VPK |
| `render_model_views` | labelled front/back/left/right/top render with an axis cross, instantly and without HLMV; shows which way a model faces |
| `preview_asset` | **look at** one material's base texture or one model in HLMV; a wildcard material returns one captioned sheet of the first `limit` matches |
| `preview_model` | **look at** a model when HLMV's canvas is blank: renders it in a sealed engine room and captures the game window |
| `read_entity_coverage` | the official class inventory by family, with covered/partial/documented/none status and every `classnames` entry |
| `plan_from_map` | build a plan.json survey from an existing map: BSP entity/model/face/static-prop/displacement/material lumps and the NAV beside it |
| `read_map_anatomy` | measure a compiled chapter: hidden margin, height bands, rooms, vertical edges, headroom, detail brushes, props, boundary, fog/sun/sky, vis |
| `check_map_plan` | validate plan JSON: footprints, route width/crossings, entrances, heights, floors |
| `render_map_plan` | the five SVG drawings + plan.md from plan JSON |
| `read_model_info` | bounds, skins, sequences, materials, attachments, body parts and hitbox sets of one `.mdl` |
| `read_surfaceprops` | the game's `scripts/surfaceproperties_*` table: 91 properties, base chains, physics and sound fields |
| `check_surfaceprop` | is a name (or a model's `$surfaceprop`) in that table, what does it inherit, which `gamematerial` |
| `read_model_flexes` | flex descriptors, controllers, rules and sampled per-vertex deltas of one `.mdl` |
| `read_model_eyes` | eyeballs and mouths: bone, bone-local origin, radius, lid flexes/targets, material guess; says why L4D2 cannot write them in a QC |
| `read_model_jiggle` | jigglebones: flags, length, stiffness, constraints, base spring and boing, plus the exact `$jigglebone` block |
| `read_model_procedural` | quat-interp helpers and aim rules, plus the `.vrd` text `$proceduralbones` needs |
| `read_vrd` | a hand-authored `.vrd`: helpers, triggers, aim rules, and the structural errors a compile swallows |
| `read_model_keyvalues` | a model's `$keyvalues` block and its `door_options` (door sounds live in the model, not the entity) |
| `read_model_lods` | every LOD with switch distance, shadow flag, counts, materials, `facial`, material/bone replacements and removed bodygroup models |
| `read_model_bodygroups` | body parts with mixed-radix bases and any `$bodygrouppreset` entries; write-back is blocked by L4D2's compiler |

## Build and edit

| Tool | Use |
|---|---|
| `write_test_bench` | a sealed multi-bay hall with a spawn, Director, spawn points, lights and a FINALE end -- the runtime host a probe needs |
| `write_vmf` | empty `.vmf`, Hammer's File > New |
| `edit_vmf` | add/update/remove entities and outputs by splicing |
| `write_vmf_solid` | brushes from box, wedge, cylinder, convex; also into a brush entity by id |
| `write_building_shell` | storeyed shell: slabs, perimeter walls with door lintels, stair openings, roof |
| `write_terrain_profile` | a plan heightfield as two prisms per cell: exact at each corner, sealed, slope reported |
| `write_boundary` | fog, sky_camera, areaportals/occluders, playerclip and hurt volumes in one pass |
| `write_vmf_terrain` | floor grid + displacement + noise + sew in one call |
| `write_vmf_water` | `func_water_analog` + `water_lod_control`, Water shader checked |
| `place_door` | rotating door with the origin on the hinge; checkpoint class and name reported |
| `write_vmf_fitting` | door casing, counter, skirting, cornice |
| `transform_solids` | move, turn, scale, mirror brushes |
| `merge_solids` | merge convex brushes into the one brush around them |
| `hull_solids` | convex hull around selected brushes' vertices and/or explicit points, via srctools' `quickhull` |
| `move_to_surface` | drop or raise brushes to a traced floor or ceiling, optionally aligned |
| `delete_solids` | remove brushes |
| `clip_solids` | cut with a plane, keep front, back or both |
| `carve_solids` | Hammer's Carve: subtract one brush from the selected brushes, via `srctools.geometry` |
| `move_vertices` | Hammer's vertex manipulation |
| `hollow_solids` | turn blocks into room walls |
| `set_face_material` | material on selected faces |
| `align_faces` | texture alignment |
| `set_face_uv` | write a face's U/V vectors, offsets, scales and `rotation` directly |
| `copy_face_alignment` | copy one face's exact uaxis/vaxis (and optionally material/lightmap) onto others |
| `set_smoothing_groups` | smoothing groups |
| `set_visgroup` / `auto_visgroups` / `group_solids` / `set_cordon` | organisation, with one pass that groups every entity class and material, or a role FGD's `@AutoVisgroup` tree |
| `write_hint_brush` | hint brush for vvis |
| `set_solid_class` | move brushes into or out of `func_detail` |
| `set_lightmap_scale` | lightmapscale on faces |
| `write_portal` | areaportal, areaportal window, occluder |
| `check_areaportals` | areaportal rim seal against world brushes, before the compile |
| `set_map_properties` | worldspawn keys: sky, detail sprites, prop fade |
| `set_worldspawn` | any worldspawn key, set or remove, without a fixed menu |
| `read_vscript` | check a `.nut` as Squirrel: Lua habits, delimiters, includes, DirectorOptions stage list |
| `write_vscript` | write a `.nut`, catch Lua habits, attach it with `logic_script` |
| `write_overlay` | put a decal on a brush face by side id, origin and size |
| `write_instance` | place a `func_instance` from an instance VMF, with origin, angles and fixup |
| `create_instance_from_selection` | write selected brushes as an instance and leave a `func_instance` |
| `collapse_instances` | expand `func_instance` recursively into a normal VMF via the sidecar (`srctools.instancing`): ids, transform, name fixup, cycle checks |
| `write_sky_camera` | place the single `sky_camera` a 3D skybox needs |
| `diff_vmf` | semantic diff of two VMFs: solids, entities, worldspawn |
| `read_rect` | Hammer++ `.rect` hotspot rectangles |
| `write_rect` | write a `.rect` hotspot file; refuses a degenerate rectangle |
| `read_hud` | a VGUI `.res` screen as a control tree, with `[$WIN32]`-style conditions kept; `fromGame` reads the stock file from the VPK |
| `write_hud` | edit a `.res` value, add a key, or batch-shift `xpos`/`ypos`; preserves conditions, comments and indentation; `fromGame` + `out` copies a stock screen |
| `build_skybox` | copy, seal the room and place `sky_camera` in one call |
| `write_skybox_copy` | copy brushes at 1/16 scale and move them to the skybox origin |
| `insert_prefab` | paste a saved `.vmf` fragment with fresh ids, a move and a yaw rotation; `namePrefix`/`remap` and duplicate/output validation |
| `read_official_prefab` | list and inspect the stock SDK prefabs by family, with class histogram, targetnames and outputs |
| `place_entity_group` | place an `entitygroups` prefab (cabinet, ladder, helicopter button), centre it, copy its `vscripts` and report the use targets |
| `write_weather` | add rain/snow/ash as `func_precipitation` and distance fog as `env_fog_controller` |
| `clone_solids` | copy selected brushes with fresh ids, optionally move/rotate/scale/mirror the copy |

## World dressing

| Tool | Use |
|---|---|
| `write_light` | `light`, `light_environment`, `light_dynamic`, `env_sun`, `shadow_control` with the keys each needs |
| `write_postprocess` | `env_tonemap_controller` wired through a `logic_auto`, `env_fade`, `env_shake`, `color_correction` |
| `write_atmosphere_volume` | `fog_volume` box linking fog/postprocess/colour-correction targets by name |
| `write_env_wind` | `env_wind` with FGD speed/gust keys; direction in `angles` |
| `write_decal` | `infodecal` at one or more points on a surface |
| `write_rope` | a linked `move_rope` + `keyframe_rope` pair |
| `write_sprite` | `env_sprite`, or an `env_beam`/`env_laser` with the targets it needs |
| `write_spotlight` | `beam_spotlight` or `point_spotlight` with FGD length/width/colour/spawnflags |
| `write_projectedtexture` | `env_projectedtexture` with FOV, near/far Z, colour+intensity, shadows and target |
| `write_env_zoom` | `env_zoom` FOV effect with rate and suit-zoom flag |

## Displacements

`read_displacements`, `write_displacement`, `subdivide_displacements`, `sew_displacements`,
`sculpt_displacement`, `paint_displacement`, `seal_displacements`.

## Look at it

`render_vmf_view` (one camera), `render_vmf_tour` (contact sheet per room), `render_vmf_plan`
(dimensioned floor plan), `render_bsp_view` (compiled faces with baked lightmap colours).

## Runtime probes

These answer "what exists in the running map", which a BSP or screenshot cannot.

| Tool | Use |
|---|---|
| `write_entity_probe` | make a targetname echo on `OnMapSpawn` or a natural output; returns `run_map_test` markers |
| `write_class_probe` | VScript counts of live entities by classname at chosen seconds, optional origins |
| `write_nav_probe` | VScript samples the live nav mesh and tests `HasSpawnAttributes` |
| `run_input` | focus a window and send a short key sequence (`E` pickup, a menu key); reports `focused`/`foreground` |

## Source text and models

| Tool | Use |
|---|---|
| `read_text_file` | read UTF-8 source text (QC, SMD, VMT, mission) with a byte cap and line window |
| `read_vmt` | material shader, parameters, `Proxies`/`patch` blocks as a nested `tree`, `%compile*` flags, textures |
| `write_vmt` | create a `.vmt` from a shader and a parameter tree |
| `edit_vmt` | change an existing VMT value by block path without reserialising; comments, Proxies and indentation survive |
| `read_qc` | parse a `.qc` with its `$include` tree, variables/macros, sequences, materials, structural faults and a command catalogue that checks argument shapes |
| `check_model` | QC or MDL: geometry, bodygroups, LODs, hitboxes, sequences, materials |
| `read_model_collision` | `.phy`: solids, convex pieces, triangles/vertices, the ragdoll text (`solid`, `ragdollconstraint`, `collisionrules`, `editparams`) and the MDL checksum |
| `read_model_skeleton` | bind pose as ready-to-paste `$definebone` lines, with the verified `(y, z, x)` degree order |
| `read_model_animation` | sequences, events, pose parameters, IK chains, `$includemodel` entries and whether an animation lives in an `.ani` |
| `read_choreo` | text VCD timeline: events, actor channels, times, parameters, sounds |
| `read_vscript_api` | game events and typed fields from `resource/modevents.res`, option catalogue and hooks |
| `check_vscript_contract` | checks `OnGameEvent_*` hook names and `event_data` fields against the engine's event list |
| `write_options_probe` | adds a `logic_script` that prints the Director's merged `SessionOptions` at round start |
| `write_special_infected_probe` | adds a `logic_script` that spawns and counts requested SI on a playable map, via `SendToConsole` |
| `edit_choreo_events` | retime, re-parameterise, remove or add VCD events (speak/firetrigger/stoppoint); re-serialised through `srctools.choreo.Scene` and read back |
| `read_scenes_image` | scenes.image summary: CRC, duration, last speak, sounds; optional embedded scene details |
| `write_scenes_image` | build a scenes.image from text VCDs, with each entry re-parsed before verified |
| `read_model_ani` | external `.ani`: `IDAG` header, block byte ranges, clips and sequences per block, gap/overlap/orphan checks |
| `decompile_model` | compiled `.mdl` -> QC + reference SMDs + animation SMDs + collision SMD, with the original bone weights, attachments, custom hitboxes, skin families, bodygroup alternatives, LOD replacements, shadow LODs, sectioned and external `.ani` clips, multi-blend `$sequence` blocks with fade times, events, `activitymodifier`, per-sequence `iklock`, `keyvalues`, `node`/`transition` and `worldspace`, `$includemodel` entries, `$contents`/`$bbox`/`$cbox`, `$keyvalues`, `$ikchain`/`$ikautoplaylock`, optional `$definebone` lines, flex VTA frames with their controllers and rules, `$lod` options (`replacebone`, `replacematerial`, `facial`/`nofacial`, `removemodel`, `use_shadowlod_materials`), and `$collisionjoints` ragdolls with their constraints, and single-hull `$collisionmodel` for any root Euler pose |
| `write_qc` | build a `.qc` from `$modelname`, `$body`, `$cdmaterials`, sequences and attachments |
| `read_vta` | VTA nodes, basis vertex count, one entry per flex frame (and the deformed vertices on request) |
| `write_vta` | write a VTA from a basis and flex frames, with a read-back verification |
| `read_smd` | skeleton, frames, materials, triangles and structural faults of an SMD model source |
| `write_smd` | build an SMD from JSON (nodes, frames, triangles) and read it back |
| `read_dmx` | a DMX datamodel as a JSON element tree, with types and values |
| `write_dmx` | build a binary v4 or KeyValues2 DMX from a JSON tree, then read it back |
| `dmx_to_smd` | convert a static DMX mesh export to SMD (transform + UV flip; one root bone) |
| `read_gltf` | inspect a glTF/GLB: nodes, meshes, primitives, materials, skins, animations, buffers |
| `gltf_to_smd` | convert glTF/GLB geometry, skeleton, animations and a box or convex-hull collision model to SMD; optionally write the QC |
| `gltf_to_dmx` | convert glTF/GLB shape keys to a DMX model source with Source flexes; writes the QC optionally
| `read_fbx` | inspect a binary 7.x or ASCII FBX: axes, units, models, geometries, materials, bones, skins, animations |
| `fbx_to_dmx` | convert FBX shape keys to a DMX model source with Source flexes; the QC needs no `$flex` |
| `fbx_to_smd` | convert FBX geometry, skeleton, skin weights, animation stacks and a box/hull collision model to SMD, with the bind pose from the clusters; optionally write the QC with one `$sequence` per animation |
| `brush_to_model` | convert VMF brush solids to SMD + QC, with VMF UVs and a brush or box collision model |
| `write_text_file` | write arbitrary source text; no template, existing files need overwrite |
| `run_studiomdl` | compile a QC with the game's `studiomdl.exe` and prove the `.mdl` exists |
| `run_hlmv` | launch HLMV on one model, optionally return a screenshot as a real image; closes by default and verifies the process is gone (`closed`, `closedProcesses`) |
| `close_windows` | close HLMV, Hammer or the game; dry-run lists them first. Leftovers from a server restart are swept from the window ledger at startup |
| `capture_window` | capture any window as a PNG image block, by process id or name |
| `export_vmf_map` | write a `.vmf` as Valve `.map` 220, with planes, materials and texture axes |

## Compile and ship

| Tool | Use |
|---|---|
| `check_assets` | before compiling: resolve a `.vmf`'s materials, models, sounds, particles, scripts and skybox against the game's mount order |
| `open_in_hammer` | launch Hammer++ on a VMF and capture the editor window (the visual viewport); closes by default and verifies `closed` |
| `run_compile` | vbsp/vvis/vrad natively, per-stage findings |
| `run_compile_sequence` | one editor Run Map sequence with its own flags; game launch and arbitrary executables are refused |
| `read_compile_sequences` | what the editor's own Run Map steps do: enabled flags, executables, parameters, named special steps |
| `read_compile_log` | structured findings from a compiler log |
| `read_leak` | turn a leak into a location |
| `run_pack` | bspzip assets into a compiled map |
| `run_vpk_pack` | pack a staging directory into an addon VPK with the game's `vpk.exe`, then verify the entry list |
| `run_vpk_build` | pack a staging directory into an addon VPK with this server's own writer: no `vpk.exe`, no game install |
| `read_bsp_lump` | any BSP lump by name/index, LZMA-decoded |
| `write_bsp_lump` | replace a lump, optionally compressed, verified by read-back |
| `read_vpk` | list a `.vpk` (directory or numbered archive), optionally verifying every CRC |
| `check_vpk_integrity` | sweep every VPK entry: CRC mismatches, missing numbered archives, preload entries |
| `verify_vpk` | structural checks on a `.vpk`: tree, bounds, missing archives, CRC, version 2 MD5 sections and signature |
| `run_vpk_extract` | extract a `.vpk` into a directory, refusing names that escape it |
| `run_nav_generate` | launch the game and generate `.nav` + `<map>_nav.txt` for loose maps, with the add-on archives moved aside |
| `run_map_test` | launch an installed map (directly or through Steam), wait for one pattern or an ordered list of `markers`, install a bsp/nav/scripts, run `schedule` commands at fixed seconds and capture the window |
| `send_console_command` | run a console command in a live game through `WM_COPYDATA` to `Valve001`; no synthetic keys |
| `run_build_cubemaps` | build a map's cubemaps with the engine's `-buildcubemaps` mode, and optionally pack them into a copy |
| `read_nav` | nav header and freshness against the `.bsp` |
| `run_bsp_rename` | rename a `.bsp` and the packed paths named after it, natively or through ficool2's helper |
| `run_pakfile_extract` | extract a map's embedded pakfile |
| `run_pakfile_add` | add/replace files in a map's pakfile with the native ZIP writer, no bspzip |
| `run_tga2skybox` | six TGAs into LDR and HDR cubemaps |
| `run_cubemap2hdr` | LDR cubemap to HDR `.vtf` |
| `run_vtf_convert` | an image to `.vtf` with VTFCmd; reads the header back to say which format came out |
| `write_vtf` | PNG to `.vtf` natively, with mipmaps and a pixel round-trip; `frames` writes an animated VTF; no VTFCmd needed |
| `convert_vtf` | reformat/resize an existing `.vtf` (DXT included) and verify the result |
| `write_cubemap_vtf` | six named PNG faces into a cubemap VTF, every face verified |
| `extract_vtf` | decode any `.vtf` to a PNG the agent can look at |
| `read_soundscript` | named sounds, channels and resolved wave paths from one file or the game |
| `read_soundscape` | ambient bed, random one-shots, children, DSP; checks every wave |
| `write_soundscape` | append one soundscape for an `env_soundscape` |
| `write_soundscript` | add one sound block, appending to the file |
| `read_wav` | WAV format, duration, loop and whether it is L4D2-game-ready |
| `convert_wav` | resample and mix a WAV to 16-bit PCM mono/stereo at 22050/44100 |
| `check_vtf` | header rules a texture breaks silently: `NOMIP` with mips, one-bit alpha on the wrong format, non-power-of-two, oversize, animated or non-square cubemap |
| `read_vtf` | a `.vtf` header: version, size, flags, frames, format, cubemap; `details` adds the resource table, particle-sheet sequences and hotspots |
| `write_vtf_hotspot` | Strata hotspot rectangles in a `.vtf`, without re-encoding the image |
| `write_vtf_particle_sheet` | particle-spritesheet sequences in a `.vtf`, without re-encoding the image |

# Space grammar: what an official chapter does that a box does not

**Prevention.** A chapter is not a skin over a corridor. It is a **boundary problem** and a
**route arc**, and the official corpus repeats a small number of both. Read this before the
skeleton stage; the per-chapter numbers are in
[`../../../../docs/reference/l4d2-official-anatomy.md`](../../../../docs/reference/l4d2-official-anatomy.md)
and the campaign dossiers are the source.

## Contents

- The chapter is a boundary problem
- The route arc
- The two failures this page prevents
- The 13 campaign arcs
- Terrain is a design layer, not a slab
- Architecture: brush shell + prop vocabulary
- Prefabs: what the game actually ships
- A checklist the plan can enforce

## The chapter is a boundary problem

Every official chapter answers one question: **what stops the player seeing the edge?** The
answer is one dominant device, not a wall around a box.

| Device | What it does | Examples |
|---|---|---|
| fog + doors | short fog, many areaportals, interior lights | c1m1 hotel, c8m2 subway |
| distance + skyline | the world is 2–3× the nav, the far side is skybox | c1m2 streets, c5m5 bridge |
| ceiling + density | low ceilings and props do the work of walls | c1m3 mall, c8m4 interior |
| height + dark | a tall room, few lights, the upper volume is the edge | c1m4 atrium, c12m4 barn |
| water + vegetation | open sky, banks, tree lines, no areaportals | c3m2 swamp, c12m1 hilltop |
| terrain | the ground itself is the boundary | c2m4 barns, c13m2 stream |

The plan's `site.boundary.device` names one; the build must make it visible. A chapter with fog
at 4,600 and a 1% world margin (the third cold run) has no boundary: you can see the edge.

## The route arc

Official chapters are not a straight line of rooms. They follow a rhythm:

```text
safe room -> threshold -> first fight -> traversal -> set piece -> vista -> rest -> safe room
```

- **Threshold.** The first room after the safe room tells the player what kind of chapter this
  is: a descent, a street, a market, a tunnel. It is a decision, not a corridor.
- **Fight.** A room with cover, a way around, and a reason to stop. The Director needs
  `BATTLEFIELD`/`CHECKPOINT` nav, not only geometry.
- **Set piece.** The one thing the chapter is about: the mall escalator, the coaster, the
  bridge, the storm. It changes the mode (vertical, open, dark, water).
- **Vista.** A long view that shows the next landmark. Every official chapter has one; it is
  what makes the route legible.
- **Rest.** A quiet room or a safe room. Two rests minimum; a chapter of constant intensity is
  noise.
- **Branch.** A side path, a loop, or a one-way drop. It gives the player a choice and the
  Director a flank. A single line is a corridor even when it turns.

The skeleton must name these spaces and put them on the route; the build must give each one a
different enclosure, height and light. "A big room with props" is not a set piece.

## The two failures this page prevents

**A flat plate.** A plan terrain grid of 9×7 at 1,024 u with heights 0–64 is not relief. The
official corpus has 1–1,328 displacement patches per chapter, and every chapter has a
height-changing route. A flat ground with buildings on it reads as a diorama, not a place.
Design the ground as a slope, a bank, a crown or a cut; use 128–512 u cells/displacements, not
a 1,024 u plate, and keep the walkable route under 45°.

**A textured shell.** A brush shell with a material on each face is a box. Official
architecture is a brush shell plus a **model vocabulary**: trim, railings, windows, doors,
roof edges, signs, cables, pallets, lamps, decals and overlays. The corpus minimum is 193
props and 45 brush models per chapter; the third cold run had 58/29 and 6/7. The shell is the
first 20%; the dressing is the chapter.

## The 13 campaign arcs

One line each, from the measured dossiers. The arc is what the campaign teaches, not its theme.

| Campaign | The arc |
|---|---|
| c1 Dead Center | descend through a hotel, cross open streets, loot a dense mall, hold the atrium |
| c2 Dark Carnival | a road with a horizon, a fairground landmark, a coaster set piece, terrain and a lit stage |
| c3 Swamp Fever | planks over water, an open bog, stacked shacks, a plantation holdout |
| c4 Hard Rain | descend through a town, cross a mill, the storm arrives, return at night, boat |
| c5 The Parish | a dock canyon, an open park, a black cemetery, a portal corridor, a bridge run |
| c6 The Passing | a riverbank town, a sealed interior lid, an open port finale |
| c7 The Sacrifice | a working yard with many ways through, a long barge transit, one holdout |
| c8 No Mercy | stacked apartment strata, subway, sewers, room-to-room interior, rooftop run |
| c9 Crash Course | open alleys to a scripted minifinale, then the campaign's only finale |
| c10 Death Toll | a sealed rock box, drainage tunnels, an open valley, a facade street, a houseboat |
| c11 Dead Air | roofyards, office maze, street canyon, terminal compression, runway release |
| c12 Blood Harvest | a dark hillside, a flat train tunnel, a bridge crossing, a stacked barn, a cornfield |
| c13 Cold Stream | an alpine shelf, a river valley, an elevated deck, a creek-bed finale run |

Read the pattern: **compress, release, compress, hold**. A campaign that stays at one ceiling
height, one fog distance and one prop density has no arc even if every room is different.

## Terrain is a design layer, not a slab

- Every official chapter has relief: 43/169/38/19 displacement patches in Dead Center alone;
  c2m4 has 675 patches and 17,659 displacement vertices.
- The flat exceptions are real shapes: a rooftop, an apron, a bridge deck. They say so.
- The route can climb, descend, follow a bank, or cross a cut. A height change is a route node
  (`stair`, `ramp`, `drop`), not a hidden Z value.
- `write_vmf_terrain` is for a smooth slope or a dune; `write_terrain_profile` is for an
  arbitrary plan grid. A 1,024 u grid is a plate; use 128–512.
- A plan that is `site.flat: true` needs a reason and a built shape that reads as intentional
  (a rooftop, a yard, a deck). "The box is enough" is not a reason.

## Architecture: brush shell + prop vocabulary

Official buildings are brush shells, not model houses. The detail is the vocabulary:

- **Shell:** walls with real door/window openings, a roof with a profile, a floor slab, a
  stair/landing. `write_building_shell` does the shell; it is not the building.
- **Openings:** a door is a frame and a leaf, a window is a frame, glass and a light. Use
  `prop_tallwindow_01`, `prop_windowlight_01`, door models, and trim.
- **Edges:** roof trim, gutters, corrugated panels, railings, posts, cables, signs. A
  corrugated warehouse without a roof edge and a door frame reads as a texture test.
- **Interior:** counters, shelves, pallets, racks, lamps, decals, overlays. The prop budget is
  per 1,000 u² of floor, not per map.
- **Density:** the corpus minimum is 193 props and 45 brush models per chapter; a mall is
  4,089 props. A 2,000-area chapter at 0.05 props/1,000 u² needs ~100 props before it reads
  as a place.

## Prefabs: what the game actually ships

`read_official_prefab` lists 115 entries. They are **not** a catalogue of modern houses:

- `prop_swamphouse01`–`04c`, `prop_swampshack01`: rural timber houses on posts, 4–16 solids.
- `prop_trailer_02`, `prop_tent_ceda_02`, `prop_outhouse`, `prop_outhouse_rescue`: a trailer,
  a CEDA tent, outhouses.
- `entitygroups/`: ammo/health/med cabinets, ladders, blocknav, the rescue helicopter, the
  gascan chopper, barricades, the carnival games.
- `mapsrc/*_environment_ents`: the fog/sun/tonemap/postprocess bundle for a stock chapter.

There is no auction hall, cold store or dock office. For a rural depot the honest options are:

1. Use a swamp house/trailer/tent where the brief allows it (an office trailer, a market
   tent, a farmhouse safe room).
2. Kitbash the rest: brush shell + the prop/window/door vocabulary above.
3. If the user has their own Hammer++ prefabs, save them as `.vmf` fragments and `insert_prefab`
   them; the tool pastes world brushes and brush entities with a name prefix.

A plan with no prefab is not wrong; a plan that never queried the catalogue is. `check_map_plan`
now warns `prefab-none` and `route-no-branch` for exactly these two omissions.

## A checklist the plan can enforce

- `check_map_plan` at `approved`: a branch/escape route (`route-no-branch`), a prefab decision
  (`prefab-none`), a boundary device, a multi-storey enterable, a finale contract.
- `read_map_anatomy(corpus: true)` on the built BSP: nav areas, height bands, rooms, hidden
  margin, displacements, props and brush models at or above the official minima.
- `read_map_anatomy` by eye: does the route have a threshold, a fight, a set piece, a vista and
  two rests? The counts cannot answer that; the beat sheet must.
- `read_item_density`, `read_static_props`, `check_areaportals`, `read_vmf_rooms`: the room
  graph and the dressing, not just the shell.

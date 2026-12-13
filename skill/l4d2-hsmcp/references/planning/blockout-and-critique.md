# Blockout and critique: look at the map before you dress it

**Prevention.** A chapter can pass every check and still be a corridor of empty boxes. The
checks measure structure; they cannot see that a door is painted flat on a wall, that a counter
is one box, or that a room has no reason to exist. `render_vmf_tour` exists because of exactly
that: across three cold sessions, `render_vmf_view` was called once between them, and the map
that passed every check had a door painted on a wall, single-box counters and no skirting.

The rule: **render the tour at blockout, critique it, fix the layout, render again; then dress
it and render again.** Do not compile a full vvis/vrad pass on a layout nobody has looked at.

## Contents

- The loop
- The blockout
- The tour
- The critic
- The rubric
- What a fix looks like
- The art pass
- Evidence

## The loop

```text
plan -> blockout -> render_vmf_tour -> critique -> fix layout -> render again
     -> art/dress -> render_vmf_tour -> critique -> fix -> lighting -> playtest
```

- **Blockout** is cheap: shells, doors, windows, stairs, terrain, one light per zone, dev
  materials, no props. Compile vbsp only if you need collision; the tour works on the `.vmf`.
- **Tour** is `render_vmf_tour`: one eye-height frame per room and per side of every doorway,
  worked out from the map. It returns a contact sheet as an image.
- **Critique** is a fresh reader (another agent, a VLM, or the user) looking at the sheet with
  the rubric below. It returns **ranked, local fixes**, not a score.
- **Fix** the layout: move a wall, widen a door, add a window, cut a sightline, add a landmark,
  change a room's height, add a branch, remove a room. Then render again.
- **Art** only after the layout survives the critique. Then the tour again: the art must
  reinforce the same read, not hide a bad one.

## The blockout

- **Player metrics first.** Door 96–128 wide, corridor 96–160, eye 64, step 18, hull 32×32×72.
  A room smaller than 256×256 is a closet; a hall over 1,024×1,024 needs a reason (a set piece,
  a horde, a vehicle).
- **One idea per space.** A threshold, a fight, a set piece, a vista, a rest. If a room has no
  role in the beat sheet, delete it.
- **Openings, not textures.** Cut real doors and windows. A door painted on a wall is invisible
  to checks and obvious to a player.
- **Terrain first.** The floor is a slope/bank/cut, not a plate. Put the route on it; do not
  drop buildings on a flat plane and call it a site.
- **One light per zone**, dev materials. The tour is flat colour; it shows form, not mood.
- **Mark the route.** Use a distinct dev material or a temporary `info_target` chain; remove it
  before the art pass.

## The tour

```text
render_vmf_tour(path: "workspaces/<project>/src/<map>.vmf", step: 32, minRoomArea: 4096,
                width: 320, height: 240)
```

- `step` 16–32; a finer grid finds smaller rooms but costs cells. `minRoomArea` 4,096 is a
  small room; raise it to skip closets, lower it to see them.
- The sheet has 9 frames; more views are named in `omitted` rather than dropped silently. Use
  `render_vmf_view` on an omitted door/room if it matters.
- `insideSolid`/`voidFraction`/`skyFraction` say when a frame is the inside of a wall or the
  wrong side of the map. A frame of a wall is not evidence.
- The tour is form only: no textures, props, fog or lightmaps. For the art pass use
  `run_map_test` screenshots; for a single camera use `render_vmf_view`.

## The critic

The critic must be **independent** and **visual**.

- **Fresh context.** A separate agent/session, or the user. Do not ask the builder to grade its
  own sheet; Self-Refine research is explicit that a model judging its own output is unreliable.
- **Blind pairwise when possible.** Render two blockout variants (linear vs loop vs vertical)
  and ask which reads better and why. Pairwise is more reliable than an absolute score.
- **References.** Put 2–3 official eye-level shots beside the sheet (a corridor, a market, an
  atrium, a barn). The critic names what the reference does that the blockout does not.
- **No score without evidence.** Every finding names a frame label and a coordinate or room.
- **Ranked, local, actionable.** "ROOM 4 is a 44×30 m empty box with one flat door; the player
  enters and sees no reason to cross it. Add a central obstacle, a mezzanine, or cut it in two."
  Not "the flow is weak".
- **Log it.** `logs/critique.md`: sheet path, critic, findings, fixes, next sheet. A second
  sheet after the fixes is the proof.

## The rubric

Score each item 0–2, but the **fix list is the product**, not the total.

| Item | 0 | 1 | 2 |
|---|---|---|---|
| Critical path legible from the spawn | no | needs a marker | the lit/landmark route is obvious |
| Landmark / vista | none | a distant prop | a real landmark seen from the route |
| Room roles | all the same | some variation | threshold/fight/set piece/vista/rest distinct |
| Sightlines | flat and open | some framing | long/short/occluded used on purpose |
| Openings | painted/flat | some real doors | doors and windows with frames and sills |
| Cover and verticality | none | one box | cover layers, high ground, a way around |
| Scale | giant empty box | some furniture | human scale, negative space, a reason for size |
| Density/hierarchy | prop soup or empty | some clusters | 3–4 props per beat, readable silhouettes |
| Material/colour logic | random | some zones | one palette, accent for interactables |
| Route choice | one line | one branch | branch/loop with a reward or flank |

## What a fix looks like

- **Empty 44×30 m hall.** Cut it with a mezzanine or a central auction ring; add a lit door at
  the far end; put the horde route on one side and the cache on the other.
- **Flat door.** Cut a 128×112 opening, add a frame, a lintel, a threshold and a light. The door
  model goes in the opening, not on the wall.
- **Counter is one box.** Add a top, a kick, a back panel, a till, a queue rail, two props; a
  counter is a composition, not a cuboid.
- **Room has no reason.** Delete it or give it a beat: a cache, a flank, a vista, a spawn closet.
- **Terrain is a plate.** Add a bank/swale, put the route on the slope, keep the flat pad for
  the safe room or the yard apron.

## The art pass

- Replace dev materials with the palette; keep the layout the critique approved.
- Windows: `write_building_shell` `windows` cuts the opening; add the window model, a sill, a
  light.
- Doors: frame + leaf + threshold + light; a checkpoint door is a `prop_door_rotating_checkpoint`.
- Edges: roof trim, gutters, corrugated panels, railings, posts, cables, signs.
- Interior: counters, racks, pallets, lamps, decals, overlays; cluster by room role, not by
  coverage.
- Lighting: sun/sky, zone lights, accent for interactables, fog for depth. Look at the frame,
  not the lux.
- Tour again. The art should make the same read stronger, not create a new one.

## Evidence

- `logs/critique.md` with the sheet paths and the fix list.
- `evidence/tour-blockout.png` and `evidence/tour-art.png` (the contact sheets).
- `evidence/*-gameplay.png` for the in-game capture; the offline tour is not the final look.
- A fresh critic's second-pass sheet after the fixes.

## Why this page exists

The product already had the renderer; the cold agents did not use it. The fix is not another
renderer or another gate that counts faces. It is a **required look**: blockout, tour, critique,
fix, tour, art, tour, playtest. The checks can pass a box; the tour shows the box.

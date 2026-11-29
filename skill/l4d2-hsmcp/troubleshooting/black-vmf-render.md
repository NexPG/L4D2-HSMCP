# Black `render_vmf_view` or tour frame

## Do this first

A black sheet is not a lighting bug: the eye is inside a convex brush, so every face is a
backface and gets culled. Move the camera to a standable point, or pass `stand: true` instead of
guessing a z. With `render_vmf_tour`, vary `step` before changing geometry.

## Symptom

- `insideSolid: true`, `facesDrawn: 0`, `voidFraction: 1` in `render_vmf_view`.
- A `render_vmf_tour` tile is the flat background colour; the SPAWN tile looks meaningless.
- Standing with `eyeHeight` put the eye in the ceiling or the floor.

## Cause

- L4D2's trigger-like volume brushes (`info_changelevel`, `func_nav_attribute_region`,
  `func_nav_blocker` and siblings) are textured `TOOLS/TOOLSNODRAW` but are **not walls**. If
  they are counted as solid, a spawn inside one is flooded out of the room pass, and the tour's
  fallback could reuse that rejected seed.
- `stand: true` already lifts the eye to Source's 64-unit height. Adding `eyeHeight` on top
  lifted it a second time. Now `eyeHeight` replaces that height when `stand` is set.

## Check

- Call `render_vmf_view` with the suspect origin and read `insideSolid`, `facesDrawn` and
  `voidFraction` — no image needed.
- `render_vmf_tour` reports one `insideSolid` per view; every view should be `false`.
- `read_vmf_lint` and `read_vmf_leak` answer different questions: a valid, sealed map can still
  give a black camera because of a non-solid volume brush.

## Fix

- Use `stand: true` with a floor point; if you need a different height, pass `eyeHeight` as
  that height, not as an extra lift.
- Keep volume entity brushes out of the solid scene: `space/scene.ts`'s `NON_SOLID_CLASSES` is
  the one owner. Do not mark every `TOOLS/TOOLSNODRAW` brush non-solid — world shells use it too.
- If the tour fallback still shows a bad SPAWN tile, look at its `origin` and pick a standable
  point; the fallback now skips seeds that `voxelise` rejected.

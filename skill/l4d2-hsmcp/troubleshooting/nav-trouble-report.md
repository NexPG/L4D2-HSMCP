# The live nav report names a category, not a brush to delete

**Prevention.** A `nav_trouble_report` failure is the engine's analysis of the generated mesh,
not a list of brushes to remove. Read the category first:

| Category | What it means | Fix |
|---|---|---|
| `Missing Battlefield` | a holdout/crescendo area has no BATTLEFIELD nav coverage | add `func_nav_attribute_region` spawnflags **256** over the holdout; do not remove the region to silence it |
| `Missing Finale` | the finale arena or escape is not covered by FINALE nav | FINALE (**64**) over the arena, RESCUE_VEHICLE (**32768**) on the escape, ESCAPE_ROUTE (**131072**) where the route leaves |
| `Missing Checkpoint` | the safe room has no CHECKPOINT area | CHECKPOINT (**2048**) over the safe-room floor |
| `Orphan` | a nav area with no connection | usually the walkable top of a prop or low cover (a 42 u crate at z 104 is enough); remove or block the prop, or delete that nav area — never the world brush |
| `Floating/interpenetrating world` | nav areas on or through world geometry | find the brush or the drop rim; move or close it |
| non-walkable connections | a link too steep to walk | an enclosed stairwell with a landing, or a ramp under 45°; a hole cut in a slab leaves rim links |

Then check the same names in `read_nav_dump` / `read_nav_areas`: the offline dump counts areas
and attributes, the live report names regions. They are not interchangeable, and an offline
`goal-present` does not clear a live `Missing Finale`.

## `Orphan check found N areas` when N is the whole mesh

`nav_analyze` is asynchronous: the engine keeps computing reachability during the intro, and a
report issued before it finishes has none. The orphan check then selects every area — on a
537-area map it prints `Orphan check found 537 areas` and `Selected 537 trouble areas` — and
every other count swings with the frame (`Missing Finale` went from pass to 230 on the same
geometry). The tool notices the unfinished analysis (`Custom game-specific analysis... N%`
without the `DONE` line), returns `verdict: "warn"` with a `nav-analysis-incomplete` finding,
drops **all** the live failures and the selection, and keeps the raw lines in `checks` for a
human. The gate accepts the warning. The offline `read_nav_dump` and `nav_reachable` are the
stable oracle; the live selected sets need a human `nav_edit` pass. Do not delete geometry to
satisfy a count from an unfinished analysis.

**Symptom → cause → check → fix**

**The gate says `Missing Battlefield` after you removed the region.** A crescendo needs a
BATTLEFIELD area or the Director cannot place the horde. Check `read_nav_areas(attribute:
"BATTLEFIELD")` is not empty; add the region back over the holdout.

**An `Orphan` count falls slowly as you delete props.** Each prop top becomes a nav area. A
crate, bench, gavel podium or cover box with a walkable top and no path to it is an orphan.
Block or remove the prop; deleting walls and floors changes the route and creates new orphans.

**`Missing Finale` on one small area.** The FINALE region must cover the arena the survivors
hold, not only the trigger. Widen the region to the room; check `read_nav_areas(attribute:
"FINALE")` against the room's nav areas.

**The live report is fine, the next run says `fresh: false`.** A geometry change makes the nav
stale. A failed `run_nav_generate` leaves the old `.nav` in place; the report is from the old
mesh. Compile, regenerate, and confirm `read_nav` says `fresh: true` before a gate, a load test
or a VPK.

**A ramp through a slab hole leaves drop links at the rim.** A 26.6° wedge is walkable, but the
open rim creates short vertical one-way links. Rails reduce them; an enclosed stairwell with a
landing removes the rim. This is a geometry decision, not a nav edit.

## Why this page exists

A production run spent an hour deleting solids, replacing props and regenerating nav because the
live report's categories were not documented: `Missing Battlefield` was answered by removing the
region, and orphan counts were chased by deleting geometry. The engine was right each time; the
skill did not say what the words meant.

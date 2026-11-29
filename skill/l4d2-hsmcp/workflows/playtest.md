# Workflow: play test

The build is not done until the game agrees. A play test has a fixed script so the result is
comparable between builds.

## Before launching

- The add-on is enabled in *Extras → Add-ons*.
- The game was restarted after the VPK was replaced.
- `run_map_test` can launch the map and wait for a console pattern; use it for the parts that
  can be automated, and keep the human steps for what it cannot see. The marker timeline and
  menu driving sequence are in
  [`../references/testing/harness.md`](../references/testing/harness.md); the probe shapes
  that prove an entity exists at runtime are in
  [`../references/testing/entity-probes.md`](../references/testing/entity-probes.md). Start
  from the campaign menu, not `+map`, when the transition or finale is under test.

For a screenshot, wait for `Telling clients to connect` and pass `waitAfterMatchMs: 15000`:
verified live on `c1m1_hotel` — that pair captures the playable frame with survivors and
infected. Matching a generic `Loading` pattern captures the loading art instead.

## What to check, in order

1. **Campaign appears** in the campaign menu with its display title and image.
2. **Survivors spawn** — four of them, standing on the floor, not inside geometry.
3. **Bots move** — they path toward the goal area. They may run ahead and wait; that is
   flow working, not a bug.
4. **Chapter transition** — the whole team enters the exit safe room's `info_changelevel`
   volume, the next chapter loads, and survivors arrive near the arrival landmark.
5. **Finale** — the radio responds to +use, the escape trigger opens after its delay, walking
   into it wins the campaign and the stats crawl runs.

## Evidence

Record, in the campaign's README:

- what was tested and the result of each line above;
- the ordered log markers for the transition and finale (see `harness.md`), not just a screenshot;
- the console log section for the transition and finale, if anything went wrong;
- the nav dump's attributes and flow line, when bots behave unexpectedly.

"Looks fine" is not evidence. "Chapter 2 loaded, survivors arrived at the landmark, FinaleStart
fired" is.

## Failure routing

| Failure | Read |
|---|---|
| Campaign not in the menu | `troubleshooting/campaign-not-in-menu.md` |
| Chapter does not change | `troubleshooting/chapter-does-not-change.md` |
| Bots wander | `troubleshooting/bots-wander.md` |
| Nav stale or regenerated itself | `troubleshooting/nav-stale.md` |
| Script banner missing | `troubleshooting/vscript-not-loaded.md` |

## After a pass

- Update the campaign README with the result and date.
- Note the project version the campaign was built with.
- If the pass changed a rule, update the skill and `docs/` in the same change.

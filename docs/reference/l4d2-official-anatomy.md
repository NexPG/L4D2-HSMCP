# Official campaign anatomy (measured)

A reference for the builder, not a history. Every number below was measured on 2026-12-11 from
the **compiled BSP and its nav** of all 55 official chapters (13 campaigns, L4D1 included), with
the repository's own readers. The per-chapter data lives in the study workspace; this page is
the durable summary the build pass can use without it.

Method: world vs playable bounds, 64 u height bands, connected nav rooms split at height steps,
nav edges that change height, headroom by a ray up 1,024 u per sampled nav area, displacements,
brush models, static props by model family, entity census, fog/sun/sky camera, materials, vis.

## The medians

| Metric | Median | Range |
|---|---:|---|
| nav areas per chapter | 4,241 | 1,045 – 9,281 |
| world box outside the playable nav | **77%** | 19 – 98% |
| 64 u height bands | 14 | 7 – 31 |
| rooms | 121 | 12 – 479 |
| nav edges that change height, up / down | 319 / 496 | every chapter has both |
| covered nav (under 256 u of ceiling) | 10% | 0 – 91% |
| displacement patches | 199 | 1 – 1,328 |
| static props | 1,296 | 193 – 4,089 |
| brush models | 184 | 45 – 533 |
| areaportals | 33 | 0 – 125 |
| trigger_hurt volumes | 2 | 0 – 51 |
| fog end | 2,500 u | 500 – 25,000 |
| point lights | 53 | 9 – 275 |
| weapon spawner entities | 185 | — |

- 54 of 55 chapters have a 3D skybox camera; the exception is `c10m1_caves`.
- 53 of 55 use areaportals; the exceptions are the two open swamp chapters.
- Only six chapters are more than half covered: `c1m1_hotel` 69%, `c1m3_mall` 85%,
  `c1m4_atrium` 55%, `c8m2_subway` 58%, `c8m4_interior` 91%, `c11m4_terminal` 76%.
- Every chapter has a height-changing route; a flat one is outside the corpus.
- 13 chapters carry a `trigger_finale`, exactly one per campaign.

## The boundary archetypes

A chapter is a boundary strategy before it is a theme. One device dominates:

| Archetype | Device | Example |
|---|---|---|
| fog + doors | short fog, many sealing areaportals, clip/hurt, interior lights | `c1m1` fog 500, 66 portals, 164 lights |
| distance + skyline | world 2–3× the nav, skybox and far geometry, prop lines | `c1m2` 6% covered, fog 2,800, east margin 8,229 |
| ceiling + density | low covered ceilings, very high prop counts | `c1m3` 85% covered, 4,089 props |
| height + dark | tall room, few lights, dark upper volume | `c1m4` 55% covered, 12 lights |
| water + vegetation | open sky, no areaportals, banks and tree lines | `c3m2` 0 portals, 71% foliage props |
| night + foliage | tight fog and a tree line | `c12` fog 1,500–1,700, 41–51% foliage |
| distance + landmarks | fog pushed out, lamps/wrecks and a 1/32 skybox | `c11m5` 193 props, farz 35,000 |
| rooftop + occluders | the roof edge, occluders, a long fog | `c8m5` 22 occluders, fog 7,000 |

Areaportals are two tools: `func_areaportal` seals and cuts the PVS; `func_areaportalwindow`
fades and does not seal. Crash Course is 49/57 and 45/54 windows, only 8 and 9 seals.

## Budgets with denominators

Raw counts mislead. Measure against the floor the player walks:

| campaign | props / 1,000 u² floor | lights / 1M u² floor | median covered |
|---|---:|---:|---:|
| c1 Dead Center | 0.075 | 2.2 | 69% |
| c3 Swamp Fever | 0.038 | 1.0 | 2% |
| c5 The Parish | 0.099 | 1.0 | 10% |
| c6 The Passing | 0.103 | 6.6 | 11% |
| c8 No Mercy | 0.052 | 5.8 | 44% |
| c12 Blood Harvest | 0.029 | 1.9 | 5% |
| c13 Cold Stream | 0.040 | 1.2 | 2% |

Indoor campaigns spend 5–7 lights per 1M u²; open rural ones spend about 1. Supply is not
proportional to size: Cold Stream runs 30–49 weapon spawners against a median of 185.

## What the BSP cannot show

- **`func_detail` entities are stripped, but the layer is countable.** vbsp removes the entity,
  yet the brushes keep `CONTENTS_DETAIL` (0x08000000); `readBrushes` counts them. On `c1m1`
  the BSP has **941 detail brushes, 701 of them with the plain SOLID|DETAIL value** — the same
  701 the VDC dissection lists as `func_detail`. Grouping and identity are still lost; the
  layer is not.
- **`func_instance` / prefab identity is lost.** vbsp collapses or leaves the entity; the BSP
  cannot say a room was `prop_swamphouse01`.
- **Exact ceilings are approximated** by a ray sample, and the original brush grouping is gone.
- **Designer intent is inference**, labelled as such in the study dossiers.

## What the builder should do with it

1. Pick the dominant boundary device before the geometry, then let it set the fog, the skybox,
   the portal count and the prop density.
2. Size the world for the illusion: a small playable island in a larger authored box, or a
   water/transit strip where the water is the edge. Do not leave the margin undecided.
3. Give the route a vertical story (all 55 chapters have height-changing nav edges), and give at
   least one enterable building two levels.
4. Build a brush shell, then read it with models and props: the corpus is brush architecture
   plus a model vocabulary, not model buildings.
5. Keep one sun per campaign; change fog and light count per chapter.
6. Give the finale a contract: one trigger, FINALE and RESCUE_VEHICLE nav areas, forced
   throwables, and `kind: holdout | gauntlet`.
7. Read the grammar behind these numbers in
   [`skill/l4d2-hsmcp/references/planning/space-grammar.md`](../../skill/l4d2-hsmcp/references/planning/space-grammar.md):
   boundary device, route arc, terrain relief, brush+prop architecture and the prefab limits.

## Sources

- [VDC: Dissection of Official L4D2 Campaigns](https://developer.valvesoftware.com/wiki/Dissection_of_Official_L4D2_Campaigns)
  — per-chapter entity tables from decompiled sources (the func_detail/cubemap counts that a BSP
  loses).
- [VDC: Left 4 Dead 2 Fog Settings](https://developer.valvesoftware.com/wiki/Left_4_Dead_2_Fog_Settings)
  — the fog values Valve used; the sky camera has its own fog.
- [VDC: 3D Skybox](https://developer.valvesoftware.com/wiki/3D_Skybox) — L4D2 maps without one
  show skybox glitches, like a leak.
- [VDC: areaportal](https://developer.valvesoftware.com/wiki/areaportal) and
  [VDU: Controlling visibility with areaportals and occluders](https://valvedev.info/guides/controlling-visibility-with-areaportals-and-occluders)
  — sealing rules, cost and debugging.
- [VDC: func_instance](https://developer.valvesoftware.com/wiki/Func_instance) — unreliable in
  the Source 2009 branch; prefer prefabs.
- [World of Level Design: L4D2 visual reference](https://worldofleveldesign.com/categories/left4dead2_mapping/l4d2-visual-gameplay-reference-guide-campaign-design.php)
  — landmarks, side rooms, panic, multiple paths, low visibility.

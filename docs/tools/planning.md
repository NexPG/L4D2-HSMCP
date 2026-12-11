# Map planning

4 tools: the five pass-1 drawings: site, terrain, circulation, schedule and floor plans.

Part of the [tool catalogue](README.md). Generated from the registry by `pnpm docs:tools`.

## Design drawings

| Tool | What it does |
|---|---|
| `check_map_plan` | Validates a five-drawing map plan (JSON) without building: the brief (experience, pillars, beats), the route skeleton (districts, named spaces, intensity, landmarks, gates, branch anchors), the floor graph (rooms, doors with two sides, stairs with a target floor), footprints inside the site, building overlaps, route... |
| `plan_from_map` | Builds a plan.json survey from an existing map: reads the BSP entity, model, face, static-prop, displacement and material lumps and the NAV mesh beside it. |
| `render_map_plan` | Renders a map plan JSON as the five pass-1 drawings: site plan, vertical/terrain plan, circulation plan with districts, intensity-coloured route nodes, landmarks, gates and a Director rhythm strip, building/height schedule, and floor plans/sections for every enterable building, plus plan.md and a build-sheet.md orde... |

## Reference study

| Tool | What it does |
|---|---|
| `read_map_anatomy` | Measures a compiled chapter the way the official-campaign study did: world box against the playable nav and its hidden margin, 64 u height bands, rooms split at height steps, vertical nav edges, headroom by a ray per sampled area, the detail-brush layer (CONTENTS_DETAIL) that vbsp strips from the entity lump, props ... |

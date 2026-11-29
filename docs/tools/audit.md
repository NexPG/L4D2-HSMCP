# Map audit and rules

6 tools: reviewing a source map, map rules, missing assets and dependencies.

Part of the [tool catalogue](README.md). Generated from the registry by `pnpm docs:tools`.

## Audit and rules

| Tool | What it does |
|---|---|
| `check_map_assets` | Orchestrates the three asset audits of a finished map into one ranked fix list: read_map_dependencies (missing or game-loose materials/models/textures), read_static_props (.phy, solid 6, decoration) and, with a VMF, read_vmf_lint. |
| `check_vmf_rules` | Checks a .vmf against ITS OWN rules file -- `<map>.rules.json`, a sibling of the .vmf. |
| `read_entity_coverage` | Builds the official entity-class inventory from compiled BSPs and groups every class into a family with a coverage status (`covered`, `partial`, `documented`, `none`), the tools and skill page for it, every `classnames` entry in the family, and any class no rule matched. |
| `read_map_dependencies` | Every asset a compiled map references, and where each will come from at runtime: packed inside the map, found in the game's own content, or missing. |
| `read_map_report` | Judges a compiled map against a budget profile and returns a verdict per criterion, not just numbers. |
| `review_map` | Audits a map in one call: FGD lint, its own rules file, organisation, and -- when a compiled .bsp sits beside it -- the budget report, lightmap and visleaf statistics and the asset dependency walk. |

# Compiling

Compilation is the slowest step in the pipeline, so everything cheap runs first: rules,
sealing, lint, entities.

## Order

1. `check_vmf_rules` — the map's own `rules.json`, if it has one.
2. `read_vmf_leak` — sealed or not, in seconds, without a compiler.

A full-size outdoor chapter is about 42 million cells at the default 16 u step (a 9,000-by-
7,000-unit site); the default budget is 64 million, so the first check runs. If a site is bigger,
coarsen `step` and say in the verdict that the grid can miss a gap narrower than the cell — do
not truncate the flood, which would call a hole "sealed".
3. `read_vmf_lint` — against the installed `left4dead2.fgd`.
4. `run_compile` — vbsp, vvis, vrad.

A leak or a lint error found after a compile wastes minutes; found before, it costs seconds.

## Toolchains

- **Stock** — `vbsp.exe`, `vvis.exe`, `vrad.exe` from the game's `bin/`.
- **Tools++** — `vbsp++.exe`, `vvis++.exe`, `vrad++.exe`, accepted as either `vbsp++` or
  `vbspplusplus`. `run_compile` uses it when asked and falls back to stock, naming the chain
  that ran.

The two chains can produce different geometry from the same source. That is not automatically
a bug; record which chain built the map. `run_compile` defaults to Tools++ when it is installed
and falls back to stock; pass `toolchain: "stock"` when you need the stock chain deliberately.

**Renaming a compiled map.** `run_bsp_rename` rewrites the pakfile paths named after the map
with the repository's own ZIP/BSP readers. Renaming the `.bsp` alone orphans the packed
nodegraph, cubemaps and manifests silently. `engine: "external"` is still available for
ficool2's `bsp_rename.exe`, but it is no longer required.

## Reading results

`run_compile` returns per-stage exit codes and findings, not raw output. A non-zero exit is a
stop. **Exit 0 is not a pass.** vbsp deletes content it refuses and still exits 0:
`Error! prop_static using model "...", which must be used on a dynamic entity ... Deleted.`
is now an `vbsp-deleted-prop` error, and any other `Error!` is `vbsp-error`; the stage and
the compile fail. Read the findings, not only the exit code. `read_compile_log` turns a log
into structured findings if a stage was run elsewhere.

Limits are per stage and per chain: `read_map_geometry` reports what a compiled map holds and
how close it is to the ceiling. Trust the table in that result, not remembered numbers.

## What success looks like

```
sealed: true
lint:   0
compile: plusplus true vbsp:0 vvis:0 vrad:0
```

Both maps in a campaign must reach that state. A map that compiles with warnings can still be
unplayable - nav and entities are separate checks.

**Ship the nav-generated BSP, not the compile output.** `run_nav_generate` bakes the
string-table dictionary into its own copy and returns it as `maps[0].bsp`; joining the compile
BSP prints `String Table dictionary ... should be rebuilt` and fails signon at the main menu.
`run_campaign_gate` uses the nav output as `shippingBsp`; do the same in any custom flow. The
gate writes that pair under `src/nav/` (or its `navDir`), and its compile stage rewrites
`src/<map>.bsp` in place, so a `.nav` beside the source tree is now **stale** even though the
shipping pair is fresh. Stage and pack `src/nav/<map>.bsp` with `src/nav/<map>.nav`; a
`read_nav` on the source-adjacent pair is expected to say `fresh: false` after a gate.

The bake is finished only when the BSP **stops growing** after the dictionary marker appears.
Killing on the marker alone produced a map with 45 of 89 strings, and the client failed signon
with `Netchannel: failed reading message net_SignonState` and stayed at the main menu. The tool
now waits for the file size to be stable for two seconds; do not shorten that to "the marker
exists". `read_map_dependencies` reports the dictionary as a packed entry.

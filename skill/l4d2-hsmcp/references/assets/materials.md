# Materials and material sets

A material is a `.vmt` at a path the engine resolves from the mount order. An add-on replaces
a stock material by shipping the same relative path; a campaign usually keeps its own
materials under `materials/maps/<map>/...` inside the BSP pakfile.

## Contents

- One material
- Material sets
- Animated materials
- Validation

## One material

`write_vmt` writes a shader and a parameter tree. Nested objects become blocks, so a
`Proxies` block or a patch's `insert`/`replace` is written the way the engine reads it.
`edit_vmt` changes one value while leaving the rest of the file, including comments and
indentation, byte-identical. `read_vmt` reports the tree, effective textures and patch chain.

A file at a stock path replaces the stock file entirely; there is no merge. Keep every key
you are not changing, including `$surfaceprop` and `%compile*` flags.

## Material sets

A skybox pack or a reskin family is one template repeated over many names. `write_material_set`
takes a template, a list of names and a pattern with `{name}`/`{NAME}` substitutions, parses
every generated material before writing, and writes through the shared guard. It dry-runs by
default when `dryRun: true`, refuses an existing file unless `overwrite` is set, and rejects a
name that contains a path separator.

The six faces of a cubemap need six names (`up`, `dn`, `lf`, `rt`, `bk`, `ft`) per HDR/LDR set;
`run_tga2skybox` builds the VTFs, `write_material_set` builds the matching VMTs.

## Animated materials

An animated texture is a multi-frame VTF, not several VMTs. `write_vtf` with `frames` writes
the frame table; `check_vtf` validates header rules, and the sidecar's `vtf_resources` reports
particle-sheet sequences and hotspot rectangles. A material then drives the animation with
`$animated` and `AnimatedTexture` or `TextureScroll` proxies. Effects that flash (carnival
lights, animated signs) are usually this combination, not VScript.

## Validation

`check_vmt` checks shader, texture inputs, numeric compile flags, duplicate keys and patch
resolution. With `materialsDirs` it also proves each named texture exists as a `.vtf`. A
missing texture is a silent fallback in game, not a compile error. `check_addon_binaries`
adds the archive-wide view: texture counts and parse failures for every VTF in a VPK.

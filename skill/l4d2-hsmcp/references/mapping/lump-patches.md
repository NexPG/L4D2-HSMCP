# Lump patches and other binary formats

Three binary families in the Workshop study had no reader. Web documentation and a public
lump-patch generator resolved two of them into real modding capabilities; the third is a build
source. This page records what they are and which tool applies, so an agent never treats an
unrecognised extension as an unopened file.

## Contents

- Lump patches (.lmp)
- Compiled shaders (.vcs)
- Sheet sources (.sht)
- What we still do not read

## Lump patches (.lmp)

A `.lmp` is one BSP lump shipped outside the map. `<map>_l_<lump>.lmp` replaces that lump at
load time; the engine checks the map revision before applying it. This is how an add-on can
change a stock map's entity lump without shipping or recompiling the BSP. L4D also uses `_h_`
and `_s_` variants for HDR and shadow lumps.

The header is 20 bytes: five little-endian uint32 values — BSP version, lump index, lump
version, payload length, map revision — followed by the replacement bytes. The study's
`c5m2_park_l_0.lmp` reads as version 20, lump 0 (ENTITIES), 297,055 payload bytes, revision 1234.

`read_lump_patch` reports those fields, previews an entity payload and compares the revision
with a target BSP. `write_lump_patch` takes the version, lump version and revision from the
target BSP itself, so a patch cannot claim the wrong revision; it is a guarded, confirmed write.

## Compiled shaders (.vcs)

`.vcs` is Valve Compiled Shader: the indexed HLSL permutations produced by the shader compiler
and loaded from `shaders/fxc/`. A custom shader mod replaces or adds a `.vcs` at that path. The
format encodes versioning, static-combo aliases and LZMA-compressed bytecode; writing it needs
the shader toolchain, not a text editor. Our tools detect and count it in `check_vpk_integrity`
but do not decompile it. The one shipped example (`shaders/fxc/source_bloom_ps20b.vcs`) is a
build artefact, not a script.

## Sheet sources (.sht)

`.sht` is the sheet definition consumed by `mksheet.exe`/`vtex.exe` when compiling an animated
particle-sheet VTF; the compiled result lives in `materials/...` as a `.vtf` with sheet
sequences. A `.sht` in a published VPK is the author's source file, not something the engine
reads at runtime. The compiled side is covered by `read_vtf details` and `write_vtf frames`.

## What we still do not read

`check_vpk_integrity` lists these extensions in `unsupportedFormats` with counts. They are
opened and CRC-checked like every other entry; only their semantics are outside the server.
A future tool would need a documented format and a real fixture before it could claim more.

# VPK and pakfile

8 tools: building, reading, extracting and verifying VPK archives, and editing a map's pakfile.

Part of the [tool catalogue](README.md). Generated from the registry by `pnpm docs:tools`.

## VPK and pakfile

| Tool | What it does |
|---|---|
| `check_vpk_integrity` | Reads every entry in a VPK and reports its integrity: entry count, CRC-32 mismatches, entries whose bytes cannot be read (for example a numbered _000.vpk that was never shipped), and entries that carry preload bytes in the directory tree. |
| `read_lump_patch` | Reads a BSP lump patch (.lmp): BSP version, lump index, lump version, payload length, the map revision it was made for and a text preview when the payload is the entity lump. |
| `read_vpk` | Lists what is inside a .vpk, and optionally verifies every CRC-32 against the bytes. |
| `run_pakfile_extract` | Extracts files from a compiled map's embedded pakfile (lump 40, a plain ZIP) into a directory. |
| `run_vpk_build` | Builds a version 1 .vpk from a staging directory with this server's own writer: no vpk.exe, no game install. |
| `run_vpk_extract` | Extracts files from a .vpk into a directory. |
| `verify_vpk` | Checks a .vpk for structural defects: the header and tree, duplicate entry paths, entries whose offset and length run past the directory or numbered archive, numbered archives the tree references but the disk lacks, every entry's CRC-32, and on version 2 the tree MD5, the archive-MD5 section's own MD5, the whole-fil... |
| `write_lump_patch` | Writes a BSP lump patch from a payload file and the BSP it targets. |

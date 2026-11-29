# Game data files in an add-on

Not every content add-on contains VScript. A large share of Workshop items replace a stock
KeyValues file at the same root-relative path: weapon stats, melee registration, infected
populations, dialogue, per-map horde music, mode convars and soundscripts. The engine reads
these files directly; there is no script to debug when one is ignored.

## Contents

- Files and what they control
- Why a wrong file is silent
- Colour correction LUTs
- Checking a data file
- Population weights
- Talker files are not KeyValues
- Dependency chain

## Files and what they control

| Path | Controls |
|---|---|
| `scripts/weapon_<name>.txt` | damage, pellets, spread, penetration, rate, clip, viewmodel |
| `scripts/melee/<name>.txt` + `melee_manifest.txt` | register a melee weapon; the manifest line is what loads it |
| `scripts/population*.txt` | common-infected model mix per nav place |
| `scripts/talker/<character>.txt` | response rules, criteria and scenes for survivor dialogue |
| `maps/<map>_level_sounds.txt` | named sound events, `rndwave` and `GameData` music routing |
| `scripts/gamemodes.txt` | a mode's `convar` block, e.g. common limit and mob sizes |
| `scripts/game_sounds_*.txt` | weapon and impact sound events |
| `materials/correction/*.raw` + `*.pwl.raw` | colour correction as a 98,304-byte LUT |

A file at the stock path replaces the stock file. Keep the keys you are not changing: the
engine reads the archive's copy, not a merge with the game's version.

## Why a wrong file is silent

- A melee script that is not listed in `melee_manifest.txt` is never loaded.
- A population whose weights are all zero gives the Director nothing to choose from.
- A response rule pointing at an undefined `Response` produces no dialogue.
- A `GameData` music key with a typo is ignored; the wave still plays but the horde track does not.
- A non-numeric convar value in a mode block is not applied.

None of these is a compile error. `check_game_data_file` reports them before packing, and
`validate_addon` calls it on every recognized file in the staging folder.

## Checking a data file

`check_game_data_file` detects the family from the path and returns facts plus findings at
three severities. `validate_addon` calls it on every recognized file in the staging folder, so
the data-file check is part of the normal pre-pack gate. A missing referenced melee script or
a group with no positive population weight is an error; a non-100 weight total is information.

## Population weights

The file comment says percentages add to 100, but stock population files total 76 or 105 and
the engine normalises relative weights. A non-100 total is information, not an error. Only a
group with no positive weights is an error. Model names omit `.mdl` and the directory.

## Talker files are not KeyValues

`Response`/`Rule` files use bare criteria and `scene ... then orator ...` lines. The general
KeyValues parser rejects them, so `check_game_data_file` reads them line by line. A
`Response Name` followed by `{` is a definition; the same words alone inside a `Rule` block
are a reference.

## Colour correction LUTs

A colour-correction add-on does not need a `.vmt` or a script: it ships two 98,304-byte `.raw`
files at `materials/correction/<name>.raw` and `<name>.pwl.raw`. The map's `color_correction`
entity names the first one in `filename`. `check_game_data_file` validates the size and the
companion file; it never interprets the lookup table itself.

## Dependency chain

Melee registration has three links: the script, the `file` line in `melee_manifest.txt`, and
the weapon name in each mission's `meleeweapons` list. The first two are checked by
`check_game_data_file`; the third needs the mission file and is a campaign concern.

For a whole archive, `check_addon_binaries` reports every model's companions and sequence
count, every WAV's format, every VTF's parse state and every particle/BSP fact in one pass.

A nested `.7z` inside a VPK is a different case: `extract_nested_archive` lists or extracts it through
the Python sidecar. Extraction needs a writable directory and `confirm: true`; listing is
read-only.

## See also

- [`scripts/addons.md`](addons.md) for the add-on file layout and pre-pack checks.
- [`tools/index.md`](../tools/index.md) for `read_text_file`, `read_soundscape` and
  `read_game_mode`, which cover adjacent formats.

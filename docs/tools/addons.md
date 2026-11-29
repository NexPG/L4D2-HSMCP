# Addons

12 tools: addoninfo, scaffolding, validation, installation and installed-add-on conflicts.

Part of the [tool catalogue](README.md). Generated from the registry by `pnpm docs:tools`.

## Addon manifests and installation

| Tool | What it does |
|---|---|
| `install_addon` | Copies an addon into the game's `left4dead2/addons`: a `.vpk` as itself, or a staging folder as a folder with the same name. |
| `read_addoninfo` | Reads an `addoninfo.txt`: title, author, version, tag, description, the `addonAICredit` line and every key it contains. |
| `run_vpk_pack` | Packs a staging directory into an addon VPK with the game's own vpk.exe. |
| `validate_addon` | Checks an addon staging folder before it is packed: addoninfo.txt parses and names the game; every `.nut` under scripts/vscripts is read as Squirrel; the three content manifests reference files that exist in the folder or are stock; and a closecaption file is UTF-16LE. |
| `write_addon_scaffold` | Creates the minimum pure-VScript addon layout: `addoninfo.txt` with the AI credit and `scripts/vscripts/mapspawn_addon.nut` with a load banner. |
| `write_addon_workspace` | Creates `workspaces/<name>/` for one addon or campaign: `plan/`, `templates/`, `logs/`, `src/`, `addon/`, `dist/` and `evidence/`, with a README, a DESIGN.md stub and addoninfo/mission templates. |
| `write_addoninfo` | Writes an `addoninfo.txt` without packing an archive: appid 550, title, author, version, the `addonContent_*` flag, tagline and description, plus the `addonAICredit` line with the toolkit version. |
| `write_content_manifest` | Adds or removes entries in a content manifest: `particles_manifest.txt` (`file`), `game_sounds_manifest.txt` (`precache_file`) or `soundscapes_manifest.txt` (`file`). |

## Installed-add-on conflicts

| Tool | What it does |
|---|---|
| `check_addon_conflicts` | Audits installed L4D2 add-ons for the four collisions that matter: the same resource path (the Add-ons menu's red conflict), the same plugin class, the same top-level global, and the same `ems/` settings path. |

## Game data files

| Tool | What it does |
|---|---|
| `check_game_data_file` | Validates one L4D2 game data file by its path: melee registration and manifest, infected population weights, talker response rules, per-map level sounds, gamemodes convar blocks, game soundscripts, weapon scripts and materials/correction LUTs. |

## Nested archives

| Tool | What it does |
|---|---|
| `extract_nested_archive` | Lists or extracts a nested .7z archive stored as a VPK entry. |

## Binary audit

| Tool | What it does |
|---|---|
| `check_addon_binaries` | Audits every binary asset in a VPK in one pass: model companions and sequence counts, WAV format/loop facts, VTF parse state, particle system counts and compiled map facts. |

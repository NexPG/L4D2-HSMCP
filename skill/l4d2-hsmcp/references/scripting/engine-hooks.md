# C++ → VScript hooks

Game events are not the only way the engine calls into Squirrel. C++ also looks up six named
functions on the script tables. An add-on that needs to cancel damage, intercept chat, drive
bots or govern pickups must define one of these — an `OnGameEvent_*` hook will never be called
for those purposes.

## Contents

- The six hooks
- Where each one lives
- Return conventions
- One function per hook: multiplexing
- Load order and the hook snapshot
- Chat and console commands
- Reading and checking

## The six hooks

| Hook | Signature | Purpose |
|---|---|---|
| `InterceptChat(msg, speaker)` | string, player | Return `false` to swallow a chat line. |
| `AllowTakeDamage(damageTable)` | damage table | Return `false` to cancel the damage. |
| `AllowBash(basher, bashee)` | two entities | Return `ALLOW_BASH_NONE`, `ALLOW_BASH_PUSHONLY`, `ALLOW_BASH_ALL` or `null`. |
| `UserConsoleCommand(playerScript, arg)` | player, string | Console command from a client; return value has no meaning. |
| `BotQuery(queryflag, entity, defaultvalue)` | int, entity, value | Return `false` to answer a bot query negatively. |
| `CanPickupObject(object)` | entity | Return `true` to allow a pickup. |

These names are now in `read_vscript_api`'s `hooks` catalogue and are accepted by
`check_vscript_contract`. They are not game events and have no `event_data` fields.

## Where each one lives

C++ saves each hook separately on three tables: `getroottable()`,
`DirectorScript.MapScript.ChallengeScript` (`g_ModeScript`) and
`DirectorScript.MapScript` (`g_MapScript`). A dispatcher has to install itself on all three
or it will work on one mode but not another. `g_ModeScript` has the highest priority, so a
stale hook there overrides the others.

## Return conventions

A multiplexer calls every registered callback and combines the results:

- `InterceptChat`, `AllowTakeDamage`, `BotQuery`: any `false` makes the global result `false`.
- `AllowBash`: the most restrictive non-null answer wins
  (`NONE` > `PUSHONLY` > `ALL` > `null`).
- `CanPickupObject`: any `true` makes the global result `true`.
- `UserConsoleCommand`: no combination; call them all.

Wrap each callback in `try/catch` and log the failure. One broken plugin must not stop the
others or leave the hook unset.

## One function per hook: multiplexing

The engine keeps a single function per name, so two add-ons that each define
`AllowTakeDamage` overwrite one another. A library solves this by replacing the hook with its
own dispatcher and keeping callbacks in keyed tables:

```
HooksHub.SetAllowTakeDamage("<unique addon key>", fn)
HooksHub.RemoveAllowTakeDamage("<unique addon key>")
```

`VSLU.IScriptPlugin` uses the same idea as a plugin interface: `Load()`, `Unload()`,
`GetInterfaceVersion()`, `HookEvent`/`UnhookEvent`, `RegisterLoopFunction`,
`RegisterChatCommand`. A plugin keeps its original class name, globals, command names and
settings path — those are its public surface. A fork changes behaviour, not identifiers.

The add-on that owns a library is a Workshop *required item*, not a copy of the library's
script inside the dependent VPK.

## Load order and the hook snapshot

Both auto-loaded entry points run twice on a map:

```
1. scriptedmode_addon of all add-ons (addonlist order)
2. director_base_addon of all add-ons (same order)
3. OnGameEvent_round_start_pre_entity (once)
4. scriptedmode_addon again
5. director_base_addon again
6. OnGameEvent_round_start_post_nav (once)
7. OnGameEvent_round_start (once)
```

C++ snapshots the final hook functions at `OnActivate`. On the first map that is after step 7;
on later maps it is between steps 5 and 6. A library's `Init` must therefore be idempotent and
must run before the snapshot. Checking the hook table later (for example with a delayed
`DoEntFire("worldspawn", "RunScriptCode", "::Hub.CheckHooks()", 5.0, null, null)`) reports a
hook that another add-on replaced. `func.getinfos().src` identifies where a function was set.

## Chat and console commands

`InterceptChat` and `UserConsoleCommand` are also the transport for commands: a `!key command`
chat line or `scripted_user_func key,command` console call is dispatched to the handler
registered under `key`. Hiding the command line from normal chat is a separate setting; do not
swallow every chat line by accident.

## Reading and checking

- `read_vscript_api` — lists the hooks alongside game events and Director keys.
- `read_vscript` — reports functions and hooks found in one `.nut`.
- `check_vscript_contract` — validates hook names and event fields. A static check cannot
  prove a hook fires; use a console banner from the first tick as the evidence.
- `see also` [`addons.md`](addons.md) for the three auto-loaded file names and the loader
  requirement for `OnGameEvent_*`.

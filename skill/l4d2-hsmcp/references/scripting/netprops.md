# Net properties at runtime

`NetProps.GetProp*` and `NetProps.SetProp*` change values on live entities. They are the
main way add-ons alter weapon rate, stagger, health, speed and animation state without
recompiling a model. `read_vscript` does not know these names, so a misspelling produces a
silent no-op.

## Contents

- Calling shape
- Properties seen in published add-ons
- Scope and timing
- Reading back before writing
- Limits of this page

## Calling shape

```squirrel
local weapon = player.GetActiveWeapon();
if (weapon == null) return;
local remaining = NetProps.GetPropFloat(weapon, "m_flNextPrimaryAttack") - Time();
NetProps.SetPropFloat(weapon, "m_flPlaybackRate", 1.5);
NetProps.SetPropFloat(weapon, "m_flNextPrimaryAttack", Time() + remaining / 1.5);
NetProps.SetPropFloat(player, "m_flNextAttack", Time() + remaining / 1.5);
```

Use the typed accessor: `GetPropFloat`/`SetPropFloat`, `GetPropInt`/`SetPropInt`,
`GetPropVector`/`SetPropVector`, `GetPropEntity`/`SetPropEntity`, `GetPropString`. A value
read from the network is relative to `Time()`, so scale the *remaining* interval, not the
absolute timestamp.

## Properties seen in published add-ons

| Class | Property | Type | Use |
|---|---|---|---|
| weapon | `m_flNextPrimaryAttack` | float | next shot time |
| weapon | `m_flPlaybackRate` | float | animation/reload rate |
| player | `m_flNextAttack` | float | player-wide attack delay |
| player | health/buffer via `GetHealth()`/`SetHealthBuffer()` | API | healing and temporary health |
| infected | stumble/stagger state | int/float | flinch and knockback effects |

This table is a starting point gathered from published scripts, **not a runtime-verified
catalogue**. Confirm a property exists on the entity class you are touching before shipping.

## Scope and timing

- A `null` entity (no active weapon, dead player) is the common failure; guard every call.
- A property can be server-side, client-side or both. Writing a client-only prop from the
  server does nothing; read it back to prove the write took effect.
- Entity indices are not stable across a round restart. Reacquire the player from
  `GetPlayerFromUserID(params.userid)` on each event instead of caching an entity.
- Hooks fire before or after the engine's own handling depending on the callback; a value
  written in the wrong hook is overwritten later in the same frame.

## Reading back before writing

A safe sequence is: read → compute → write → read again → `printl` a tag. Without a console
banner there is no evidence that a NetProps change ran. The game's `console.log` under
`-condebug` is the record; `run_map_test` with a `waitFor` marker can collect it.

## Limits of this page

No offline tool enumerates the engine's net-prop table for L4D2 in this project. A runtime
probe that logs the properties present on a given entity class would turn the table above
into verified fact. Until then, treat an unknown property as uncertain, not as an error in
the script.

# Model facing and size

A compiled `.mdl` does **not** store which way is "front". The hull is bounds, not orientation,
and it is usually symmetric. `$sequence` frames and the skeleton decide the facing, and nothing
in the file records "this side is the nose".

So the answer is never read out of a field and never guessed from a family name: the model is
**measured on the spot and looked at**. That works for a stock prop, for a model in a fresh
Workshop download, and for one you just compiled, because the measurement is geometry and the
look is a render — not a table someone had to fill in.

## Contents

- Two ways to look
- Measuring on the spot
- How to read the sheet
- Placing with the answer
- There is no table, by design
- Props on a slope: roll, not pitch
- Doors are not props
- Campaign audit rule

## Two ways to look

| Tool | Cost | Use |
|---|---|---|
| `render_model_views` | instant, offline, no game | the default; renders front/back/left/right/top + an info tile from the parsed VVD/VTX and VMT/VTF |
| `preview_model` | compile + nav + game launch | when the point is "does the engine draw it" — scale, textures, origin in a real room |

Both use the same camera convention, so a statement measured with one means the same with the
other.

## Measuring on the spot

```
read_model_orientation({ model: "props_urban/bench001" })
render_model_views({ model: "props_urban/bench001" })
```

For a model that is not stock, pass the archive it arrived in:

```
render_model_views({ model: "props_mymod/chair", vpk: "addons/1234567.vpk" })
```

`read_model_orientation` answers the numbers:

- `size` and `footprint` — how much floor it takes;
- `longAxis` (`x`/`y`/`square`) — which horizontal axis it is long on; a car is long on X, a
  bench on X, and a ladder reports `square` because its length is vertical;
- `originToFace.below` — how far the geometry reaches under the origin; that is the lift
  `write_prop floorZ` applies, so a barrel with `below` 26 sits on the floor at `origin.z =
  floorZ - 26`;
- `originToFace.minusX/plusX/minusY/plusY` — how far the origin sits inside each side, so a
  prop is placed against a wall without arithmetic.

`render_model_views` answers the direction. It returns one image plus the same numbers.

## How to read the sheet

Each tile is an orthographic view. The tile name says where the camera is:

| Tile | Camera | A surface you can see in this tile is the model's |
|---|---|---|
| `front` | on -X, looking +X | **-X** side |
| `back` | on +X, looking -X | **+X** side |
| `left` | on -Y, looking +Y | **-Y** side |
| `right` | on +Y, looking -Y | **+Y** side |
| `top` | above +Z, looking down | plan view: footprint, long axis |

Every tile carries an axis cross at the model origin: **+X red, +Y green, +Z blue**. That cross
is what makes the picture a fact rather than an impression — it maps a surface on screen to a
world axis.

The reading rule: find the tile that shows the front of the object (the nose, the seat and
backrest, the screen, the serving counter). That tile's camera axis is the *opposite* of the
model's forward. Examples:

- the nose is visible in `back` → the model faces **+X** → `modelForward: "x+"`;
- the seat and backrest are visible in `right` → the model faces **+Y** → `modelForward: "y+"`;
- the serving counter is visible in `front` → the model faces **-X** → `modelForward: "x-"`.

If the front is symmetric end to end (a barrel, a crate), the model has no meaningful forward:
say so and choose any yaw that fits the room.

## Placing with the answer

`write_prop` makes the correction explicit and does the arithmetic:

```jsonc
{
  "model": "models/props_urban/bench001.mdl",
  "facing": 270,          // world yaw the front should point at; 0 = +X, 90 = +Y
  "modelForward": "y+",   // what the sheet showed
  "yawOffset": 0,         // a per-model correction, only if the sheet and the room disagree
  "floorZ": 64            // origin.z = floorZ - mins.z
}
```

The written yaw is `facing - modelForwardYaw + yawOffset`, where `x+`/`y+`/`x-`/`y-` are
0/90/180/270. Leave `facing` out to write `angles` literally.

`floorZ` uses the model's own `mins.z`, so a prop rests on the floor instead of sinking into it
or floating: a barrel measured 52 units tall has its origin at the centre and needs 26 units of
lift, and that difference is what "sinks into the floor" looks like.

## There is no table, by design

Do **not** keep a list of models and their axes, and do not trust one you find. A table is
wrong the moment someone downloads an add-on, and a family rule is wrong for the next model in
that family: cars in particular mix forward axes. The model in front of you is the one that
matters, and the sheet costs a fraction of a second, so measure the exact `.mdl` you are about
to place.

The convention above is fixed and tested (a feature at `-Y` must land right of centre in the
`front` tile), so two runs on the same model give the same answer without anyone writing it
down.

The offline sheet is the default because it is the same answer for a fraction of the cost:
sub-second in-process versus a compile, a nav and a launch per view.

## Props on a slope: roll, not pitch

Source `angles` are **pitch yaw roll**. A model whose long axis is local **Y** (an escalator,
a handrail, a ramp prop) is tilted along that axis by **roll** (the third number), not pitch.
For a ramp climbing +Y, positive roll raises the +Y end: `angles "0 0 23"`. Negative roll
sinks it into the floor. A model long on **X** uses pitch instead. Verify the sign in game:
the old escalator used `-23`, which tilted it against the 23-degree ramp. `read_model_orientation`
`longAxis` tells you which of the two applies before you place it.

## Doors are not props

A rotating door's origin is the **hinge**, its leaf runs along local **+Y**, and it is placed
into an opening by `place_door`/`placeDoor`. Do not use `write_prop` facing for a door; the
sizes, hinge math and swing clearance are in [`doors.md`](doors.md).

## Campaign audit rule

An existing map can carry 90/180-degree props, because nothing forced a look when it was built.
Audit by **model family**, not by entity: render one instance of the family, decide its front
axis once, list every instance of that family in the map, and correct the yaw (or the placement)
everywhere at once. `write_prop` refuses nothing here; the check is the sheet and the yaw.

The same pass is where path damage shows up: a bench that is solid and turned into a narrow
corridor can cut the nav flow even though it is placed correctly. When a family moves, re-run
`nav_trouble_report` on the chapter rather than assuming the room still connects.

# Model facing and size

A compiled `.mdl` does **not** store which way is "front". The hull is bounds, not orientation,
and it is usually symmetric. `$sequence` frames and the skeleton decide the facing, and nothing
in the file records "this side is the nose".

So the answer is never read out of a field and never guessed from a family name: the model is
**measured on the spot and looked at**. That works for a stock prop, for a model in a fresh
Workshop download, and for one you just compiled, because the measurement is geometry and the
look is a render — not a table someone had to fill in.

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

## Recording what you measured

The sheet is the evidence; a newly measured model is worth one line so the next run does not
repeat the look. Append it to the table below with the tile that showed the front, not with a
guess. A family row is not a promise about every model in it — cars in particular mix forward
axes, so measure the exact `.mdl` you place.

| Model | Family | Front axis | Evidence (tile that showed the front) |
|---|---|---|---|
| `models/props_vehicles/cara_95sedan.mdl` | car | `x+` | `back` tile: headlights, grille and hood |
| `models/props_urban/bench001.mdl` | bench / chair | `y+` | `right` tile: seat and backrest; `front`/`back` are side profiles |
| `models/props_fairgrounds/foodcart.mdl` | food cart | `x-` | `front` tile: serving counter and windows |
| `models/props_vehicles/helicopter_rescue.mdl` | helicopter | `x-` | `front` tile: cockpit windshield and rotor |
| `models/props_fairgrounds/arcadegame01.mdl` | arcade cabinet | `x+` | `back` tile: plain rear panel, so the screen is +X |
| `models/props_fairgrounds/ferris_wheel_01.mdl` | Ferris wheel | — | no nose: the wheel plane is the orientation; yaw turns the plane |
| `models/props_fairgrounds/concession_sign_01.mdl` | sign | — | flat sign: width is local Y, keep the plane parallel to the wall |

The car and the bench were measured twice, by two independent methods: the engine preview room
(`preview_model`) and the offline sheet. They agree — the car's nose appears in the `back` tile,
and the bench's backrest sits at `-Y`, which the geometry confirms to the decimal (the top band
of vertices has a mean Y of `-12.7`), so it appears on the screen right of the `front` tile and
the seat faces `+Y`. That agreement is why the camera convention above can be trusted; the
helicopter and food-cart rows are still the earlier in-engine measurements and are worth a
second look with the sheet before you rely on them for an asymmetric prop.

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

A map built before a model was measured can carry 90/180-degree props. Audit by **model
family**, not by entity: list every instance of the family, compare its yaw with where the front
should point, and correct the model (or the yaw) once. `write_prop` refuses nothing here; the
check is a look and the table.

Measured in Santa Monica 003 and corrected in `build.mjs`:

- `bench001` (`y+`): the three west-side benches at `-1160, y` were `yaw 90` (facing the
  houses, west); `yaw 270` faces the street (east). The safe-room bench at `-820, 2500` and
  the shop benches at `x = -460/+460` were the same 90-degree error; `270/90` faces the room
  and the path. The four pairs at `x = ±420, y = 4800..5700` were removed from the finale
  approach: on that narrow strip a solid bench left 15 nav areas that could not reach the
  finale. They keep collision at the midway, where the walkway is wide enough.
- `foodcart` (`x-`): the shop carts at `x = -380/+380` and the two at `±380, 5200` were
  `0/180` (serving sides outward); `180/0` turns the counters toward the centre path.
- `helicopter_rescue` (`x-`): the finale helicopter was `yaw 270` (nose north, away from the
  team); `yaw 90` points it south, toward the approach.
- Shop wall props: `concession_sign` and `arcadegame01` have flat fronts on local X, and
  `door_urban_double01` has its leaf on local Y. The build gave all three the bay window's
  `90/270`; the correct wall-plane yaw is `0/180` (west row) and `180/0` (east row). The bay
  window itself keeps `90/270`, because its width is local X.

The car rows were not changed: `cara_95sedan` is `x+`, so the `90/270` yaws put the parked
cars along the north-south street, which is correct.

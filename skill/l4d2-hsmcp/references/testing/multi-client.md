# Testing with more than one client

A single listen server cannot prove a two-team Versus or Scavenge round. These are the
ways to get more than one client on one PC, and what each actually allows.

## What was tried

1. Two `left4dead2.exe` processes with `-multirun`: the second one starts, but its D3D
   device fails in fullscreen (`Failed to create D3D device`).
2. Two processes with `-multirun -windowed -w 1280 -h 720`: **both start**. The second
   connects to `127.0.0.1:27015` and loads the map.
3. The connection is then dropped:

   ```
   STEAMAUTH: Client ... received failure code 8
   Dropped ... from server (No Steam logon)
   Disconnect: No Steam logon.
   ```

One Steam account cannot authenticate two clients. `-insecure` disables VAC, not Steam
identity.

## Before you call it an auth failure

`No Steam logon` is also what a stale or half-logged-in client produces, and the first fix is
not a second account:

1. **One client at a time.** Close every `left4dead2.exe` before the next test, `-multirun`
   included. The first client holds the Steam session; the second is what makes the message
   appear.
2. **Restart the game client.** If it persists, restart Steam. Sometimes one restart is not
   enough: the auth state is cached per process, so retry a second time before concluding the
   session is unusable.
3. Only then treat it as the account limit and move to the dedicated server or split-screen.

The same rule applies to a run that just lost the connection: a new launch on top of the stale
window reproduces the failure. `references/testing/harness.md` records how the harness closes
the pid it started; a window started by hand is not tracked, so close it yourself.

## Split-screen

The PC build has an unsupported split-screen mode. Community guides use:

```
ss_enable 1
ss_splitmode 2
```

usually through a `split-screen.txt` config, `exec split-screen.txt`, a controller for the
second player, and menu add-ons that expose the mode. Related commands seen in guides:
`connect_splitscreen <ip> 2`, `cmd2 jointeam 2`, and per-player `cmd1`/`cmd2` binds.

**Tested here:** launching the map with `+ss_enable 1 +ss_splitmode 2` did **not** split the
viewport; the frame stayed single-player. The commands likely need to run after the map is
loaded, with a controller/add-on, or through the community config. Treat split-screen as
unverified until a frame shows two viewports.

Split-screen stays inside **one client and one Steam account**, so it bypasses the
`No Steam logon` problem. In co-op/Survival it can add a second local survivor. Whether the
second local player can join the Infected team in Versus/Scavenge is not verified; a
two-team round still needs the dedicated-server route or a second account.

## Solo options that do work

| Option | What it gives | Cost |
|---|---|---|
| Dedicated server + one client | server has no Steam login; survivor bots fill the other team; the client can join Infected | install `srcds` (SteamCMD app `222860`) |
| Second Steam account | two authenticated clients | an account and a second game licence |
| Split-screen | local players on one client | the PC build's split-screen support is not verified here |

The dedicated server is the only route that keeps one account and still gives a populated
server. It is a separate install, not a second login.

## What one client proves

- the mission mode is read (`survival`, `scavenge`, `versus`);
- the map loads with its nav;
- the mode script runs (`anv_versus.nut`);
- the HUD appears (Survival timer, Scavenge score `0 / 16`);
- screenshots of the running map.

It does **not** prove a full two-team round. Say "verified load/HUD", not "round verified",
until a populated server has played it.

## Cleanup

Two windows and a listen server are three processes. Kill every `left4dead2.exe` started by
the test, close the server, and remove the screenshots. The game directory is not a test
artefact store.

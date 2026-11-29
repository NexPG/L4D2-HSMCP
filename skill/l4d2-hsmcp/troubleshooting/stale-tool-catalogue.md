# Stale MCP tool catalogue

## Do this first

If a documented tool answers `Unknown tool`, or the client advertises fewer tools than
`health` reports, **rebuild and reconnect**. Do not hand-edit files or invent a workaround for
a capability the client cannot see: the tool may exist in `dist/` while the client still holds
the list it was given at connect time.

## Symptom

- `Unknown tool 'l4d2-hsmcp.<name>'` for a tool named in `references/tools/index.md`.
- The client shows fewer tools than `health` reports (for example 328 against 330), or a new field is absent from a reply.
- A skill page describes a step whose tool is not callable.

## Cause

An MCP client captures the tool list when it connects. A rebuilt `dist/` does not update an
already-connected session, and an old build serves an older set of tools. The failure is
silent: it looks like a missing feature, not a stale process.

## Check

1. Call `health`: read `tools.count`, `tools.build.builtAt`, `tools.build.sourceAt` and
   `tools.build.stale`.
2. Compare that count with the client's advertised tool names. If `stale` is `true`, or the
   counts disagree, the session is behind the source.
3. Do not trust a remembered count. `docs/tools/README.md` is generated from the registry and
   states the count the repository currently has.

## Fix

- Run `pnpm build` from the repository root; `health.build.note` names the same command.
- Reconnect or restart the MCP client so it re-reads the catalogue.
- Verify with a harmless read call (`health`, `read_model_catalog` with a small limit) before
  relying on a write tool.
- If a tool is still absent after reconnect, search `references/tools/index.md`: a registered
  tool absent from that page is a skill defect, and `test/tools/skill.test.ts` should fail.

The same rule applies to tool **schemas**: a new output field needs a reconnect just as a new
tool does.

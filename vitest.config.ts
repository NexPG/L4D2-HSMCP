import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Runs once in the main process, before any worker. Most of this suite drives the real
    // Source toolchain, and a green summary full of silent skips is indistinguishable from
    // a green summary that proved something -- so the run says what it could not test.
    //
    // Deliberately not `setupFiles`: that is loaded once per test file, in a separate
    // worker process each time, so the notice printed sixteen times and a module-level
    // guard could not see across processes.
    globalSetup: ["./test/support/global-setup.ts"],
    // A 5 s default was too tight for a suite that drives the real toolchain: measured on
    // 11.12.2026, `rules.test.ts` (VMF segmentation) and `livejournal.test.ts` (a sidecar
    // round trip) each crossed 5 s during a full run and passed in isolation, so the default
    // was failing tests for the machine's load rather than for their behaviour. 30 s still
    // fails a genuine hang, and the tests that need minutes (compiles, game launches) keep
    // declaring their own.
    testTimeout: 30_000,
  },
});

# Intent: v0.1.1 Never show a stale game version

- Version: 0.1.1
- Kind: fix
- Date: 2026-12-03
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.1.1/ (live once `tools/test-build.sh` has run)

## Ticket

The game always shows the version it is actually running. Today a dev server that keeps running across a
version bump keeps showing the old version, so the producer cannot tell whether he is testing the latest code.

## Symptom and reproduction

1. Start `npm run dev` (port 5173) on v0.1.0.
2. Start the next version with `tools/new-feature.sh` (VERSION and `apps/client/package.json` become 0.2.0).
3. Reload http://localhost:5173: the HUD still says "Clanfall 0.1.0" and `window.__game.version` is "0.1.0",
   although the page runs the new code. Found on 2026-12-03 after the producer asked whether the link ran the latest version.

Cause: `apps/client/vite.config.ts` read `package.json` with `readFileSync` once, when the server started.
Vite only restarts on changes to the config and its imports, so the bump went unnoticed.

## Expected behaviour

The version label and `window.__game.version` always equal the repo's `VERSION` for the code being served.

## Wiki impact

- Wiki impact: none, because no rule, content or player-facing text other than the version label changes.

## Out of scope

- Showing the git commit in the label; a served build per version (harness: `tools/test-build.sh`).

## Acceptance criteria

1. `vite.config.ts` imports `package.json`, so a version bump restarts a running dev server.
2. The smoke e2e fails when the served version differs from `VERSION` (regression test).
3. Verified on the producer's running dev server on 5173: it restarted by itself and reports the new version.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Should the label show the running version even on a long-lived dev server? | Yes: "are you sure that it runs the latest version?" (2026-12-03, Andrei). |

## Decisions log

- 2026-12-03: intent created and agreed from the producer's question; fix kept as its own patch per the one-fix-per-patch rule.

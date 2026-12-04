# Intent: v0.24.0 Art pass 1: board, structures, UI

- Version: 0.24.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.24.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

The game gets its look. Painted hex tiles per type and season tint, Grove and Crag, every structure at three
levels, card frames per rarity and omen kind, HUD and trays. Atlases packed at @1x and @2x (TexturePacker
once its licence is confirmed; until then our own free packer script, which TexturePacker replaces as a drop-in, Q2),
named per docs/ASSETS.md, each with provenance. The wiki embeds the art.

## Why

First impressions and readability on phones.

## Scope

- Assets pipeline run for all catalog ids
- Client switches from procedural to atlases with procedural fallback

## Out of scope

- Units, VFX, audio (0.25.0)

## Acceptance criteria

1. Manifest has art for every catalog id.
2. Budgets met.
3. Producer approves the visual baselines.

## Tests and gates

- Tests: asset lint, manifest completeness (every catalog id has art), atlas load test
- Extra gates: texture memory budget in perf e2e; visual baselines approved by the producer
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: all structure and tile pages (images)

## Assets

Final 2D art for tiles, structures and UI.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Art source: AI-generated then hand-cleaned, commissioned artist, or both? Proposal: AI concepts plus cleanup, with provenance per file; commission key art later. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Can you confirm the TexturePacker licence (CLI use) before this version? Proposal: Needed by 0.24.0. | Not confirmed yet (2026-12-04). Until Andrei confirms the TexturePacker licence, atlases are packed by our own free packer script; TexturePacker is a drop-in later. |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
- 2026-12-04: ticket aligned with the Q2 answer: atlases come from the free packer until the TexturePacker licence is
  confirmed (review of PR #1).

# Intent: v0.14.0 Clans and Thanes

- Version: 0.14.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.14.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Runs start with a clan pick. Each clan has a Thane who fights from the Longhearth every battle and grows after
each one (Brannoc Ashhand of Emberhold, Hulda Greystone of Stonebound, Saela Wavecrest of the Tidecallers, Oren
Fogbinder of the Mistweavers), three clan skills raised one level at a season change instead of the Longhearth,
two structures that only appear in that clan's shop, and 1 starting devotion with its patron (always drawn).
The neutral Hearthwarden is retired.

## Why

Clans give replay variety and a clear first plan for each run.

## Scope

- Core: clan catalog, Thane growth, 12 skills, 8 clan structures
- Client: clan pick, Thane panel, season-change choice now includes skills

## Out of scope

- Clans 5 and 6 (0.23.0)
- Clan unlocks and progression (not planned)

## Acceptance criteria

1. Every skill level has a test.
2. Clan structures never appear in another clan's shop (property).
3. Each clan finishes a bot run in e2e.

## Tests and gates

- Tests: Thane growth, skill levels, clan-only shop entries, starting devotion; mirror runs per clan
- Extra gates: balance: each clan 40 to 60% run win rate against the bot field
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: clans.md, clans/*.md (4 new); structures/*.md (8 new); thane.md (new)

## Assets

Procedural crests and Thane tokens (`crest.<clan>`, `unit.thane.<clan>`).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | The four clans, Thanes and patrons as in GAMEPLAY.md (Emberhold/Vedra, Stonebound/Orm, Tidecallers/Skarn, Mistweavers/Ilsa)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | One Thane per clan (no two-hero clan)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | All four clans open from the first run (no unlocks)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.

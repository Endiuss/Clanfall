# Intent: v0.13.0 Patrons and devotion

- Version: 0.13.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.13.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

Omens now belong to patrons. Each run draws 3 of the 4 patrons. Buying a patron's omen gives that patron +1
devotion (devotion Boons give more). Devotion 2, 4 and 7 unlock the patron's permanent powers and allow Tier II,
III and IV omens of that patron. Patrons: Vedra the Stormmother (Levy damage), Orm the Stonewarden (Melee Armor),
Ilsa the Seer (Arcane Regen and Insight) and Skarn the Coiled (Crit and Poison). About 15 omens per patron.

## Why

Committing to one or two patrons is how a run's identity forms.

## Scope

- Core: patrons, devotion, powers, omen gating
- Content: about 60 patron omens
- Client: devotion meters, power tooltips

## Out of scope

- Shapeshift Rites (0.22.0)

## Acceptance criteria

1. Powers apply exactly at their thresholds (tests per patron).
2. Patron draw always has 3 distinct patrons and is seeded.
3. Generated wiki pages for every patron and omen.

## Tests and gates

- Tests: patron draw (3 of 4, deterministic), devotion counts, thresholds unlock powers and tiers, every omen's effect
- Extra gates: balance: each patron's win rate (bot runs won among the runs it was drawn in) is within 10 points of
  the average over the four patrons
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: patrons.md, patrons/*.md (4 new); omens/*.md (about 60 new); devotion.md (new)

## Assets

Procedural patron sigils (`icon.patron.<id>`).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Patrons Vedra the Stormmother, Orm the Stonewarden, Ilsa the Seer and Skarn the Coiled, with the themes in GAMEPLAY.md? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Devotion thresholds 2 / 4 / 7, and 3 of 4 patrons per run? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Skarn's Shapeshift (turn a structure into a random higher-rarity one) now, or with the content wave in 0.22.0? Proposal: 0.22.0, once there are enough Rares and Epics to land on. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 4 | The gate "no patron in more than 40% of bot winning runs" cannot pass with 3 of 4 patrons per run (one is in at least 75% of wins). Which measure? Proposal: win-rate spread. | "Win rate spread" (2026-12-04, Andrei): each patron's win rate within 10 points of the average. |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.
- 2026-12-04: balance gate replaced (Q4, review of PR #1): the 40% presence limit could not pass with 3 of 4 patrons per run.

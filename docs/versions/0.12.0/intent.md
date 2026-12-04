# Intent: v0.12.0 Omens v1

- Version: 0.12.0
- Kind: feature
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.12.0/ (live once `tools/test-build.sh` has run)
- Design target: `docs/design/GAMEPLAY.md` (redesign of 2026-12-04, Battlegrounds-style auto-battler)

Status moves draft -> questions-open -> agreed -> shipped. The version folder holds three files: this intent (what
and why), `specs.md` (how) and `plan.md` (the work, derived from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

## Ticket

After the shop comes the Omen phase. Three omens are offered from the run's omen stream; the player buys any
they can afford with Insight (Tier I 3, II 6, depends on Q1) and can reroll for Insight (1, 2, 3, 5, 8, then 8).
Kinds: Sigil (dropped on one structure, buffs the units it sends; one per structure, a new one replaces the old
after a confirm), Oath (permanent settlement-wide rule, such as "Levy structures cost 1 less" or "Ranged appear
twice as often in the shop"), Rite (one-off: level up a Folk structure for free) and Boon (instant Silver,
Insight or Kin). Omens use the effect DSL. The phase can be skipped.

## Why

The card draft is the second axis of build choice and the bridge to patrons.

## Scope

- Core: omen catalog (16 neutral), stream, prices, rerolls, limits, effects
- Client: omen tray, drag a Sigil onto a structure, Oath list in HUD

## Out of scope

- Patrons, devotion, Tier III and IV (0.13.0)

## Acceptance criteria

1. Each omen has a unit test of its effect and a generated wiki page.
2. Copy limits hold over 1000 seeded runs (property).
3. Placing, replacing and skipping work on mouse and touch.

## Tests and gates

- Tests: omen stream determinism, price and reroll ladders, copy limits, Sigil replacement, each omen's effect test
- Extra gates: adversarial review of omen rules
- Standing gates: `npm run ci:full` (unit, property, mutation, Playwright desktop + mobile + perf), wiki drift test,
  `tools/test-build.sh` link verified by e2e and sent to the producer.

## Wiki impact

- Pages: omens.md, omens/*.md (16 new); currencies.md (Insight)

## Assets

Procedural omen frames per kind (`ui.omen.<kind>`).

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Omen prices by tier 3 / 6 / 12 / 24 Insight and reroll 1, 2, 3, 5, 8 then 8? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 2 | Sigils: one per structure, a new one replaces the old after a confirm? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 3 | Copy limits per run: Oaths 1, everything else 2? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |
| 4 | Before patrons arrive, offer only the neutral pool (about 16 omens, Tier I and II)? Proposal: Yes. | Proposal accepted: "start implementing. go ahead with the implementation and with testing" (2026-12-04, Andrei) |

## Decisions log

- 2026-12-04: intent rewritten for the Battlegrounds-style redesign (the territory-war draft of 2026-12-03 is discarded);
  questions asked in chat in one batch.
- 2026-12-04: questions answered (Andrei accepted every proposal with "start implementing"); status agreed.

# Intent: v0.8.1 Vertical shop

- Version: 0.8.1
- Kind: fix
- Date: 2026-12-04
- Status: agreed
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.8.1/ (live once `tools/test-build.sh` has run)

Status moves draft -> questions-open -> agreed -> shipped. With `specs.md` (how) and `plan.md` (the work, derived
from the two). The fix is written only when the plan is `ready`.

## Ticket

The shop is a column on the right that shows all four cards, Reroll and Lock whole, with no scroll bar.

Andrei on 0.7.0 (2026-12-04): "i don't like the scroll bar. Maybe a vertical shop on the right would fit better".

## Symptom and reproduction

Any seed, desktop browser 1920 px wide: the shop is a strip along the bottom; its cards are cut off at the bottom
edge (card text runs past the 104 px strip) and a horizontal scroll bar shows under them. On phones the strip
scrolls sideways to reach the fourth card.

## Expected behaviour

- The shop is a column on the right edge, from below the HUD to the bottom of the screen: Reroll and Lock on top,
  then the four cards, each fully visible; nothing inside it or on the page scrolls.
- The board is fitted in the space left of the column, so every colonized hex can be reached.
- On phones (600 px wide or less) the column is narrower and the cards show name, price and the Merge badge only
  (the full rules text is in the card's title and in the wiki).
- Dragging a card still builds wherever it is dropped on the board; releasing over the shop cancels.

## Out of scope

- Card art and tag icons (0.24.0), the inspect panel layout, the battle screen.

## Wiki impact

- Pages: board.md (controls: the shop column), shop.md (where the shop is).

## Acceptance criteria

1. A regression test that fails on `main` and passes on this branch: `e2e/layout.spec.ts` (no overflow in the shop,
   every card and button inside the screen, every colonized hex left of the shop), desktop and mobile.
2. Every existing build, shop, run and playthrough e2e passes unchanged on desktop and mobile.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | Shop as a right-hand column instead of the bottom strip? Proposal: Yes, Andrei's own suggestion. | "Maybe a vertical shop on the right would fit better. Go ahead with the plan" (2026-12-04, Andrei) |
| 2 | Phones: same column, narrower, cards without rules text? Proposal: Yes; told Andrei in chat before building. | Proposal stated in chat (2026-12-04); covered by "Go ahead with the plan" |

## Decisions log

- 2026-12-04: intent created from Andrei's feedback on 0.7.0; status agreed.

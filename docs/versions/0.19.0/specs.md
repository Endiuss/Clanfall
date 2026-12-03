# Specs: v0.19.0 Hollowkin and special holdings

- Version: 0.19.0
- Date: 2026-12-04
- Status: draft
- Intent: intent.md

How the intent is built, precisely enough that two agents would write the same code. Status moves
draft -> agreed -> shipped. It can be agreed only after every question in the intent is answered; anything
that depends on an answer says "(depends on Q<n>)" until then. Questions about the logic go in the intent.

## 1. Data model

Types and state changes (integers only in game state).

## 2. Rules and algorithms

Formulas, order of resolution, edge cases, new `RULES` keys with starting values, command and error names.

## 3. Client

Rendering, input, UI fields and `data-testid`s, debug API changes, performance approach.

## 4. Server, tools and data

API changes, replay and balance tools, fixtures, migrations and compatibility.

## 5. Catalog and wiki

Catalog entries and the generated wiki pages that change.

## 6. Assets

Placeholder or final assets, names per `docs/ASSETS.md`.

## 7. Test plan

Unit, property (invariants listed), e2e (specs, test ids, visual baselines), perf thresholds, mutation targets.

## 8. Files touched, by lane

Paths grouped by role lane so lanes can run in parallel without editing the same files.

## 9. Risks

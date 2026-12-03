# Specs: v0.5.0 Battle simulator v1

- Version: 0.5.0
- Date: 2026-12-04
- Status: draft
- Intent: intent.md

Written in full once every question in the intent is answered (harness rule: intent + specs -> plan). Until then
this file holds only the design notes below; anything that depends on an answer says "(depends on Q<n>)".

## Design notes

- Ticket summary: Pure deterministic `battle(seed, boardA, boardB)`: 20 ticks/s, 60 s cap, spawn from camps, move, target, melee and ranged attacks, healing, flat Armor, towers, a neutral Hearthwarden from the Longhearth, Rising Frost, event log and hash. Headless CLI `tools/battle.ts`.
- Rules source: `docs/design/GAMEPLAY.md`; numbers there marked *(proposal)* depend on this intent's questions.

## 1. Data model
## 2. Rules and algorithms
## 3. Client
## 4. Server, tools and data
## 5. Catalog and wiki
## 6. Assets
## 7. Test plan
## 8. Files touched, by lane
## 9. Risks

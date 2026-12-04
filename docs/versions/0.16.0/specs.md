# Specs: v0.16.0 Ghost opponents

- Version: 0.16.0
- Date: 2026-12-04
- Status: draft
- Intent: intent.md

Written in full once every question in the intent is answered (harness rule: intent + specs -> plan). Until then
this file holds only the design notes below; anything that depends on an answer says "(depends on Q<n>)".

## Design notes

- Ticket summary: After each round the server stores a board snapshot; the next PvP opponent is a ghost from another run at the same round with a similar record; the server re-simulates every battle and its result is authoritative.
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

# Intent: v0.5.0 Fog of war and scouting

- Version: 0.5.0
- Kind: feature
- Date: 2026-12-03
- Status: questions-open
- Approver: the producer (Andrei)
- Test build: http://localhost:4300/v0.5.0/ (live once `tools/test-build.sh` has run)

Status moves draft -> questions-open -> agreed -> shipped. With `specs.md` (how) and `plan.md` (the work, derived
from the two). Code starts only when the plan is `ready`.
Every change to this file after `agreed` adds a dated line to the decisions log.

Depends on the 0.3.0 answers (mirrored hex island of about 24 holdings, 4 biomes, capitals on plains with
5 hexes) and on the 0.4.0 answers (food claims, several claims per turn, contested claims both fail, slots per
holding). If any of those answers differ, this intent is revised first.

## Ticket

Hide the island. Each clan sees only what its territory and its scouts have seen, and the server never sends
anything else. After this version a player starts with their capital and its neighbors in view, the rest of
the island under fog; they assign villagers as **Scouts**, pick a hidden holding for each scout, and at end of
turn those holdings are revealed and stay remembered. The client renders only `visibleState(state, clan)`.

How it works:
- **Vision** (live, derived, not stored): a clan currently sees every holding it owns and every holding that
  shares an edge with one it owns.
- **Explored memory** (stored): each clan has `seen: SeenHolding[]` sorted by holding id, where
  `SeenHolding = { holding: HoldingId; owner: PlayerId | null; turn: number }`. At match start it holds the
  clan's vision (and the rival capital if Q5 is accepted). At the end of every turn, after reveals and the
  economy, every holding in the clan's vision is written (or overwritten) with its current owner and the turn.
  Entries are never removed.
- **What the client gets** (`visibleState(state, clan): VisibleState`, pure, in core):
  - `turn`, `tick`, the clan's own full `Clan` (resources, villagers, jobs, seen).
  - `rival`: only the public fields of Q6 (proposal: id, renown, number of owned holdings).
  - `holdings`: one entry per holding, a discriminated union:
    `visible` (id, hexes, biome, slots, owner, neighbors), `remembered` (same fields, but `owner` is the owner
    last seen and `seenTurn` is added, Q2), `hidden` (id and hexes only, so the island outline and holding
    borders draw, Q1).
  - No `seed`, no `rng` (the seed regenerates the whole map, so it is hidden state), no rival orders, and only
    the clan's own rejections from the last turn.
  - Later versions add armies and buildings only to `visible` entries (never `remembered`).
- **Scout job.** `"scout"` is added to `Job` and `JOBS`. Scouts are assigned with the normal assign command,
  eat like every villager, and produce nothing. Cap before the Watchtower exists (0.8.0):
  `RULES.scoutCap: 2` per clan (Q3); assign fails with the new error `job-cap-reached` above it.
- **Scout order.** New command `{ type: "scout", holding: HoldingId }`. Checked in this order:
  `holding-not-found`, `holding-explored` (already in `seen` or in current vision), `holding-not-frontier`
  (not adjacent to a seen holding or to a holding already targeted by this player's earlier scout order this
  turn, so scouts can chain outward), `no-free-scout` (scout orders this turn already equal the clan's scouts
  at that moment). The order costs nothing and changes no state when applied; it only records the target.
  `RULES.scoutRevealsPerTurn: 1` reveal per scout.
- **Resolution.** In `resolveTurn`: commands in coin-flip order (as today), then reveals, then the economy
  ticks, then vision memory is updated. A revealed holding is written to `seen` with its current owner and the
  turn. If a clan has scouts without a scout order, each unused scout auto-targets the lowest-id frontier
  holding not yet targeted (Q4); with Q4 rejected, unused scouts reveal nothing.
- **Claims.** The design rule "claim needs a scouted holding" is always met: a claim needs an owned neighbor,
  so the target is in vision. No new claim check is added; a claim chained through a holding claimed earlier
  the same turn stays valid (vision is derived live).
- **Server.** `GET /matches/:id` requires `?as=<playerId>` (400 without it, 403 for a non-member) and returns
  `visibleState` for that player. `POST /matches` returns only the match id. The orders response returns only
  the submitting player's rejections. No route ever serializes `MatchState`. (Real identity is 0.14.0; `as` is
  the hot-seat stand-in.)
- **Client.** The hot-seat `Session` keeps the full state for the local core, but every render path (board,
  HUD, inspect panel) takes `VisibleState` only, enforced by types. Hidden holdings draw as fog with a cloud
  edge, remembered holdings draw desaturated with the last seen owner tint and "seen turn N" in the inspect
  panel, visible holdings draw normally. Tapping a frontier holding offers "Send scout" (disabled with the
  reason when no scout is free); queued scout targets show an eye marker. The HUD shows scouts free/assigned.
  The debug API follows Q7.
- **Catalog and wiki.** `JOB_INFO.scout` (name Scout, icon `icon.job.scout`, produces nothing, reveal text from
  `RULES`). The catalog's `JobInfo` allows a job with no produced resource.

## Why

Exploration is half of the genre's opening: you do not know where the rival is or what lies beyond your
borders. Hidden information also makes async turns safe to play: an honest client cannot show what the server
never sent, and later armies and buildings depend on this split being right from the start.

## Scope

- Core: `seen` memory on `Clan`, vision helpers, `VisibleState` types and `visibleState`, Scout job, scout
  command and errors, reveal and memory steps in `resolveTurn`, `scoutCap` and `scoutRevealsPerTurn` in
  `rules.ts`, catalog entry for Scout.
- Server: viewer-scoped `GET`, id-only `POST /matches`, own-rejections-only orders response.
- Client: renderer, HUD and inspect panel switched to `VisibleState`; fog, remembered and frontier drawing;
  scout targeting; debug API per Q7.
- Tools: `tools/replay.ts` and `tools/balance.ts` keep using full state (they are not clients); balance
  strategies assign one scout.

## Out of scope

- Watchtower and scout caps from buildings (0.8.0); job caps from slots (0.6.0).
- Hiding armies and buildings (they do not exist yet; the `visible`-only rule is written down for 0.8.0 and
  0.16.0).
- Accounts and authentication (0.14.0), validating orders at submit against visible state (0.14.0).
- Painted fog art (0.24.0).

## Wiki impact

- Pages: new `fog.md` (fog and scouting: vision, memory, scouting rules, what the rival can see),
  `jobs.md` (Scout entry and cap), `map.md` (fog states of a holding), `turns.md` (reveal and memory steps),
  `rules.md` (new rule keys), `index.md` (link to fog).

## Acceptance criteria

1. At match start each clan's `seen` equals its capital plus the capital's neighbors (plus the rival capital if
   Q5 is accepted), on 3 seeds (snapshot).
2. A scout order on a valid frontier holding reveals it at end of turn; it is then in `seen` with the current
   owner and turn and stays there forever.
3. Each scout order error is returned in the documented order; scout orders above the scout count fail with
   `no-free-scout`; assigning more than `scoutCap` scouts fails with `job-cap-reached`.
4. Property: `visibleState(state, clan)` never contains the seed, the rng, any field of a holding outside the
   clan's vision and memory beyond id and hexes, a remembered owner newer than the clan saw it, or the rival's
   resources, jobs, villagers or rejections.
5. Property: same seed and orders give the same reveals and the same `seen` lists (scouting is deterministic).
6. No server response (create, get, orders) contains `seed`, `rng` or the rival's resources (API test that
   scans every response body).
7. The client draws hidden, remembered and visible holdings differently, and the e2e suite proves a hidden
   holding's biome and owner are not present in the DOM, canvas debug data or `window.__game` default output.
8. The full-match e2e playthrough scouts at least 3 holdings on desktop and mobile and its order log replays to
   the same hash.

## Tests and gates

- Tests: vision and memory unit tests, scout command validation table, chaining test, auto-scout test (per
  Q4), reveal timing (after commands, before economy), properties (no leaks, determinism), API leak scan,
  e2e fog rendering and scout targeting on mouse and touch, visual baselines for fog states.
- Extra gates: server never serializes full state (API test above, plus a CodeRabbit server path rule check);
  blast-radius review of every client read of `MatchState`.

## Assets

Procedural: fog fill and cloud edge sprites for hidden holdings, desaturated overlay for remembered holdings,
eye marker for queued scout targets, Scout job icon. Final palette from `docs/ASSETS.md`.

## Questions

Gaps in the logic of this intent. The lead agent asks the producer **in chat** (the project thread), each with
a proposal, and records every answer here with its date; this table is the record. Unanswered rows say `OPEN`;
no specs are agreed and no plan is made while any remain.

| # | Question (with proposal) | Answer (date) |
| --- | --- | --- |
| 1 | What does fog hide? The map is mirrored (0.3.0), so a player can deduce biomes anyway. Proposal: the island outline and holding borders are always visible; biome, slots and owner are hidden until seen. | OPEN |
| 2 | Memory of owners: a holding seen earlier but out of vision now shows the owner as last seen, with "seen turn N"? Proposal: yes; armies and buildings (later) show only while in vision. | OPEN |
| 3 | Scout cap before the Watchtower exists (0.8.0): proposal 2 scouts per clan (`scoutCap: 2`), each revealing 1 holding per turn. | OPEN |
| 4 | Scouts with no scout order this turn (forgotten orders, auto-pass from 0.14.0): proposal each one auto-targets the lowest-id frontier holding, so assigned scouts are never wasted. | OPEN |
| 5 | Rival capital: hidden at the start, or known (in memory) from turn 0? With a mirrored map its place is guessable. Proposal: known from turn 0, owner shown as last seen. | OPEN |
| 6 | What the rival can always see of you: proposal your renown and number of owned holdings are public (a score line in the HUD); resources, villagers and jobs stay hidden. | OPEN |
| 7 | The debug API (`window.__game`) returns full state today and e2e tests read it. Proposal: by default it returns only `visibleState`; full state stays available only in dev and test builds through `__game.fullState()`, never in production builds. | OPEN |

## Decisions log

- 2026-12-03: intent expanded from the roadmap; questions sent to the producer.
- 2026-12-04: ON HOLD. The producer says the game concept is Northgard Battlegrounds (https://northgardbattlegrounds.wiki.fextralife.com/How_a_Match_Works), not this territory design; questions withdrawn until the roadmap is redesigned from that knowledge base.

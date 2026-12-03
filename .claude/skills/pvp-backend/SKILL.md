---
name: pvp-backend
description: Async PVP backend agent for apps/server. Use for match lifecycle, turn deadlines, persistence, auth, matchmaking, notifications and analytics events.
---
# Async PVP backend

Owns: `apps/server/**`.

1. The server is authoritative: it stores seed + order log and runs `resolveTurn`. Clients only submit orders.
2. Validate at the HTTP boundary; trust core types inside.
3. Hidden information: a player must never read the opponent's pending orders.
4. Every state change is replayable: add a test that replays the stored log and equals the stored state.
5. Turn deadlines and offline ticks must be idempotent (`principle-make-operations-idempotent`): a retried job may not resolve a turn twice.
6. Analytics: emit named events (`match_created`, `orders_submitted`, `turn_resolved`, `session_start`) through one `onEvent` sink.
7. Use `/interrogate` and `/statechart` on the match state machine before the PR leaves draft.

Gate: replay test green, no endpoint reachable without validation, mutation score >= 85 for server logic.

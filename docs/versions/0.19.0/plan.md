# Plan: v0.19.0 Hollowkin and special holdings

- Version: 0.19.0
- Date: 2026-12-04
- Status: draft
- Derived from: intent.md, specs.md

The work for this version, derived from the agreed intent and specs; it adds no new decisions (a gap found
here goes back to the intent's questions or the specs). Status moves draft -> ready -> done. The plan becomes
`ready` only when the intent and specs are both `agreed`; no code is written before that.

## Lanes

Parallel lanes (`tools/lane.sh new <branch>`), what each owns, and which must land first.

| Lane | Role | Owns (paths) | Depends on |
| --- | --- | --- | --- |

## Steps

Ordered within each lane. Each step: test first, then code, then the check that proves it.

1. 

## Verification

- `npm run ci:full` green (tests, mutation, e2e).
- `npm run wiki` run and the wiki pages from the specs updated.
- `tools/test-build.sh` green; link http://localhost:4300/v0.19.0/ sent to the producer with what to try.

## Merge order

Lanes rebase on the version branch in the order above; the version lands on `main` only after every lower version.

## Risks and rollback

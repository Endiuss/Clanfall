import { asPlayerId, createMatch, type MatchState } from "../src/index.js";

export const A = asPlayerId("alice");
export const B = asPlayerId("bob");
export const newMatch = (seed = 42): MatchState => createMatch(seed, [A, B]);

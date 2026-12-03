// Bot-vs-bot balance sweep for the economy agent. Plays N seeded matches between two scripted
// strategies and prints win rate by final renown. Usage: npx tsx tools/balance.ts [matches] [turns]
import { JOBS, RULES, asPlayerId, asTileId, claimCost, createMatch, resolveTurn, type Command, type MatchState, type PlayerId } from "@clanfall/core";

type Strategy = (s: MatchState, me: PlayerId) => Command[];

const expander: Strategy = (s, me) => {
  const clan = s.clans.find((c) => c.id === me)!;
  const cmds: Command[] = [{ type: "assign", job: "farmer", count: Math.ceil(clan.villagers / 2) }, { type: "assign", job: "woodcutter", count: Math.floor(clan.villagers / 2) }];
  if (clan.resources.wood >= claimCost(s, clan)) {
    const target = s.tiles.find((t) => t.owner === null && t.neighbors.some((n) => s.tiles[n]?.owner === me));
    if (target) cmds.push({ type: "claim", tile: asTileId(target.id) });
  }
  return cmds;
};
const turtle: Strategy = (s, me) => {
  const clan = s.clans.find((c) => c.id === me)!;
  return [{ type: "assign", job: "farmer", count: clan.villagers }];
};

const [n = 200, turns = 20] = process.argv.slice(2).map(Number);
const A = asPlayerId("expander"), B = asPlayerId("turtle");
let aWins = 0;
for (let seed = 0; seed < n; seed++) {
  let s = createMatch(seed, [A, B]);
  for (let t = 0; t < turns; t++) s = resolveTurn(s, new Map([[A, expander(s, A)], [B, turtle(s, B)]])).state;
  const [a, b] = s.clans.map((c) => c.resources.renown);
  if (a! > b!) aWins++;
}
console.log(`expander beat turtle in ${aWins}/${n} matches over ${turns} turns (jobs: ${JOBS.join(",")}, ticks/turn ${RULES.ticksPerTurn})`);

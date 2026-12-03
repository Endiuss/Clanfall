// Every balance number lives here so the economy agent can tune it in one file
// and the mutation tests catch any untested change.
export const RULES = {
  startingVillagers: 5,
  startingResources: { food: 30, wood: 20, gold: 0, renown: 0 },
  foodPerFarmer: 2,
  woodPerWoodcutter: 2,
  goldPerMiner: 1,
  foodPerVillager: 1,
  renownPerTile: 1,
  claimWoodPerOwnedTile: 10,
  ticksPerTurn: 12,
  mapSize: 6,
} as const;

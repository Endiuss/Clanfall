import { randomInt } from "node:crypto";
import { createHttpServer } from "./http.js";
import { MatchService } from "./matches.js";

const port = Number(process.env.PORT ?? 8787);
const matches = new MatchService(() => randomInt(0, 2 ** 31));
// Analytics sink stub: logs JSON lines. Swap for the real provider in the analytics milestone.
const onEvent = (name: string, data: object) => console.log(JSON.stringify({ t: new Date().toISOString(), name, ...data }));

createHttpServer(matches, onEvent).listen(port, () => console.log(`clanfall server on http://localhost:${port}`));

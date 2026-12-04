import { createHttpServer } from "./http.js";

const port = Number(process.env.PORT ?? 8787);
// Analytics sink stub: logs JSON lines. Swap for the real provider in the analytics version.
const onEvent = (name: string, data: object) => console.log(JSON.stringify({ t: new Date().toISOString(), name, ...data }));

createHttpServer(onEvent).listen(port, () => console.log(`clanfall server on http://localhost:${port}`));

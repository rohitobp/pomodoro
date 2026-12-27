/** Starts the backend. `npm run dev` and `npm start` do it together with the site. */
import "./env";
import { closeDb } from "./db";
import { closeMail } from "./mail";
import { createApp } from "./app";
import { ACCOUNTS, HOST, PORT } from "./settings";

const server = createApp().listen(PORT, HOST, (e?: Error) => {
  if (!e) return console.log(`The backend listens on http://${HOST}:${PORT}, ${ACCOUNTS ? "with" : "without"} accounts.`);
  console.error(`The backend could not start: ${e.message}`);
  process.exit(1);
});
// nobody may keep a connection busy by sending very slowly
server.requestTimeout = 20_000;
server.headersTimeout = 10_000;
// longer than the site keeps its own, so that it never writes to one that is closing
server.keepAliveTimeout = 65_000;
server.maxHeadersCount = 60;

let ending = false;
/** Finishes what is being answered and then goes. */
async function stop() {
  if (ending) return;
  ending = true;
  setTimeout(() => process.exit(1), 8_000).unref();
  await new Promise((done) => {
    server.close(done);
    server.closeIdleConnections();
  });
  closeMail();
  await closeDb();
  process.exit(0);
}
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => void stop());
process.on("unhandledRejection", (e) => console.error("not handled:", e));

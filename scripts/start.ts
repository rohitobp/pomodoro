/** Opens the site on a server. With accounts, it brings the database up to date first. */
if (process.env.ACCOUNTS === "on") await import("./migrate");
if (process.exitCode) process.exit();
// made by the build, next to this file
const server = "./server.js";
await import(server);

export {};

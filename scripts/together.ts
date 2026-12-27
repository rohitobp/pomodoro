import { type ChildProcess, spawn } from "node:child_process";

export type Node = { name: string; args: string[]; env?: Record<string, string> };

/** Runs several programs as one. When any of them ends, so do the others, and whoever started this can start it again. */
export function run(list: Node[]) {
  const all: ChildProcess[] = [];
  let ending = false;
  const end = (code: number) => {
    if (ending) return;
    ending = true;
    process.exitCode = code;
    for (const c of all) if (c.exitCode === null && c.signalCode === null) c.kill("SIGTERM");
    // for one that does not listen
    setTimeout(() => {
      for (const c of all) if (c.exitCode === null && c.signalCode === null) c.kill("SIGKILL");
      process.exit(code);
    }, 10_000).unref();
  };
  for (const { name, args, env } of list) {
    const child = spawn(process.execPath, args, { stdio: "inherit", env: { ...process.env, ...env } });
    child.on("error", (e) => (console.error(`The ${name} could not start: ${e.message}`), end(1)));
    child.on("exit", (code) => {
      if (!ending) console.error(`The ${name} has stopped.`);
      end(code ?? 1);
    });
    all.push(child);
  }
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => end(0));
}

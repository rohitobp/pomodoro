import { createServer } from "node:net";

/** A mail server that keeps what it is given. */
export async function mailServer(got: (letter: string) => void = () => {}) {
  const decode = (raw: string) => raw.replace(/=\r\n/g, "").replace(/(?:=[0-9A-F]{2})+/g, (m) => Buffer.from(m.replaceAll("=", ""), "hex").toString("utf8"));
  const letters: string[] = [];
  const server = createServer((s) => {
    let data = "";
    let writing = false;
    s.write("220 test\r\n");
    s.on("data", (chunk) => {
      data += chunk;
      for (;;) {
        if (writing) {
          const end = data.indexOf("\r\n.\r\n");
          if (end < 0) return;
          letters.push(decode(data.slice(0, end)));
          got(letters.at(-1)!);
          data = data.slice(end + 5);
          writing = false;
          s.write("250 kept\r\n");
          continue;
        }
        const end = data.indexOf("\r\n");
        if (end < 0) return;
        const line = data.slice(0, end).toUpperCase();
        data = data.slice(end + 2);
        if (line === "DATA") {
          writing = true;
          s.write("354 go on\r\n");
        } else if (line === "QUIT") s.end("221 bye\r\n");
        else s.write("250 ok\r\n");
      }
    });
    s.on("error", () => {});
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as { port: number };
  return { url: `smtp://127.0.0.1:${port}`, letters, close: () => server.close() };
}

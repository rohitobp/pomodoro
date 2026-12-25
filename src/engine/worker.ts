import type { Order, Reply } from "./screen";
import { Show } from "./show";

/** Draws the scenes of the page away from it. One worker is enough for all of them. */
const page = self as unknown as { onmessage: ((e: MessageEvent<Order>) => void) | null; postMessage(reply: Reply): void };
const shows = new Map<number, Show>();

page.onmessage = ({ data }) => {
  const n = data[0];
  if (data[1] === "open") {
    shows.set(n, new Show(data[2], data[3], (news) => page.postMessage([n, news])));
    return;
  }
  const [, call, ...rest] = data;
  (shows.get(n)?.[call] as ((...args: unknown[]) => void) | undefined)?.call(shows.get(n), ...rest);
  if (call === "end") shows.delete(n);
};

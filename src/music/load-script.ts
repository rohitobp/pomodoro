const pending = new Map<string, Promise<void>>();

/** Loads a script once. If it fails (no connection, or something blocks it), the next call tries again. */
export function loadScript(src: string): Promise<void> {
  let p = pending.get(src);
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = () => resolve();
      el.onerror = () => {
        el.remove();
        pending.delete(src);
        reject(new Error(`Could not load ${src}`));
      };
      document.head.append(el);
    });
    pending.set(src, p);
  }
  return p;
}

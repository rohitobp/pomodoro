import { expect, it } from "vitest";
import { TRACKS } from "@/content/tracks";
import { checkLicences } from "../../scripts/licences";

it("has a valid licence on record for every sound and font", () => {
  expect(checkLicences().errors).toEqual([]);
});

it("plays only recordings that are on record", () => {
  const { ledger } = checkLicences();
  const music = ledger.works.filter((w) => w.kind === "music");
  expect(TRACKS.map((t) => `public${t.file}`).sort()).toEqual(music.map((w) => w.files[0].path).sort());
  for (const t of TRACKS) {
    const w = music.find((m) => m.id === t.id);
    expect([w?.title, w?.author, w?.world]).toEqual([t.title, t.artist, t.world]);
  }
});

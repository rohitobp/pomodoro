import type { World } from "./worlds";

/**
 * A recording that ships with the site. Every one has its proof of licence in licenses/ledger.json.
 * `gain` is in decibels and brings them all to the same loudness.
 */
export type Track = { id: string; title: string; artist: string; world: World; file: string; seconds: number; gain: number };

const track = (world: World, id: string, title: string, artist: string, seconds: number, gain: number): Track => ({ id, title, artist, world, file: `/audio/${world}/${id}.mp3`, seconds, gain });

export const TRACKS: readonly Track[] = [
  track("tokyo", "soft-as-a-dry-pillow", "Soft as a dry pillow", "Loyalty Freak Music", 182, -4),
  track("tokyo", "crying-those-tears", "Crying those tears I've kept so long", "Loyalty Freak Music", 117, -5.7),
  track("tokyo", "sugar-and-coffee", "Sugar and coffee", "Loyalty Freak Music", 107, -4.8),
  track("dark-fantasy", "the-old-tower-inn", "The Old Tower Inn", "RandomMind", 105, -3.4),
  track("dark-fantasy", "the-bards-tale", "The Bard's Tale", "RandomMind", 159, -3.2),
  track("dark-fantasy", "exploration", "Exploration", "RandomMind", 236, 1.2),
  track("anime", "sunset-on-the-beach", "Sunset on the beach", "Komiku", 80, 2.2),
  track("anime", "quiet-saturday", "Quiet Saturday", "Komiku", 113, 2),
  track("anime", "play-the-guitar-while-i-pick-up-some-flowers", "Play the guitar while I pick up some flowers, please !", "Komiku", 125, -0.8),
  track("anime", "duet-guitar-to-chill", "Duet guitar to chill !", "Komiku", 112, 0),
  track("anime", "sleepy-time-good-night", "Sleepy time, good night !", "Komiku", 144, -6.3),
];

export const trackById = (id: string) => TRACKS.find((t) => t.id === id);
export const tracksOf = (w: World) => TRACKS.filter((t) => t.world === w);

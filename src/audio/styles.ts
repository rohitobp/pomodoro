/** Recipes for the endless generated music. Notes are MIDI numbers. */
export type Chord = { b: number; c: number[] };
export type Voice = "ep" | "piano" | "pad" | "pluck" | "bell" | "lute" | "koto" | "harp" | "flute" | "organ" | "choir" | "strings" | "box";
export type Style = {
  bpm: number;
  /** Loudness correction, so that changing style does not change the volume. Measured with art/audio.ts. */
  level: number;
  swing: number;
  cutoff: number;
  /** Reverb: level, length in seconds, darkness 0..1 */
  room: readonly [number, number, number];
  progs: Chord[][];
  voice: Voice;
  chords: "block" | "comp" | "pad" | "arp" | "arp16" | "roll" | "sparse";
  bass: "lofi" | "walk" | "long" | "drone" | null;
  drums: "boombap" | "jazz" | "sparse" | "chill" | "pulse" | "frame" | "drops" | null;
  /** Sung line above the chords: instrument, how busy (0..1), and the notes it may use. */
  lead: { voice: Voice; busy: number; scale: number[]; low: number; high: number } | null;
  /** A second layer of long notes under everything. */
  bed?: Voice;
  crackle?: number;
};

const c = (b: number, ...notes: number[]): Chord => ({ b, c: notes });
const MAJOR = [0, 2, 4, 7, 9];
const MINOR_D = [2, 5, 7, 9, 0];
const HIRA = [2, 3, 7, 9, 10];
const A_MINOR = [9, 0, 2, 4, 7];

const P = {
  tokyo: [
    [c(41, 53, 57, 60, 64), c(40, 52, 55, 59, 62), c(38, 50, 53, 57, 60), c(36, 48, 52, 55, 59)],
    [c(38, 53, 57, 60, 64), c(43, 53, 57, 59, 64), c(36, 52, 55, 59, 62), c(45, 55, 61, 65, 67)],
    [c(45, 55, 60, 64, 67), c(38, 53, 57, 60, 64), c(43, 53, 57, 59, 62), c(36, 52, 55, 59, 64)],
  ],
  jazz: [
    [c(38, 53, 57, 60, 64), c(43, 53, 57, 59, 64), c(36, 52, 55, 59, 62), c(45, 55, 61, 65, 67)],
    [c(40, 52, 55, 59, 62), c(45, 55, 61, 64, 67), c(38, 50, 53, 57, 60), c(43, 53, 59, 62, 65)],
    [c(41, 53, 57, 60, 64), c(46, 50, 53, 56, 60), c(40, 52, 55, 59, 62), c(45, 55, 61, 64, 67)],
  ],
  blue: [
    [c(45, 55, 59, 60, 64), c(41, 53, 57, 60, 64), c(36, 48, 52, 55, 59), c(43, 50, 55, 59, 64)],
    [c(38, 53, 57, 60, 64), c(45, 55, 60, 64, 67), c(46, 53, 57, 58, 62), c(45, 55, 61, 64, 67)],
  ],
  bright: [
    [c(36, 52, 55, 59, 62), c(45, 55, 59, 60, 64), c(41, 55, 57, 60, 64), c(43, 50, 55, 59, 64)],
    [c(41, 53, 57, 60, 64), c(43, 50, 55, 59, 64), c(40, 52, 55, 59, 62), c(45, 55, 60, 64, 67)],
  ],
  dream: [
    [c(36, 52, 55, 59, 64), c(40, 52, 55, 59, 62), c(41, 53, 57, 60, 64), c(41, 53, 56, 60, 62)],
    [c(45, 55, 59, 60, 64), c(41, 53, 57, 60, 64), c(36, 52, 55, 59, 62), c(43, 50, 55, 59, 64)],
  ],
  // D minor, the colour of old ballads
  ballad: [
    [c(38, 50, 57, 62, 65), c(46, 50, 58, 62, 65), c(41, 53, 57, 60, 65), c(36, 52, 55, 60, 64)],
    [c(38, 50, 57, 62, 65), c(36, 48, 55, 60, 64), c(43, 50, 55, 58, 62), c(45, 52, 57, 60, 64)],
    [c(43, 50, 55, 58, 62), c(38, 50, 57, 62, 65), c(46, 53, 58, 62, 65), c(45, 52, 57, 61, 64)],
  ],
  chant: [
    [c(38, 50, 57, 62, 65), c(34, 46, 53, 58, 65), c(36, 48, 55, 60, 67), c(38, 50, 57, 62, 69)],
    [c(38, 50, 57, 62, 65), c(41, 53, 60, 65, 69), c(43, 50, 55, 62, 70), c(33, 45, 52, 57, 64)],
  ],
  garden: [
    [c(38, 50, 57, 62, 63), c(38, 50, 55, 62, 69), c(43, 55, 62, 67, 70), c(45, 57, 63, 67, 69)],
    [c(38, 50, 57, 62, 69), c(46, 58, 62, 67, 70), c(43, 55, 58, 62, 67), c(38, 50, 57, 62, 63)],
  ],
  city: [
    [c(41, 57, 60, 64, 67), c(43, 55, 59, 62, 65), c(40, 55, 59, 62, 64), c(45, 55, 60, 64, 67)],
    [c(38, 53, 57, 60, 64), c(40, 55, 59, 62, 64), c(41, 57, 60, 64, 67), c(43, 57, 59, 62, 65)],
  ],
} satisfies Record<string, Chord[][]>;

export const STYLES = {
  "tokyo-night": { bpm: 72, level: 2.05, swing: 0.28, cutoff: 2400, room: [0.3, 2.4, 0.5], progs: P.tokyo, voice: "ep", chords: "block", bass: "lofi", drums: "boombap", lead: { voice: "ep", busy: 0.34, scale: MAJOR, low: 67, high: 84 }, crackle: 0.5 },
  kissaten: { bpm: 86, level: 2.2, swing: 0.33, cutoff: 3000, room: [0.22, 1.6, 0.45], progs: P.jazz, voice: "ep", chords: "comp", bass: "walk", drums: "jazz", lead: { voice: "piano", busy: 0.36, scale: MAJOR, low: 67, high: 86 }, crackle: 0.35 },
  "before-dawn": { bpm: 62, level: 1.8, swing: 0.18, cutoff: 1900, room: [0.5, 3.4, 0.55], progs: P.blue, voice: "piano", chords: "block", bass: "lofi", drums: "sparse", lead: { voice: "piano", busy: 0.42, scale: A_MINOR, low: 69, high: 86 }, crackle: 0.6 },
  "last-loop": { bpm: 98, level: 1.7, swing: 0.08, cutoff: 3600, room: [0.28, 2, 0.4], progs: P.city, voice: "pluck", chords: "arp16", bass: "lofi", drums: "pulse", lead: null, bed: "pad" },

  hearth: { bpm: 64, level: 2.6, swing: 0, cutoff: 4200, room: [0.42, 3.2, 0.5], progs: P.ballad, voice: "lute", chords: "roll", bass: "drone", drums: null, lead: { voice: "flute", busy: 0.26, scale: MINOR_D, low: 69, high: 86 } },
  cathedral: { bpm: 50, level: 0.8, swing: 0, cutoff: 2600, room: [0.85, 6, 0.6], progs: P.chant, voice: "organ", chords: "pad", bass: "drone", drums: null, lead: { voice: "choir", busy: 0.16, scale: MINOR_D, low: 62, high: 77 } },
  wanderer: { bpm: 76, level: 2, swing: 0, cutoff: 3800, room: [0.5, 3.8, 0.5], progs: P.ballad, voice: "harp", chords: "arp", bass: "long", drums: "frame", lead: { voice: "flute", busy: 0.22, scale: MINOR_D, low: 69, high: 84 }, bed: "strings" },

  sunset: { bpm: 88, level: 1.6, swing: 0.22, cutoff: 3500, room: [0.25, 1.9, 0.4], progs: P.bright, voice: "pluck", chords: "arp16", bass: "lofi", drums: "chill", lead: { voice: "ep", busy: 0.24, scale: MAJOR, low: 72, high: 88 }, crackle: 0.3 },
  dream: { bpm: 58, level: 1.2, swing: 0, cutoff: 1700, room: [0.7, 5, 0.55], progs: P.dream, voice: "pad", chords: "pad", bass: "long", drums: null, lead: { voice: "bell", busy: 0.2, scale: MAJOR, low: 76, high: 91 } },
  piano: { bpm: 66, level: 2, swing: 0.12, cutoff: 3200, room: [0.45, 3, 0.5], progs: [...P.blue, ...P.tokyo], voice: "piano", chords: "arp", bass: null, drums: null, lead: { voice: "piano", busy: 0.3, scale: MAJOR, low: 72, high: 88 } },
  garden: { bpm: 60, level: 3.3, swing: 0, cutoff: 5200, room: [0.45, 3.6, 0.42], progs: P.garden, voice: "koto", chords: "sparse", bass: null, drums: "drops", lead: { voice: "koto", busy: 0.4, scale: HIRA, low: 62, high: 81 }, bed: "strings" },
  "music-box": { bpm: 70, level: 3.2, swing: 0, cutoff: 5000, room: [0.5, 3.4, 0.4], progs: P.dream, voice: "box", chords: "arp", bass: null, drums: null, lead: { voice: "box", busy: 0.26, scale: MAJOR, low: 79, high: 95 }, bed: "pad" },
} satisfies Record<string, Style>;

export type StyleId = keyof typeof STYLES;
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];
/** Shown grouped by the world they were written for; every style is available everywhere. */
export const STYLE_GROUPS: Record<"tokyo" | "dark-fantasy" | "anime", StyleId[]> = {
  tokyo: ["tokyo-night", "kissaten", "before-dawn", "last-loop"],
  "dark-fantasy": ["hearth", "cathedral", "wanderer"],
  anime: ["sunset", "dream", "piano", "garden", "music-box"],
};

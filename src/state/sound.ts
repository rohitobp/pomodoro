import { AMBIENCE_IDS, type AmbienceId } from "@/audio/ambience";
import { STYLES } from "@/audio/styles";
import { type Mix, type Mixes, type MusicId, sceneById } from "@/content/scenes";
import { trackById } from "@/content/tracks";
import type { SceneId } from "@/scenes/registry";
import { persisted } from "./persisted";

export type SoundPrefs = {
  master: number;
  muted: boolean;
  /** Ring at the end of each phase. */
  bell: boolean;
  /** Go on playing while the timer is stopped. */
  always: boolean;
  /** Use one mix in every scene instead of one per scene. */
  shared: boolean;
  /** Changed mixes, by scene id. "all" is the shared one. */
  mixes: Record<string, Mixes>;
};

export const SOUND: SoundPrefs = { master: 0.8, muted: false, bell: true, always: false, shared: false, mixes: {} };

const unit = (v: unknown, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : or);
export const isMusic = (id: unknown): id is MusicId => id === "none" || (typeof id === "string" && ((id.startsWith("gen:") && Object.hasOwn(STYLES, id.slice(4))) || (id.startsWith("rec:") && !!trackById(id.slice(4)))));

function cleanMix(raw: unknown): Mix | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Partial<Mix>;
  const ambience: Mix["ambience"] = {};
  for (const id of AMBIENCE_IDS) {
    const v = unit(m.ambience?.[id], 0);
    if (v > 0) ambience[id] = v;
  }
  return { music: isMusic(m.music) ? m.music : "none", volume: unit(m.volume, 0.6), ambience };
}

export function cleanSound(raw: unknown): SoundPrefs {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<SoundPrefs>;
  const mixes: SoundPrefs["mixes"] = {};
  for (const [k, v] of Object.entries(p.mixes ?? {})) {
    const focus = cleanMix(v?.focus);
    const rest = cleanMix(v?.rest);
    if (focus && rest && (k === "all" || sceneById(k))) mixes[k] = { focus, rest };
  }
  return {
    master: unit(p.master, SOUND.master),
    muted: p.muted === true,
    bell: p.bell !== false,
    always: p.always === true,
    shared: p.shared === true,
    mixes,
  };
}

export const sound = persisted<SoundPrefs>("sound", SOUND, cleanSound);
export const setSound = (patch: Partial<SoundPrefs>) => sound.set((s) => ({ ...s, ...patch }));

export const mixKey = (s: SoundPrefs, scene: SceneId) => (s.shared ? "all" : scene);
export const mixesOf = (s: SoundPrefs, scene: SceneId): Mixes => s.mixes[mixKey(s, scene)] ?? sceneById(scene)!.mix;

export function changeMix(scene: SceneId, part: keyof Mixes, patch: Partial<Mix>) {
  sound.set((s) => {
    const now = mixesOf(s, scene);
    return { ...s, mixes: { ...s.mixes, [mixKey(s, scene)]: { ...now, [part]: { ...now[part], ...patch } } } };
  });
}
export const setAmbience = (scene: SceneId, part: keyof Mixes, id: AmbienceId, v: number) => {
  const { [id]: _, ...rest } = mixesOf(sound.get(), scene)[part].ambience;
  changeMix(scene, part, { ambience: v > 0.01 ? { ...rest, [id]: v } : rest });
};
/** Back to the mix the scene came with. */
export const restoreMix = (scene: SceneId) => sound.set((s) => ({ ...s, mixes: Object.fromEntries(Object.entries(s.mixes).filter(([k]) => k !== mixKey(s, scene))) }));
/** When one mix for all scenes is switched on, it starts as the one playing now. */
export const setShared = (scene: SceneId, shared: boolean) => sound.set((s) => ({ ...s, shared, mixes: shared ? { ...s.mixes, all: mixesOf(s, scene) } : s.mixes }));

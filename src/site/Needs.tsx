"use client";
import { canUse } from "@/content/access";
import { sceneById } from "@/content/scenes";
import type { SceneId } from "@/scenes/registry";
import { useAccess } from "@/state/me";
import s from "./about.module.css";

/** Says that a scene needs an account, only to someone who has not signed in. */
export function Needs({ id, text }: { id: SceneId; text: string }) {
  const access = useAccess();
  return canUse(sceneById(id)!, access) ? null : <p className={s.needs}>{text}</p>;
}

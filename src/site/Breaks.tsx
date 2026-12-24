"use client";
import { useState } from "react";
import { scenesOf } from "@/content/scenes";
import { WORLDS } from "@/content/worlds";
import { Segments } from "@/ui/kit";
import { Still } from "./Still";
import s from "./breaks.module.css";

/** The same three places during a session and during a break. */
export function Breaks({ title, text, focus, rest, label }: { title: string; text: string; focus: string; rest: string; label: string }) {
  const [part, setPart] = useState<"focus" | "rest">("focus");
  return (
    <section className={s.breaks} data-world="tokyo" data-phase={part === "focus" ? "focus" : "short"}>
      <div className={s.words}>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className={s.toggle}>
        <Segments label={label} value={part} onChange={setPart} options={[{ id: "focus", text: focus }, { id: "rest", text: rest }]} />
      </div>
      <div className={s.row} data-part={part}>
        {WORLDS.map((w) => {
          const { id } = scenesOf(w)[0];
          return (
            <div key={w} className={s.pair}>
              <Still id={id} file="focus.webp" />
              <div className={s.after}>
                <Still id={id} file="break.webp" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

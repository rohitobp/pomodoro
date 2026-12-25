"use client";
import { type ComponentProps, type ReactNode, useId, useState } from "react";
import type { AmbienceId } from "@/audio/ambience";
import { Icon, type IconName } from "./icons";
import s from "./kit.module.css";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

export function Button({ icon, primary, className, children, ...rest }: ComponentProps<"button"> & { icon?: IconName; primary?: boolean }) {
  return (
    <button type="button" {...rest} className={cx(s.button, primary && s.primary, className)}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** A button with only an icon. The label is read aloud and shown as a tooltip. */
export function IconButton({ icon, label, className, ...rest }: Omit<ComponentProps<"button">, "children"> & { icon: IconName; label: string }) {
  return (
    <button type="button" title={label} aria-label={label} {...rest} className={cx(s.button, s.icon, className)}>
      <Icon name={icon} />
    </button>
  );
}

export function Field(props: ComponentProps<"input">) {
  return <input {...props} className={cx(s.field, props.className)} />;
}

export function Switch({ checked, onChange, children, hint }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; hint?: ReactNode }) {
  const id = useId();
  return (
    <label className={s.switch}>
      <span>
        {children}
        {hint && (
          <span id={id} className={s.hint}>
            {hint}
          </span>
        )}
      </span>
      <input type="checkbox" role="switch" checked={checked} aria-describedby={hint ? id : undefined} onChange={(e) => onChange(e.target.checked)} />
      <span className={s.track} aria-hidden="true" />
    </label>
  );
}

export function Slider({ value, onChange, label, icon, text }: { value: number; onChange: (v: number) => void; label: string; icon?: IconName | AmbienceId; text?: string }) {
  const pct = Math.round(value * 100);
  return (
    <div className={s.slider} style={{ "--v": value } as React.CSSProperties} data-on={value > 0}>
      <span className={s.fill} />
      {icon ? <Icon name={icon} size={icon.length && icon in BIG ? 32 : 24} /> : <i />}
      <span>{label}</span>
      <output aria-hidden="true">{text ?? pct}</output>
      <input type="range" min={0} max={100} step={1} value={pct} aria-label={label} aria-valuetext={`${pct}%`} onChange={(e) => onChange(Number(e.target.value) / 100)} />
    </div>
  );
}
const BIG: Record<AmbienceId, 1> = { rain: 1, train: 1, street: 1, crowd: 1, cafe: 1, library: 1, keyboard: 1, fire: 1, wind: 1, thunder: 1, bells: 1, night: 1, cicadas: 1, waves: 1, chimes: 1, stream: 1 };

export function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { id: T; text: ReactNode }[]; onChange: (v: T) => void }) {
  const name = useId();
  return (
    <fieldset className={s.segments}>
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={o.id === value} onChange={() => onChange(o.id)} />
          {o.text}
        </label>
      ))}
    </fieldset>
  );
}

/** Whole number with buttons on both sides. Typing is only applied when it makes sense. */
export function Stepper({ value, min, max, step = 1, label, less, more, onChange }: { value: number; min: number; max: number; step?: number; label: string; less: string; more: string; onChange: (v: number) => void }) {
  // what is being typed, which may not be a valid number yet
  const [draft, setDraft] = useState<string | null>(null);
  const put = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  // steps of five land on round numbers: 25, 30, 35…
  const go = (dir: 1 | -1) => put(step === 1 ? value + dir : dir > 0 ? Math.floor(value / step) * step + step : Math.ceil(value / step) * step - step);
  return (
    <div className={s.stepper} role="group" aria-label={label}>
      <IconButton icon="minus" label={less} disabled={value <= min} onClick={() => go(-1)} />
      <input
        className={s.field}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft ?? value}
        aria-label={label}
        onChange={(e) => {
          setDraft(e.target.value);
          const v = Number(e.target.value);
          if (Number.isInteger(v) && v >= min && v <= max) onChange(v);
        }}
        onBlur={() => setDraft(null)}
      />
      <IconButton icon="plus" label={more} disabled={value >= max} onClick={() => go(1)} />
    </div>
  );
}

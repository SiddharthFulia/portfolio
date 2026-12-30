// The settings of a tool, from a list in its kit:
//
//   fields: [
//     { id: "level", label: "Quality", type: "slider", min: 10, max: 100, unit: "%", default: 80 },
//     { id: "to", label: "Format", type: "choice", options: [["png", "PNG"], ["webp", "WebP"]] },
//     { id: "bg", label: "Background", type: "color", default: "#ffffff", when: (v) => v.to === "jpg" },
//   ]
//
// type   choice   a few options side by side (up to five), or a list when there are more
//                 or when it has list: true, for words too long to stand side by side
//        slider, number, text, area, switch, color, date, time, datetime, month, file
//        password: with a button that shows it
// when   shows the field only while it matters
// wide   takes the whole row; hint is a line under it
// rows   how high an area is, and least how many lines it has on a phone while it is nearly empty
// keys   the keyboard of a phone for a text: "numeric" for card numbers and the like
// number true for a text that is one number: like a number field it says how it read 1,234
// now    true for a date that is about today, see values.js
// under  true for a setting that only changes how the answer looks: a form shows it under the answer
//
// Short numbers, dates and times that follow each other stand side by side where there is little room.
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button, Slider } from "../../components/ui";
import { readAs } from "./numbers";

const MOST_SIDE_BY_SIDE = 5;
const isList = (f) => f.list || (f.options?.length ?? 0) > MOST_SIDE_BY_SIDE;
const COLUMNS = { 5: [5, 3, 2, 1], 4: [4, 2, 1], 3: [3, 1], 2: [2, 1] };

/** As many side by side as fit without a broken word or a third line of text. */
function useColumns(box, options) {
  const [columns, setColumns] = useState(options.length);
  const words = options.map(([, label]) => label).join("|");
  useLayoutEffect(() => {
    const e = box.current;
    if (!e) return undefined;
    let width = 0;
    const fit = () => {
      if (e.clientWidth === width || !e.clientWidth) return;
      width = e.clientWidth;
      const fits = (n) => { e.style.setProperty("--n", n); return [...e.querySelectorAll("button")].every((b) => b.scrollWidth <= b.clientWidth && b.clientHeight < 56); };
      const tries = COLUMNS[options.length] ?? [options.length];
      const best = tries.find(fits) ?? 1;
      e.style.setProperty("--n", best);
      setColumns(best);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(e);
    return () => watch.disconnect();
  }, [words]); // eslint-disable-line react-hooks/exhaustive-deps
  return columns;
}

function Choice({ field, value, set, id }) {
  const box = useRef(null);
  const columns = useColumns(box, field.options);
  if (isList(field))
    return (
      <select id={id} className="tl-input tl-select" value={value} onChange={(e) => set(e.target.value)}>
        {field.options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    );
  const at = Math.max(0, field.options.findIndex(([key]) => key === value));
  const move = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (at + step + field.options.length) % field.options.length;
    set(field.options[next][0]);
    box.current.querySelectorAll("button")[next].focus();
  };
  return (
    <div ref={box} role="radiogroup" aria-labelledby={`${id}-l`} className="tl-choice" onKeyDown={move} style={{ "--n": columns, "--rows": Math.ceil(field.options.length / columns), "--at": at % columns, "--down": Math.floor(at / columns) }}>
      <i aria-hidden className="tl-choice-mark" />
      {field.options.map(([key, label], i) => (
        <Button variant="bare" key={key} role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} onClick={() => set(key)}>{label}</Button>
      ))}
    </div>
  );
}

export function Password({ id, value, set, label = "Password", placeholder }) {
  const [open, setOpen] = useState(false);
  const Icon = open ? EyeOff : Eye;
  return (
    <span className="tl-with-unit">
      <input id={id} className="tl-input !pr-14" type={open ? "text" : "password"} value={value} placeholder={placeholder} autoComplete="new-password" autoCapitalize="off" spellCheck={false} onChange={(e) => set(e.target.value)} />
      <Button variant="bare" className="tl-eye" aria-pressed={open} aria-label={`Show ${label.toLowerCase()}`} onClick={() => setOpen(!open)}><Icon size={18} aria-hidden /></Button>
    </span>
  );
}

function Control({ field, value, set, id, about }) {
  const { type, min, max, step, placeholder, unit, keys } = field;
  if (type === "password") return <Password id={id} value={value} set={set} label={field.label} placeholder={placeholder} />;
  if (type === "choice") return <Choice field={field} value={value} set={set} id={id} />;
  if (type === "slider") return <Slider min={min} max={max} step={step ?? 1} value={Number(value)} onChange={set} aria-label={field.label} />;
  if (type === "area") return <textarea id={id} aria-describedby={about} className="tl-input tl-area" data-mono={field.mono || undefined} style={{ "--least": field.least ?? Math.min(field.rows ?? 4, 3) }} rows={field.rows ?? 4} value={value} placeholder={placeholder} autoComplete="off" spellCheck={false} onChange={(e) => set(e.target.value)} />;
  if (type === "color")
    return (
      <span className="tl-color">
        <input type="color" aria-label={`${field.label}, picker`} value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => set(e.target.value)} />
        <input id={id} className="tl-input" value={value} spellCheck={false} onChange={(e) => set(e.target.value)} />
      </span>
    );
  const kind = { number: "text", datetime: "datetime-local" }[type] ?? type;
  return (
    <span className="tl-with-unit" style={typeof unit === "string" ? { "--unit": `${unit.length}ch` } : undefined}>
      <input
        id={id} aria-describedby={about} className="tl-input" type={kind} inputMode={keys ?? (type === "number" ? (min < 0 ? "text" : "decimal") : undefined)} value={value} placeholder={placeholder}
        autoComplete="off" spellCheck={false} onChange={(e) => set(e.target.value)}
      />
      {unit && <span className="tl-unit">{typeof unit === "string" ? unit : null}</span>}
    </span>
  );
}

const isShort = (f, unit) => (f.number || ["number", "date", "time"].includes(f.type)) && !f.wide && f.label.length <= 20 && (f.hint?.length ?? 0) <= 30 && (f.placeholder?.length ?? 0) <= 14 && (unit?.length ?? 0) <= 4;
const isTiny = (f, unit) => (f.number || f.type === "number") && f.label.length <= 12 && !f.hint && (unit?.length ?? 0) <= 1;
/** Neighbours that are short, by twos. Three only when they are as short as a, b and c. */
function together(fields, unitOf) {
  const out = [];
  for (let i = 0; i < fields.length; ) {
    let n = 0;
    while (i + n < fields.length && isShort(fields[i + n], unitOf(fields[i + n]))) n++;
    const take = n === 3 && fields.slice(i, i + 3).every((f) => isTiny(f, unitOf(f))) ? 3 : n >= 2 ? 2 : 1;
    out.push(fields.slice(i, i + take));
    i += take;
  }
  return out;
}

export default function Fields({ fields, values, onChange, className = "" }) {
  const base = useId();
  const shown = fields.filter((f) => !f.when || f.when(values));
  if (!shown.length) return null;
  const unitOf = (f) => (typeof f.unit === "function" ? f.unit(values) : f.unit);
  const one = (f) => {
    const id = `${base}${f.id}`, unit = unitOf(f);
    const set = (v) => onChange({ ...values, [f.id]: v });
    if (f.type === "switch")
      return (
        <label key={f.id} className="tl-switch">
          <input type="checkbox" role="switch" checked={!!values[f.id]} onChange={(e) => set(e.target.checked)} />
          <i aria-hidden />
          <span>{f.label}{f.hint && <small>{f.hint}</small>}</span>
        </label>
      );
    const hint = ((f.type === "number" || f.number) && readAs(values[f.id])) || f.hint;
    return (
      <div key={f.id} className="tl-field" data-wide={f.wide || f.type === "area" || undefined}>
        <label id={`${id}-l`} htmlFor={["choice", "slider"].includes(f.type) && !isList(f) ? undefined : id} className="tl-label">
          {f.label}
          {f.type === "slider" && <b>{f.show ? f.show(values[f.id], values) : `${values[f.id]}${unit ?? ""}`}</b>}
        </label>
        <Control field={{ ...f, unit }} value={values[f.id]} set={set} id={id} about={hint ? `${id}-h` : undefined} />
        {hint && <p id={`${id}-h`} className="tl-hint">{hint}</p>}
      </div>
    );
  };
  return (
    <div className={`tl-fields ${className}`}>
      {together(shown, unitOf).map((some) => (some.length > 1 ? <div key={some[0].id} className="tl-pair">{some.map(one)}</div> : one(some[0])))}
    </div>
  );
}

// Filling in the fields of a form: right on the page, or as a list, which is
// easier with a finger. The form stays a form, unless it is made fixed.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { List, SquarePen } from "lucide-react";
import { Button } from "../../../components/ui";
import { baseName } from "../../parts/files";
import Note, { saying } from "../../parts/Note";
import { openPdf, readPdf, savePdf } from "../../parts/pdf";
import { dropForm, sweep } from "./assemble";
import Board from "./Board";
import { small } from "./marks";
import { burnNotes, painter } from "./paint";

const keyOf = (f) => `${f.name}|${f.size}|${f.lastModified}`;
const OFF = "Off", NONE = { items: [], chosen: null, undo: null, choose() {} };
const large = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const nameOf = (a) => a.alternativeText?.trim() || large( a.fieldName.split(".").pop().replace(/\[\d+\]/g, "").replace(/[_-]+/g, " ").replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2").trim()) || a.fieldName;

/** The fields in the order of the pages: { name, label, kind, value, options, boxes: [{ page, x, y, w, h, on }] }. */
export async function fieldsOf(pdf) {
  const all = new Map();
  for (let i = 0; i < pdf.numPages; i++) {
    const page = await pdf.getPage(i + 1), view = page.getViewport({ scale: 1 }), here = [];
    for (const a of await page.getAnnotations()) {
      if (a.subtype !== "Widget" || a.hidden || a.pushButton || !a.fieldName || !["Tx", "Btn", "Ch"].includes(a.fieldType)) continue;
      const [x1, y1] = view.convertToViewportPoint(a.rect[0], a.rect[1]), [x2, y2] = view.convertToViewportPoint(a.rect[2], a.rect[3]);
      here.push({ a, box: { page: i, x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x1 - x2), h: Math.abs(y1 - y2), on: a.radioButton ? a.buttonValue : a.checkBox ? a.exportValue : undefined } });
    }
    here.sort((p, q) => (Math.abs(p.box.y - q.box.y) > Math.min(p.box.h, q.box.h) * 0.6 ? p.box.y - q.box.y : p.box.x - q.box.x));
    for (const { a, box } of here) {
      const kind = a.fieldType === "Tx" ? "text" : a.fieldType === "Ch" ? (a.combo ? "combo" : "list") : "mark", old = all.get(a.fieldName);
      if (old) { old.boxes.push(box); continue; }
      const v = a.fieldValue, options = a.options?.map((o) => [o.exportValue, o.displayValue]);
      all.set(a.fieldName, { name: a.fieldName, label: nameOf(a), kind, value: kind === "mark" ? v || OFF : kind === "list" ? [v ?? []].flat() : [v ?? ""].flat()[0] ?? "", options, many: !!a.multiSelect, area: !!a.multiLine, one: !!a.radioButton, max: a.maxLen > 0 ? a.maxLen : undefined, comb: !!a.comb, size: a.defaultAppearanceData?.fontSize || 0, secret: !!a.password, fixed: !!a.readOnly, must: !!a.required, boxes: [box] });
    }
  }
  return [...all.values()];
}

/** The size the file asks for. Some programs write down how large one line would fit in an empty box for many lines; that is no wish. */
const asked = (f, box) => (f.area && f.size * 3.5 > box.h ? 0 : f.size);
/** The size of the letters in a field; the page and the file use the same. */
const sizeFor = (f, box) => asked(f, box) || (f.area ? 11 : Math.min(12, box.h * 0.7));

/** One field as an input. `box`: which of its places on the page this is. */
function Input({ f, box, value, set, id, on, ...more }) {
  const common = { id, disabled: f.fixed, "aria-label": on ? `${f.label}${box?.on && f.boxes.length > 1 ? `, ${box.on}` : ""}` : undefined, ...more };
  if (f.kind === "mark") {
    const yes = box ? box.on : f.boxes[0].on;
    // one of several: a second tap on the chosen one takes the choice back
    if (f.one) return <input type="radio" name={f.name} {...common} checked={value === yes} onChange={() => set(yes)} onClick={() => value === yes && set(OFF)} />;
    return <input type="checkbox" {...common} checked={value === yes} onChange={(e) => set(e.target.checked ? yes : OFF)} />;
  }
  if (f.kind === "combo") return <select {...common} value={value} onChange={(e) => set(e.target.value)}>{!f.options.some(([k]) => k === value) && <option value={value}>{value}</option>}{value !== "" && !f.options.some(([k]) => k === "") && <option value=""> </option>}{f.options.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>;
  if (f.kind === "list") return <select {...common} multiple={f.many} size={f.many ? Math.min(5, f.options.length) : undefined} value={f.many ? value : value[0] ?? ""} onChange={(e) => set([...e.target.selectedOptions].map((o) => o.value).filter(Boolean))}>{!f.many && <option value=""> </option>}{f.options.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>;
  if (f.area) return <textarea {...common} value={value} maxLength={f.max} spellCheck={false} onChange={(e) => set(e.target.value)} />;
  return <input type={f.secret ? "password" : "text"} {...common} value={value} maxLength={f.max} autoComplete="off" spellCheck={false} onChange={(e) => set(e.target.value)} />;
}

function Stage({ files: [file], values, set }) {
  const [fields, setFields] = useState(null), [error, setError] = useState(null), [near, setNear] = useState(null), [go, setGo] = useState(null), base = useId(), box = useRef(null);
  const [list, setList] = useState(() => !matchMedia("(min-width: 1024px) and (pointer: fine)").matches);
  const key = keyOf(file), filled = useMemo(() => (values.formOf === key ? values.filled ?? {} : {}), [key, values.formOf, values.filled]);
  useEffect(() => {
    let here = true, pdf;
    setFields(null); setError(null);
    readPdf(file).then(async (p) => { pdf = p; const all = await fieldsOf(p); if (here) setFields(all); }).catch((e) => here && setError(e)).finally(() => pdf?.destroy());
    return () => { here = false; };
  }, [file]);
  if (error) return <Note kind="error">{saying(error)}</Note>;
  const valueOf = (f) => filled[f.name] ?? f.value, put = (f, v) => set({ formOf: key, filled: { ...filled, [f.name]: v } });
  const jump = (f, i) => { setNear(f.name); box.current?.querySelector(`#${CSS.escape(`${base}${f.name}-${f.kind === "mark" ? i : 0}`)}`)?.focus(); };
  const words = (f, b) => { const v = valueOf(f); return f.kind === "mark" ? (v === b.on ? "\u2713" : "") : f.kind === "text" ? (f.secret ? "\u2022".repeat(v.length) : v) : [v].flat().map((x) => f.options.find(([k]) => k === x)?.[1] ?? x).join(", "); };
  if (fields && !fields.length)
    return (
      <>
        <Board file={file} it={NONE} />
        <Note className="mt-4">This PDF has no fields to fill in. <Link className="font-semibold underline" to="/tools/write-on-pdf">Write on a PDF</Link> puts text and ticks anywhere on it.</Note>
      </>
    );
  return (
    <div ref={box} className="flex min-w-0 flex-col gap-4">
      <Board file={file} it={NONE} forms={!!fields} go={go} hint={fields ? `${fields.length} ${fields.length === 1 ? "field" : "fields"}. ${list ? "Tap one on the page, or go through the list below." : "Click into a field and write."}` : "Looking for the fields..."}
        tools={[[false, "On the page", SquarePen], [true, "As a list", List]].map(([v, label, Icon]) => <Button key={label} variant="secondary" aria-pressed={list === v} data-on={list === v || undefined} onClick={() => setList(v)} icon={<Icon size={17} aria-hidden />}>{label}</Button>)}
        over={({ page, k }) => fields?.flatMap((f) => f.boxes.map((b, i) => {
          if (b.page !== page) return null;
          const style = { left: b.x * k, top: b.y * k, width: b.w * k, height: b.h * k, fontSize: sizeFor(f, b) * k }, key = `${f.name}${i}`, common = { className: "pf-field", style, "data-near": near === f.name || undefined, "data-kind": f.kind };
          return list
            ? <Button variant="bare" key={key} {...common} tabIndex={-1} aria-hidden disabled={f.fixed} onClick={() => jump(f, i)}>{words(f, b)}</Button>
            : <Input key={key} {...common} f={f} box={b} on value={valueOf(f)} set={(v) => put(f, v)} onFocus={() => setNear(f.name)} onPointerDown={(e) => e.stopPropagation()} />;
        }))} />
      {list && fields && (
        <div className="pf-fields">
          {fields.map((f) => {
            const id = `${base}${f.name}-0`, seen = () => { setNear(f.name); setGo({ page: f.boxes[0].page }); }, many = f.kind === "mark" && f.boxes.length > 1;
            if (f.kind === "mark" && !many) return <label key={f.name} className="pf-tick"><Input f={f} id={id} value={valueOf(f)} set={(v) => put(f, v)} onFocus={seen} /><span>{f.label}{f.must && " (needed)"}</span></label>;
            if (many) return <fieldset key={f.name}><legend className="tl-label">{f.label}{f.must && " (needed)"}</legend>{f.boxes.map((b, i) => <label key={i} className="pf-tick"><Input f={f} box={b} id={`${base}${f.name}-${i}`} value={valueOf(f)} set={(v) => put(f, v)} onFocus={seen} /><span>{b.on}</span></label>)}</fieldset>;
            return <div key={f.name} className="tl-field"><label className="tl-label" htmlFor={id}>{f.label}{f.must && " (needed)"}{f.max && <b>{f.max} letters at most</b>}</label><Input f={f} id={id} className={`tl-input ${f.area ? "tl-area" : f.many ? "" : f.kind !== "text" ? "tl-select" : ""}`} value={valueOf(f)} set={(v) => put(f, v)} onFocus={seen} /></div>;
          })}
        </div>
      )}
    </div>
  );
}

export const fillPdfForm = {
  kind: "files", saving: false, large: true, auto: small, accept: ".pdf,application/pdf", title: "Drop a PDF with a form here", verb: "Save the form", Stage,
  nothing: "Fill in a field, the new file appears here.",
  note: "Sums and checks that a form does by itself in other programs are not done here.",
  fields: [{ id: "flat", label: "Make it fixed", type: "switch", hint: "What you wrote becomes a part of the page, and nobody can change the fields any more." }],
  async run([file], { filled, formOf, flat }) {
    if (formOf !== keyOf(file)) filled = {};
    const doc = await openPdf(file), { PDFName, PDFHexString } = await import("@cantoo/pdf-lib"), N = (s) => PDFName.of(s), pdf = await readPdf(file);
    let fields;
    try { fields = await fieldsOf(pdf); } finally { pdf.destroy(); }
    const changed = fields.filter((f) => f.name in filled && JSON.stringify(filled[f.name]) !== JSON.stringify(f.value));
    if (!changed.length && !(flat && fields.length)) return null;
    const form = doc.getForm(), ink = await painter(doc), texts = [], raw = [];
    for (const f of changed) {
      const field = form.getField(f.name), v = filled[f.name], shown = (x) => f.options.find(([k]) => k === x)?.[1] ?? x;
      if (f.kind === "text") { field.setText(v === "" ? undefined : v.replace(/\r\n?/g, "\n")); texts.push(v); }
      else if (f.kind === "mark") {
        const box = field.acroField, names = box.getWidgets().map((w) => w.getOnValue()), long = box.getExportValues?.() ?? [];
        // some files only number the choices and keep their names in a list beside them
        const on = names.find((n) => n && long[Number(n.decodeText())]?.decodeText() === v) ?? names.find((n) => n?.decodeText() === v);
        box.dict.set(N("V"), on ?? N(OFF));
        box.getWidgets().forEach((w, i) => w.setAppearanceState(on && names[i] === on ? on : N(OFF)));
      } else {
        const picked = [v].flat().filter((x) => x !== "");
        if (picked.length) field.select(picked.map(shown)); else field.clear();
        texts.push(...picked.map(shown));
        // the file keeps the short name of a choice, the page shows the long one
        if (picked.some((x) => shown(x) !== x)) raw.push([field.acroField.dict, picked]);
      }
    }
    const font = await ink.fontFor(texts.join(""));
    for (const f of changed) {
      if (f.kind === "mark" || f.kind === "list" || asked(f, f.boxes[0]) || f.comb) continue;
      // letters as large as on the screen, smaller when they would not fit
      const field = form.getField(f.name), [box] = f.boxes, text = f.kind === "text" ? filled[f.name] : [filled[f.name]].flat()[0] ?? "", wide = box.w - (f.kind === "combo" ? 16 : 6);
      let size = sizeFor(f, box);
      while (size > 4 && (f.area ? ink.wrap(text, size, wide).length * size * 1.25 > box.h - 4 : ink.width(text, size) > wide)) size -= 0.5;
      if (!/\bTf\b/.test(field.acroField.getDefaultAppearance() ?? "")) field.acroField.setDefaultAppearance("/Helv 0 Tf 0 g");
      field.setFontSize(size);
      for (const w of field.acroField.getWidgets()) { const look = w.getDefaultAppearance(); if (look) w.setDefaultAppearance(look.replace(/[\d.]+(\s+Tf\b)/, `${size}$1`)); }
    }
    form.updateFieldAppearances(font);
    for (const [dict, picked] of raw) { const v = picked.map((x) => PDFHexString.fromText(x)); dict.set(N("V"), v.length === 1 ? v[0] : doc.context.obj(v)); }
    if (flat) { for (const p of doc.getPages()) await burnNotes(p, (kind) => kind === "Widget"); await doc.flush(); await dropForm(doc); await sweep(doc); }
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-filled.pdf`, note: `${changed.length} ${changed.length === 1 ? "field" : "fields"} filled in${flat ? ", all fields are a fixed part of the page now" : ""}` };
  },
};

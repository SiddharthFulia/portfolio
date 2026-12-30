// Cards in columns: a task board, and the four fields of what matters and what hurries.
// Cards move with the mouse, a finger on the grip, or the arrow keys on the grip.
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, FileText, GripVertical, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { problem } from "../../problem.js";
import { saveBlob } from "../../parts/actions";
import { PAPER, Page, mix, wordsIn, wrap } from "./paper.js";
import { SavePages } from "./parts";
import "./bz.css";

const TONES = ["#6b7280", "#1d4ed8", "#15803d", "#b45309", "#be123c", "#7e22ce"], TONE_NAMES = ["Grey", "Blue", "Green", "Amber", "Red", "Violet"];
let last = 0;
const newId = () => { last = Math.max(last + 1, Date.now()); return last.toString(36); };

/** Moves a card before the card `before`, or to the end of a column. */
export function moved(cards, id, col, before) {
  const card = cards.find((c) => c.id === id), rest = cards.filter((c) => c.id !== id);
  const at = before ? rest.findIndex((c) => c.id === before) : -1;
  if (at < 0) return [...rest, { ...card, col }];
  return [...rest.slice(0, at), { ...card, col }, ...rest.slice(at)];
}

function Card({ card, start, onMove, onChange, onRemove, checks }) {
  const box = useRef(null);
  return (
    <li ref={box} className="bz-card" data-card={card.id} data-done={card.done || undefined} style={{ "--c": TONES[card.tone] }}
      onPointerDown={(e) => { if (e.pointerType === "mouse" && e.button === 0 && !e.target.closest("textarea, button, input, label")) start(e, box.current, card); }}>
      <Button variant="bare" className="bz-grip" aria-label={`Move: ${card.text || "empty card"}. Use the arrow keys.`} onPointerDown={(e) => start(e, box.current, card)}
        onKeyDown={(e) => { const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (step) { e.preventDefault(); onMove(card, ...step); } }}><GripVertical size={17} aria-hidden /></Button>
      {checks && <label className="bz-check"><input type="checkbox" checked={!!card.done} onChange={(e) => onChange({ done: e.target.checked })} aria-label={`Done: ${card.text}`} /><i aria-hidden><Check size={14} strokeWidth={3} /></i></label>}
      <textarea className="bz-card-text" rows={1} value={card.text} aria-label="Card" placeholder="What is it?" onChange={(e) => onChange({ text: e.target.value })} />
      {!checks && <Button variant="bare" className="bz-dot" aria-label={`Colour of ${card.text || "the card"}: ${TONE_NAMES[card.tone]}. Press for the next one.`} onClick={() => onChange({ tone: (card.tone + 1) % TONES.length })}><i /></Button>}
      <Button variant="bare" className="bz-bin" aria-label={`Remove ${card.text || "the card"}`} onClick={onRemove}><X size={16} aria-hidden /></Button>
    </li>
  );
}

function Column({ col, cards, fixed, checks, start, act, target }) {
  const [text, setText] = useState("");
  const add = () => { if (text.trim()) { act.add(col.id, text.trim()); setText(""); } };
  return (
    <section className="bz-col" data-col={col.id} style={col.tone ? { "--c": col.tone } : undefined} data-tone={col.tone ? "" : undefined} data-over={target?.col === col.id || undefined} aria-label={col.name}>
      <header>
        {fixed ? <div><h2>{col.name}</h2><p className="tl-hint">{col.hint}</p></div> : <input className="bz-col-name" value={col.name} aria-label="Name of the column" onChange={(e) => act.rename(col.id, e.target.value)} />}
        <span className="bz-count" aria-label={`${cards.length} cards`}>{cards.length}</span>
        {!fixed && !cards.length && <Button variant="bare" className="bz-bin" aria-label={`Remove the column ${col.name}`} onClick={() => act.drop(col.id)}><Trash2 size={16} aria-hidden /></Button>}
      </header>
      <ul>
        {cards.map((c) => (
          <Card key={c.id} card={c} checks={checks} start={start} onMove={act.step} onChange={(p) => act.change(c.id, p)} onRemove={() => act.remove(c.id)} />
        ))}
      </ul>
      <form className="bz-add" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input className="tl-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="New card" aria-label={`New card in ${col.name}`} />
        <Button variant="ghost" onClick={add} aria-label={`Add to ${col.name}`} icon={<Plus size={18} aria-hidden />} />
      </form>
    </section>
  );
}

const asText = (cols, cards) => cols.map((c) => `## ${c.name}\n${cards.filter((x) => x.col === c.id).map((x) => `- [${x.done ? "x" : " "}] ${x.text}`).join("\n")}`).join("\n\n");

function board({ cols: startCols, cards: startCards, fixed, checks, draw, name, hint }) {
  return {
    kind: "page", start: { title: name, cols: startCols, cards: startCards }, titleOf: (s) => (s.title !== name && s.title) || s.cards?.map((c) => c.text).filter(Boolean).slice(0, 3).join(", "),
    Page({ work }) {
      const { state, set } = work, { cards } = state, cols = fixed ? startCols : state.cols;
      const [target, setTarget] = useState(null), [said, setSaid] = useState(""), box = useRef(null), drag = useRef(null);
      const put = useCallback((f) => set((s) => ({ ...s, cards: f(s.cards) })), [set]);
      const act = {
        add: (col, text) => put((l) => [...l, { id: newId(), col, text, tone: 0 }]), change: (id, p) => put((l) => l.map((c) => (c.id === id ? { ...c, ...p } : c))), remove: (id) => put((l) => l.filter((c) => c.id !== id)),
        rename: (id, n) => set((s) => ({ ...s, cols: s.cols.map((c) => (c.id === id ? { ...c, name: n } : c)) })), drop: (id) => set((s) => ({ ...s, cols: s.cols.filter((c) => c.id !== id) })),
        step: (card, dx, dy) => {
          const at = cols.findIndex((c) => c.id === card.col), next = cols[at + dx], mine = cards.filter((c) => c.col === card.col), i = mine.indexOf(card);
          if (dx) { if (!next) return; put((l) => moved(l, card.id, next.id, null)); setSaid(`${card.text} moved to ${next.name}`); } else { if (!mine[i + dy]) return; put((l) => moved(l, card.id, card.col, dy < 0 ? mine[i - 1].id : mine[i + 2]?.id)); setSaid(`${card.text} is now number ${i + dy + 1} in ${cols[at].name}`); }
          setTimeout(() => box.current?.querySelector(`[data-card="${card.id}"] .bz-grip`)?.focus(), 30);
        },
      };
      // Dragging: the card itself follows the pointer, and a line shows where it would land.
      const start = (e, el, card) => {
        if (drag.current) return;
        e.preventDefault(); // keeps the page from scrolling and text from being marked
        const from = [e.clientX, e.clientY], grip = e.currentTarget;
        let on = false, to = null, raf = 0, at = from;
        const place = () => {
          raf = 0;
          el.style.translate = `${at[0] - from[0]}px ${at[1] - from[1]}px`;
          const col = [...box.current.querySelectorAll("[data-col]")].find((c) => { const r = c.getBoundingClientRect(); return at[0] >= r.left && at[0] <= r.right && at[1] >= r.top - 8 && at[1] <= r.bottom + 8; });
          to = col ? { col: col.dataset.col, before: [...col.querySelectorAll("[data-card]")].find((c) => { const r = c.getBoundingClientRect(); return c !== el && at[1] < r.top + r.height / 2; })?.dataset.card ?? null } : null;
          setTarget((t) => (t?.col === to?.col && t?.before === to?.before ? t : to));
          box.current.querySelectorAll("[data-before]").forEach((c) => c.removeAttribute("data-before"));
          if (to?.before) box.current.querySelector(`[data-card="${to.before}"]`)?.setAttribute("data-before", "");
          const edge = at[1] < 90 ? -9 : at[1] > window.innerHeight - 60 ? 9 : 0;
          if (edge) { const y = window.scrollY; window.scrollBy(0, edge); from[1] -= window.scrollY - y; raf = requestAnimationFrame(place); }
        };
        const move = (m) => { if (m.pointerId !== e.pointerId) return; at = [m.clientX, m.clientY]; if (!on && Math.hypot(at[0] - from[0], at[1] - from[1]) < 5) return; if (!on) { on = true; el.dataset.drag = ""; } if (!raf) raf = requestAnimationFrame(place); };
        const end = (m) => {
          if (m.type !== "blur" && m.pointerId !== e.pointerId) return;
          cancelAnimationFrame(raf);
          window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end);
          box.current?.querySelectorAll("[data-before]").forEach((c) => c.removeAttribute("data-before"));
          delete el.dataset.drag; el.style.translate = ""; drag.current = null; setTarget(null);
          if (on && to && m.type === "pointerup") { put((l) => moved(l, card.id, to.col, to.before)); setSaid(`${card.text} moved to ${cols.find((c) => c.id === to.col)?.name}`); } else if (!on) grip.focus?.({ preventScroll: true });
        };
        drag.current = end;
        window.addEventListener("pointermove", move); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
      };
      useEffect(() => () => drag.current?.({ type: "blur" }), []);
      const changed = state.title !== name || cards !== startCards || state.cols !== startCols;
      return (
        <div className="bz-board">
          <div className="bz-top">
            <input className="tl-input bz-title" value={state.title} aria-label="Title" onChange={(e) => set((s) => ({ ...s, title: e.target.value }))} />
            {!fixed && <Button variant="secondary" disabled={cols.length > 7} onClick={() => set((s) => ({ ...s, cols: [...s.cols, { id: newId(), name: "New column" }] }))} icon={<Plus size={17} aria-hidden />}>Column</Button>}
            {changed && <Button variant="subtle" onClick={() => set({ title: name, cols: startCols, cards: [] })} icon={<RotateCcw size={15} aria-hidden />}>Empty board</Button>}
          </div>
          <div ref={box} className="bz-cols" data-fixed={fixed || undefined} style={{ "--n": cols.length }}>
            {cols.map((c) => <Column key={c.id} col={c} cards={cards.filter((x) => x.col === c.id)} fixed={fixed} checks={checks} start={start} act={act} target={target} />)}
          </div>
          <p className="sr-only" role="status">{said}</p>
          <SavePages name={state.title || name} svg make={() => { if (!cards.some((c) => c.text.trim())) problem("Write at least one card first."); return [draw(state.title, cols, cards.filter((c) => c.text.trim()))]; }}>
            <Button variant="secondary" icon={<FileText size={17} aria-hidden />} onClick={() => saveBlob(new Blob([asText(cols, cards)], { type: "text/markdown" }), `${(state.title || name).replace(/[\\/:*?"<>|]+/g, " ").trim()}.md`)}>Text</Button>
          </SavePages>
          <p className="tl-hint">{hint}</p>
        </div>
      );
    },
  };
}

function drawCols(title, cols, cards) {
  const [b, a] = PAPER.a4, p = new Page(a, b), g = 10, w = (a - 60 - g * (cols.length - 1)) / cols.length, top = 72;
  p.fit(title, 30, 46, a - 60, { size: 20, bold: true });
  let size = 11;
  const high = (list, s) => list.reduce((n, c) => n + wrap(c.text, w - 34, { size: s }).length * s * 1.35 + 20, 0);
  while (size > 5 && cols.some((c) => high(cards.filter((x) => x.col === c.id), size) > b - top - 70)) size -= 0.5;
  cols.forEach((c, i) => {
    const x = 30 + i * (w + g), list = cards.filter((k) => k.col === c.id);
    p.rect(x, top, w, b - top - 26, { fill: "#f3f2f6", r: 10 }).fit(c.name, x + 12, top + 22, w - 44, { size: 12, bold: true }).text(String(list.length), x + w - 12, top + 22, { size: 10, align: "right", color: "#5d5b68" });
    let y = top + 34;
    for (const k of list) { const h = wrap(k.text, w - 34, { size }).length * size * 1.35 + 13; p.rect(x + 7, y, w - 14, h, { fill: "#ffffff", r: 6, stroke: "#dddbe4", lw: 0.6 }).rect(x + 7, y + 5, 3, h - 10, { fill: TONES[k.tone], r: 1.5 }); p.para(k.text, x + 17, y + 6, w - 34, { size, lead: 1.35 }); y += h + 7; }
  });
  return p;
}
const FOUR = [
  { id: "a", name: "Do it now", hint: "Important and urgent", tone: "#be123c" }, { id: "b", name: "Choose a day for it", hint: "Important, not urgent", tone: "#1d4ed8" },
  { id: "c", name: "Give it to somebody", hint: "Urgent, not important", tone: "#b45309" }, { id: "d", name: "Leave it", hint: "Neither of them", tone: "#6b7280" },
];
function drawFour(title, cols, cards) {
  const [b, a] = PAPER.a4, p = new Page(a, b), g = 10, w = (a - 72 - g) / 2, top = 72, h = (b - top - 30 - g) / 2;
  p.fit(title, 36, 46, a - 72, { size: 20, bold: true });
  cols.forEach((c, i) => {
    const x = 36 + (i % 2) * (w + g), y = top + (i > 1) * (h + g), list = cards.filter((k) => k.col === c.id);
    p.rect(x, y, w, h, { fill: mix(c.tone, "#ffffff", 0.09), r: 10 }).text(c.name, x + 14, y + 24, { size: 13, bold: true, color: wordsIn(c.tone) }).text(c.hint, x + 14, y + 36, { size: 8, color: "#5d5b68" });
    let s = 12, at = y + 48;
    const high = (k) => list.reduce((n, t) => n + wrap(t.text, w - 46, { size: k }).length * k * 1.3 + k * 0.5, 0);
    while (s > 5 && high(s) > h - 60) s -= 0.25;
    for (const t of list) { p.rect(x + 14, at + s * 0.2, s * 0.85, s * 0.85, { stroke: c.tone, lw: 0.9, r: 2, fill: t.done ? c.tone : "#ffffff" }); at = p.para(t.text, x + 18 + s, at, w - 34 - s, { size: s, lead: 1.3, color: t.done ? "#8b8898" : "#16151c" }) + s * 0.5; }
  });
  return p;
}
const cards = (list) => list.map(([col, text, tone = 0, done], i) => ({ id: `s${i}`, col, text, tone, ...(done ? { done } : {}) }));
export const taskBoard = board({
  name: "Task board", cols: [{ id: "todo", name: "To do" }, { id: "now", name: "In progress" }, { id: "wait", name: "Waiting" }, { id: "done", name: "Done" }], draw: drawCols,
  cards: cards([["todo", "Call the sawmill about oak", 3], ["todo", "Photos for the website", 1], ["todo", "Sharpen the plane irons"], ["now", "Drawing for the book shop", 1], ["now", "Oil the worktop, second coat", 2], ["wait", "Permit for the sign", 4], ["done", "Invoice for the kitchen", 2]]),
  hint: "The board stays on this device. Nobody else can see it, and it is not shared between your devices.",
});
export const priorityBoard = board({
  name: "What comes first", cols: FOUR, fixed: true, checks: true, draw: drawFour,
  cards: cards([["a", "Leak in the workshop roof"], ["a", "Quote for the school, due today", 0, true], ["b", "Plan the summer course"], ["b", "Look for a second joiner"], ["c", "Pick up the parcel"], ["c", "Answer the survey of the town"], ["d", "Sort old screws by colour"]]),
  hint: "Most people put too much into the first field. If everything there is urgent, ask what would really go wrong tomorrow.",
});

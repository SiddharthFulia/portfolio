// The drawings under the answers of the text tools (loaded by view.js).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, Gift, Globe, Pause, Play, Volume2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import { many, plural } from "./units";
import { playMorse } from "./sound";
import "./text.css";

/** A list with gaps in it as words, so that a line never ends inside one: [[item, its place], …] each. */
const byWords = (list, isGap) => list.reduce((out, x, i) => { if (isGap(x)) out.push([]); else out[out.length - 1].push([x, i]); return out; }, [[]]).filter((w) => w.length);

const Legend = ({ items }) => <ul className="tx-legend">{items.map(([kind, label]) => <li key={kind}><i data-kind={kind} />{label}</li>)}</ul>;

// ── The length of every sentence, one bar each ─────────────────
const pace = (n) => (n <= 6 ? "short" : n <= 14 ? "medium" : n <= 24 ? "long" : "very");
export function Rhythm({ sentences, more }) {
  const [at, setAt] = useState(() => sentences.reduce((b, s, i) => (s[0] > sentences[b][0] ? i : b), 0));
  const i = Math.min(at, sentences.length - 1), top = Math.max(...sentences.map((s) => s[0]), 12);
  return (
    <figure className="tx-stack">
      <p className="tl-label">Rhythm, one bar for each sentence</p>
      <div className="tx-rhythm" style={{ "--n": sentences.length }}>
        {sentences.map(([n], k) => <i key={k} data-kind={pace(n)} data-on={k === i || undefined} style={{ height: `${Math.max(4, (100 * n) / top)}%` }} />)}
        <input type="range" min={0} max={sentences.length - 1} value={i} aria-label="Choose a sentence" aria-valuetext={`Sentence ${i + 1}, ${plural(sentences[i][0], "word")}`} onChange={(e) => setAt(Number(e.target.value))} />
      </div>
      <Legend items={[["short", "up to 6 words"], ["medium", "up to 14"], ["long", "up to 24"], ["very", "longer"]]} />
      <blockquote className="tx-quote"><b>{plural(sentences[i][0], "word")}</b>{sentences[i][1].slice(0, 400)}</blockquote>
      {more > 0 && <p className="tl-hint">The first {many(sentences.length)} sentences are drawn.</p>}
    </figure>
  );
}

// ── What fits and what does not ────────────────────────────────
export function Overrun({ used, max, ok, over }) {
  const long = used > max;
  return (
    <div className="tx-stack">
      <div className="tx-gauge" data-over={long || undefined} role="img" aria-label={`${used} of ${max} characters`}><i style={{ width: `${Math.min(100, (100 * used) / max)}%` }} /></div>
      {long && <p className="tx-paper">{ok.length > 600 ? `…${ok.slice(-600)}` : ok}<mark data-kind="gone">{over.slice(0, 2000)}</mark></p>}
    </div>
  );
}

export function Letters({ data }) {
  const top = Math.max(...data.map((d) => Math.max(d[1], d[3] ?? 0)), 1), usual = data.some((d) => d[3] !== undefined);
  return (
    <figure className="tx-stack">
      <ol className="tx-letters" data-many={data.length > 32 || undefined}>
        {data.map(([c, share, n, normal]) => (
          <li key={c} title={`${c}: ${n} times, ${share.toFixed(1)}%${normal === undefined ? "" : `, usually ${normal.toFixed(1)}%`}`}>
            <span><i style={{ height: `${(100 * share) / top}%` }} />{normal !== undefined && <em style={{ bottom: `${(100 * normal) / top}%` }} />}</span>
            <b>{c}</b>
          </li>
        ))}
      </ol>
      {usual && <Legend items={[["bar", "in your text"], ["line", "in English as a rule"]]} />}
    </figure>
  );
}

export function Scale({ at, levels }) {
  const x = Math.min(100, Math.max(0, at));
  return (
    <div className="tx-scale" role="img" aria-label={`${at.toFixed(0)} on a scale from 0, very hard, to 100, very easy`}>
      <div>{levels.slice(0, -1).map(([v]) => <i key={v} style={{ left: `${v}%` }} />)}<b style={{ left: `${x}%` }} /></div>
      <p><span>Very hard</span><span>Plain English</span><span>Very easy</span></p>
    </div>
  );
}

/** A text with marked places. `marks` are words, `under` whole sentences: [from, to, kind, title]. */
export function Marked({ text, marks = [], under = [], legend, title }) {
  const bits = useMemo(() => {
    const cuts = new Set([0, text.length]);
    for (const [a, b] of [...marks, ...under]) { cuts.add(Math.min(a, text.length)); cuts.add(Math.min(b, text.length)); }
    const at = [...cuts].sort((a, b) => a - b), out = [];
    let m = 0, u = 0;
    for (let i = 0; i + 1 < at.length; i++) {
      while (m < marks.length && marks[m][1] <= at[i]) m += 1;
      while (u < under.length && under[u][1] <= at[i]) u += 1;
      out.push([text.slice(at[i], at[i + 1]), marks[m] && marks[m][0] <= at[i] && marks[m][1] > marks[m][0] ? marks[m] : null, under[u] && under[u][0] <= at[i] ? under[u] : null]);
    }
    return out;
  }, [text, marks, under]);
  return (
    <figure className="tx-stack">
      {title && <p className="tl-label">{title}</p>}
      <div className="tx-paper" tabIndex={0} role="region" aria-label={title ?? "Your text, marked"}>
        {bits.map(([t, m, u], i) => { const w = m ? <mark data-kind={m[2]} title={m[3]}>{t}</mark> : t; return u ? <span key={i} className="tx-under" data-kind={u[2]} title={u[3]}>{w}</span> : <span key={i}>{w}</span>; })}
      </div>
      {legend && <Legend items={legend} />}
    </figure>
  );
}

export const Syllables = ({ lines }) => (
  <ol className="tx-syllables">
    {lines.map((l, i) => {
      const n = l.reduce((s, w) => s + w[1], 0);
      return n ? <li key={i}><b>{n}</b><span>{l.map(([w, k], j) => <span key={j}>{w}<i aria-hidden>{Array.from({ length: k }, (_, q) => <em key={q} />)}</i></span>)}</span></li> : <li key={i} data-gap />;
    })}
  </ol>
);

// ── Two texts ──────────────────────────────────────────────────
const AROUND = 2, MOST_ROWS = 1200;
const Words = ({ list, text, tag: Tag }) => (list ? list.map(([t, d], i) => (d ? <Tag key={i}>{t}</Tag> : t)) : <Tag>{text || "\u00a0"}</Tag>);
export function Diff({ rows, view }) {
  const [open, setOpen] = useState({});
  const groups = useMemo(() => {
    // long stretches without a change are folded
    const out = [];
    for (let i = 0; i < rows.length;) {
      let k = i; while (k < rows.length && rows[k].kind === "same") k += 1;
      if (k === i) { out.push([i, i + 1]); i += 1; continue; }
      const a = i === 0 ? i : i + AROUND, b = k === rows.length ? k : k - AROUND;
      if (b - a > 3) { if (a > i) out.push([i, a]); out.push([a, b, true]); if (k > b) out.push([b, k]); } else out.push([i, k]);
      i = k;
    }
    return out;
  }, [rows]);
  let shown = 0;
  const line = (r, i) => {
    if (r.kind === "same") return view === "two"
      ? <div key={i} className="tx-row"><b>{r.i}</b><p>{r.a || "\u00a0"}</p><b>{r.j}</b><p>{r.b || "\u00a0"}</p></div>
      : <div key={i} className="tx-row"><b>{r.i}</b><b>{r.j}</b><p>{r.b || "\u00a0"}</p></div>;
    const del = r.a !== undefined && <p data-kind="gone"><Words list={r.words?.a} text={r.a} tag="del" /></p>, ins = r.b !== undefined && <p data-kind="new"><Words list={r.words?.b} text={r.b} tag="ins" /></p>;
    if (view === "two") return <div key={i} className="tx-row" data-change><b>{r.i}</b>{del || <p data-kind="none" />}<b>{r.j}</b>{ins || <p data-kind="none" />}</div>;
    return [del && <div key={`${i}a`} className="tx-row" data-change><b>{r.i}</b><b />{del}</div>, ins && <div key={`${i}b`} className="tx-row" data-change><b /><b>{r.j}</b>{ins}</div>];
  };
  return (
    <div className="tx-diff" data-view={view} role="region" aria-label="What changed" tabIndex={0}>
      {groups.map(([a, b, fold]) => {
        if (shown > MOST_ROWS) return null;
        if (fold && !open[a]) return <Button variant="bare" key={a} className="tx-fold" onClick={() => setOpen((o) => ({ ...o, [a]: true }))}>{plural(b - a, "line")} the same</Button>;
        shown += b - a;
        return rows.slice(a, b).map((r, k) => line(r, a + k));
      })}
      {shown > MOST_ROWS && <p className="tl-hint p-4">The first {many(MOST_ROWS)} lines are shown.</p>}
    </div>
  );
}

export function Venn({ first, both, second, want }) {
  const on = { first: ["first", "apart", "all"], both: ["both", "all"], second: ["second", "apart", "all"] };
  return (
    <svg className="tx-venn" viewBox="0 0 420 210" role="img" aria-label={`Only in the first ${first}, in both ${both}, only in the second ${second}`}>
      <defs>
        <clipPath id="tx-va"><circle cx="150" cy="105" r="95" /></clipPath>
        <mask id="tx-ma"><rect width="420" height="210" fill="#fff" /><circle cx="270" cy="105" r="95" fill="#000" /></mask>
        <mask id="tx-mb"><rect width="420" height="210" fill="#fff" /><circle cx="150" cy="105" r="95" fill="#000" /></mask>
      </defs>
      <circle cx="150" cy="105" r="95" mask="url(#tx-ma)" className="tx-a" data-on={on.first.includes(want) || undefined} />
      <circle cx="270" cy="105" r="95" mask="url(#tx-mb)" className="tx-b" data-on={on.second.includes(want) || undefined} />
      <circle cx="270" cy="105" r="95" clipPath="url(#tx-va)" className="tx-ab" data-on={on.both.includes(want) || undefined} />
      <circle cx="150" cy="105" r="95" className="tx-ring" /><circle cx="270" cy="105" r="95" className="tx-ring" />
      {[[100, first, "First"], [210, both, "Both"], [320, second, "Second"]].map(([x, n, t]) => <g key={t} textAnchor="middle"><text x={x} y="108" className="tx-n">{many(n)}</text><text x={x} y="134" className="tx-t">{t}</text></g>)}
    </svg>
  );
}

// ── Letters ────────────────────────────────────────────────────
export const Styles = ({ items }) => (
  <ul className="tx-styles">
    {items.map(([name, text]) => <li key={name}><div><p className="tl-hint">{name}</p><p className="tx-styled" lang="en">{text}</p></div><CopyButton variant="subtle" text={text} label="Copy" aria-label={`Copy ${name}`} /></li>)}
  </ul>
);

/** Marks reach far above and below the letters, so the lines need room. */
export const Glitch = ({ text }) => <p className="tx-glitch">{text}</p>;

/** As large as fits: how wide a block is differs from font to font, so it is measured. */
export function Banner({ text }) {
  const box = useRef(null);
  useLayoutEffect(() => {
    const e = box.current;
    const fit = () => { e.style.fontSize = "4px"; const room = e.clientWidth - 42, need = e.firstChild.getBoundingClientRect().width; e.style.fontSize = `${Math.max(3, Math.min(18, Math.floor((40 * room) / Math.max(1, need)) / 10))}px`; };
    fit();
    const o = new ResizeObserver(() => { if (e.dataset.wide !== String(e.clientWidth)) { e.dataset.wide = e.clientWidth; fit(); } });
    o.observe(e);
    return () => o.disconnect();
  }, [text]);
  return (
    <div className="tx-stack">
      <pre data-preview className="tx-banner" tabIndex={0} role="img" aria-label="Your words in big letters" ref={box}><span>{text}</span></pre>
      <div className="tl-actions"><CopyButton variant="primary" text={text} /></div>
    </div>
  );
}

export function Morse({ words }) {
  const [speed, setSpeed] = useState(14);
  const [at, setAt] = useState(-1);
  const stop = useRef(null);
  const list = useMemo(() => words.flatMap((w, i) => [...(i ? [null] : []), ...w]), [words]);
  useEffect(() => () => stop.current?.(), [list, speed]);
  useEffect(() => { setAt(-1); }, [list]);
  const run = () => { if (stop.current) { stop.current(); return; } stop.current = playMorse(list, speed, setAt, () => { stop.current = null; setAt(-1); }); };
  const on = at >= 0;
  return (
    <div className="tx-stack">
      <div className="tl-actions">
        <Button variant="secondary" onClick={run} icon={on ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}>{on ? "Stop" : "Listen"}</Button>
        <label className="tx-inline">Speed <select className="tl-input tl-select" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>{[6, 10, 14, 20, 28].map((n) => <option key={n} value={n}>{n} words a minute</option>)}</select></label>
        <i aria-hidden className="tx-lamp" data-on={on || undefined} id="tx-lamp" />
      </div>
      <div className="tx-morse">{byWords(list, (c) => !c).map((w) => <div key={w[0][1]}>{w.map(([c, i]) => <span key={i} data-on={i === at || undefined}><b>{c[0].toUpperCase()}</b><i aria-hidden>{[...c[1]].map((s, k) => <em key={k} data-long={s === "-" || undefined} />)}</i></span>)}</div>)}</div>
    </div>
  );
}

const PLACE = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]];
export const Dots = ({ cells, more }) => (
  <figure className="tx-stack">
    <div className="tx-dots" role="img" aria-label="The cells drawn large">
      {byWords(cells, (c) => !c[1]).map((w) => <div key={w[0][1]}>{w.map(([[c, s], i]) => <span key={i}><i>{Array.from(s, (x, k) => { const bits = x.charCodeAt(0) - 0x2800; return <svg key={k} viewBox="0 0 26 38" width="26" height="38">{PLACE.map(([a, b], d) => <circle key={d} cx={7 + a * 12} cy={7 + b * 12} r={bits & (1 << d) ? 4.6 : 1.6} data-on={bits & (1 << d) ? true : undefined} />)}</svg>; })}</i><b>{c || "\u00a0"}</b></span>)}</div>)}
    </div>
    {more && <p className="tl-hint">The beginning is drawn.</p>}
  </figure>
);

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export function Wheel({ by, way }) {
  const ring = (r, size, turn, cls) => [...ABC].map((c, i) => { const a = ((i / 26) * 2 * Math.PI) - Math.PI / 2; return <text key={c} x={150 + r * Math.cos(a)} y={150 + r * Math.sin(a)} fontSize={size} className={cls} style={{ transform: `rotate(${-turn}deg)`, transformOrigin: `${150 + r * Math.cos(a)}px ${150 + r * Math.sin(a)}px` }}>{c}</text>; });
  const turn = (-by / 26) * 360;
  return (
    <svg className="tx-wheel" viewBox="0 0 300 300" role="img" aria-label={`The outer A stands over ${ABC[by % 26]} on the inner ring`}>
      <circle cx="150" cy="150" r="142" className="tx-ring-o" /><circle cx="150" cy="150" r="112" className="tx-ring-i" /><circle cx="150" cy="150" r="82" className="tx-ring-c" />
      <path d="M150 4 L139 -8 L161 -8 Z" className="tx-tip" transform="translate(0 12)" />
      {ring(127, 15, 0, "tx-o")}
      <g className="tx-turn" style={{ transform: `rotate(${turn}deg)` }}>{ring(97, 15, turn, "tx-i")}</g>
      <text x="150" y="143" className="tx-by">{by}</text><text x="150" y="168" className="tx-say">{way === "to" ? "outside to inside" : "inside to outside"}</text>
    </svg>
  );
}
export const Shifts = ({ list, best }) => <ol className="tx-shifts">{list.map(([i, t]) => <li key={i} data-best={i === best || undefined}><b>{i}</b><span>{t}</span></li>)}</ol>;

// ── Words ──────────────────────────────────────────────────────
export function Arcs({ letters: l }) {
  const n = l.length, w = 100 / n, unit = Math.max(16, Math.min(34, 620 / n)), W = n * unit, H = Math.min(150, W / 4) + 34;
  const x = (i) => (i + 0.5) * unit;
  return (
    <svg className="tx-arcs" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Letters that belong together are joined by an arc" style={{ "--w": w, maxWidth: `${Math.max(W, 320)}px` }}>
      {l.slice(0, Math.floor(n / 2)).map((c, i) => { const j = n - 1 - i, r = (x(j) - x(i)) / 2, h = (r / ((x(n - 1) - x(0)) / 2)) * Math.min(H - 38, (x(n - 1) - x(0)) / 2); return <path key={i} d={`M${x(i)} ${H - 30}A${r} ${h} 0 0 1 ${x(j)} ${H - 30}`} data-good={c === l[j] || undefined} />; })}
      {l.map((c, i) => <text key={i} x={x(i)} y={H - 8} fontSize={unit * 0.72} data-good={c === l[n - 1 - i] || undefined}>{c.toUpperCase()}</text>)}
    </svg>
  );
}

export const Tally = ({ rows }) => {
  const top = Math.max(...rows.map((r) => Math.max(r[1], r[2])), 1);
  return (
    <figure className="tx-stack">
      <ol className="tx-tally">{rows.map(([c, a, b]) => <li key={c} data-good={a === b || undefined} aria-label={`${c}: ${a} and ${b}`}><span><i style={{ height: `${(100 * a) / top}%` }} data-side="a" /></span><b>{c.toUpperCase()}</b><span><i style={{ height: `${(100 * b) / top}%` }} data-side="b" /></span></li>)}</ol>
      <Legend items={[["a", "first, above"], ["b", "second, below"]]} />
    </figure>
  );
};

export const Numerals = ({ parts, apart }) => (
  <ol className="tx-numerals" data-apart={apart || undefined}>{parts.map(([r, v], i) => <li key={i}><b>{r}</b><span>{apart ? v : many(v)}</span></li>)}</ol>
);

/** A sheet with the lines a cheque has. Only a picture: the name, the day and the signature stay empty. */
export const Cheque = ({ sum, words }) => (
  <figure className="tx-stack">
    <div className="tx-cheque" role="img" aria-label={`A cheque for ${sum}: ${words}`}>
      <p><span>Date</span><i /></p>
      <p><span>Pay</span><i /></p>
      <p><b>{words}</b><strong>{sum}</strong></p>
      <p><svg viewBox="0 0 150 34" aria-hidden><path d="M4 24c9-19 15-23 17-17 3 8-10 20-4 19 7-1 12-14 17-13s-3 12 3 12 9-12 14-11 0 10 5 10 8-9 13-9 3 8 9 8c9 0 12-11 20-11 7 0 5 8 14 7 10 0 14-8 34-9" /></svg></p>
    </div>
    <figcaption className="tl-hint">A drawing to copy from, not a cheque to use.</figcaption>
  </figure>
);

/** Titles as the ends of their addresses. */
export const Addresses = ({ list, most }) => (
  <ul className="tx-ends">{list.slice(0, 40).map(([title, end], i) => (
    <li key={i}><span className="tl-hint">{title}</span><p><Globe size={17} aria-hidden /><span>example.com/<b>{end}</b></span></p><i aria-hidden style={{ "--part": `${Math.min(100, (100 * end.length) / most)}%` }} /></li>
  ))}{list.length > 40 && <li className="tl-hint">The first 40 are drawn.</li>}</ul>
);

/** Two signs that stand for each other, one over the other; null is the gap between words. */
export const Tiles = ({ list, more }) => (
  <figure className="tx-stack">
    <div className="tx-tiles">{byWords(list, (t) => !t).map((w) => <p key={w[0][1]}>{w.map(([t, i]) => <span key={i}><b>{t[0]}</b>{t[1]}</span>)}</p>)}</div>
    {more && <p className="tl-hint">The beginning is drawn.</p>}
  </figure>
);

export function Spelled({ tiles, lang }) {
  const say = () => { const s = window.speechSynthesis; s.cancel(); const u = new SpeechSynthesisUtterance(tiles.slice(0, 80).map((t) => (t ? t[1] : ".")).join(", ")); u.lang = lang; u.rate = 0.85; s.speak(u); };
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  return (
    <div className="tx-stack">
      <div className="tx-spelled">{byWords(tiles.slice(0, 300), (t) => !t).map((w) => <ul key={w[0][1]}>{w.map(([t, i]) => <li key={i}><b>{t[0]}</b><span>{t[1]}</span></li>)}</ul>)}</div>
      {"speechSynthesis" in window && <div className="tl-actions"><Button variant="secondary" onClick={say} icon={<Volume2 size={16} aria-hidden />}>Listen</Button></div>}
    </div>
  );
}

const HUES = ["--cat-eng", "--cat-ai", "--cat-game", "--cat-sim", "--rose", "--fuchsia", "--accent"];
export const Teams = ({ teams }) => (
  <ol className="tx-teams">{teams.map((t, i) => <li key={i} style={{ "--c": `var(${HUES[i % HUES.length]})` }}><b>Team {i + 1}</b><ul>{t.map((n, k) => <li key={k} style={{ "--i": k * 2 + (i % 5) }}>{n}</li>)}</ul></li>)}</ol>
);

/** One card after the other: only the person who holds the device looks. */
export function Santa({ pairs }) {
  const [open, setOpen] = useState(null), [seen, setSeen] = useState([]);
  const show = (i) => { setOpen(open === i ? null : i); if (open !== i) setSeen((s) => (s.includes(i) ? s : [...s, i])); };
  return (
    <div className="tx-stack">
      <p className="tl-label">Hand the device around. Everybody opens the own card and closes it again.</p>
      <ul className="tx-santa">
        {pairs.map(([a, b], i) => (
          <li key={i}>
            <Button variant="bare" aria-expanded={open === i} data-seen={seen.includes(i) || undefined} onClick={() => show(i)}>
              <b>{a}</b>
              {open === i ? <span className="tx-gift">gives to <strong>{b}</strong></span> : <span>{seen.includes(i) ? <Check size={18} aria-hidden /> : <Gift size={18} aria-hidden />}{seen.includes(i) ? "Has looked" : "Open"}</span>}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

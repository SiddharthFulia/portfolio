// The pictures of this shelf, shown by show("Name", { … }) in common.js. Every
// text in them is plain text to React, whatever the visitor typed.
import { Check, CircleAlert, Info, TriangleAlert } from "lucide-react";
import "./code.css";

const HUES = ["var(--cat-eng)", "var(--cat-ai)", "var(--cat-game)", "var(--cat-tool)", "var(--cat-sim)", "#fb8a5c", "#6ea8fe"];
const hue = (i) => ({ "--h": HUES[i % HUES.length] });

/** Each character with its bytes under it. */
function Bytes({ list }) {
  return <ul className="cd-bytes" aria-label="The bytes of each character">{list.map(([c, bytes], i) => <li key={i} style={hue(i)}><b>{c === " " ? "space" : c === "\n" ? "line end" : c === "\t" ? "tab" : c}</b><span>{bytes.map((b, k) => <code key={k}>{b}</code>)}</span></li>)}</ul>;
}

/** One line of code in coloured parts, and what each part is: [text, name, note?]. An empty name is a sign between them. */
function Pieces({ parts, label = "The parts" }) {
  let n = -1;
  const list = parts.map(([text, name, note]) => ({ text, name, note, i: name ? (n += 1) : null }));
  return (
    <div className="cd-pieces">
      <p className="cd-pieces-line" aria-hidden>{list.map((p, k) => (p.name ? <span key={k} style={hue(p.i)}>{p.text}</span> : <i key={k}>{p.text}</i>))}</p>
      <dl aria-label={label}>{list.filter((p) => p.name).map((p) => <div key={p.i} style={hue(p.i)}><dt>{p.name}</dt><dd><code>{p.text}</code>{p.note && <span>{p.note}</span>}</dd></div>)}</dl>
    </div>
  );
}

const STATES = { ok: [Check, "Good"], warn: [TriangleAlert, "Careful"], bad: [CircleAlert, "Wrong"], info: [Info, "Note"] };
/** A list of findings: [state, title, sentence?]. */
function Checks({ list, title }) {
  return (
    <div>
      {title && <h2 className="tl-label mb-3">{title}</h2>}
      <ul className="cd-checks">
        {list.map(([state, head, text], i) => { const [Icon, word] = STATES[state]; return <li key={i} data-state={state}><Icon size={18} aria-label={word} /><span><b>{head}</b>{text && <span>{text}</span>}</span></li>; })}
      </ul>
    </div>
  );
}

/** A token in its three colours, and what was found out about it. */
function Token({ parts, findings }) {
  return (
    <div className="grid gap-4">
      <p className="cd-token">{parts.map((p, i) => <span key={i} style={hue([3, 0, 1][i])}>{i > 0 && "."}{p}</span>)}</p>
      <p className="cd-key">{["Header", "Content", "Signature"].map((w, i) => <span key={w} style={hue([3, 0, 1][i])}>{w}</span>)}</p>
      {findings.length > 0 && <Checks list={findings} />}
    </div>
  );
}

/** Every character of a text in a row of its own. */
function Letters({ list }) {
  return <ul className="cd-letters" tabIndex={0} aria-label="The characters">{list.map((l, i) => <li key={i} data-hidden={l.hidden || undefined} data-blank={l.blank && !l.hidden ? true : undefined}><b>{l.hidden ? "hidden" : l.blank ? l.blank : l.mark ? `\u25cc${l.c}` : l.c}</b><span>{l.name}<small>{l.point}</small></span><code>{l.bytes}</code></li>)}</ul>;
}

const VIEWS = { Bytes, Pieces, Checks, Token, Letters };
export default function View({ what, ...props }) {
  const Shape = VIEWS[what];
  return <Shape {...props} />;
}

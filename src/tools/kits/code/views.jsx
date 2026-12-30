// The pictures of this shelf, shown by show("Name", { … }) in common.js. Every
// text in them is plain text to React, whatever the visitor typed.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bookmark, Check, CircleAlert, Info, Pause, Play, TriangleAlert, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { TextOut, Value } from "../../parts/Answer";
import { CopyButton } from "../../parts/actions";
import { dayOf } from "./when.js";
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

/** What fits a pattern and what does not: ["yes" or "no", text, why?]. */
function Fits({ list, title, all = 0, words = ["Fits", "Does not fit"] }) {
  return (
    <div>
      {title && <h2 className="cd-lead">{title}</h2>}
      <ul className="cd-list" tabIndex={0} aria-label={title}>{list.map(([yes, text, why], i) => <li key={i} data-no={yes === "no" || undefined}>{yes === "yes" ? <Check size={17} aria-label={words[0]} /> : <X size={17} aria-label={words[1]} />}<span><code>{text}</code>{why && <small>{why}</small>}</span></li>)}</ul>
      {all > list.length && <p className="tl-hint mt-2">The list shows the first {list.length} of {all.toLocaleString("en-US")}.</p>}
    </div>
  );
}

/** Places in a document with what is there. */
function Places({ list, title, more }) {
  return (
    <div>
      <h2 className="cd-lead">{title}</h2>
      {list.length > 0 && <ul className="cd-places" tabIndex={0} aria-label={title}>{list.map(([place, value], i) => <li key={i}><code>{place}</code><span>{value.length > 160 ? `${value.slice(0, 160)}…` : value}</span></li>)}</ul>}
      {more > 0 && <p className="tl-hint">{more.toLocaleString("en-US")} more are in the result below.</p>}
    </div>
  );
}

/** A small help table: code and what it does. */
function Table({ title, rows }) {
  return <div className="cd-help">{title && <h2 className="tl-label">{title}</h2>}<dl>{rows.map(([code, text], i) => <div key={i}><dt><code>{code}</code></dt><dd>{text}</dd></div>)}</dl></div>;
}

/** One clear yes or no. */
function Verdict({ good, title, text }) {
  const Icon = good ? Check : X;
  return <div className="cd-verdict" data-good={good || undefined}><Icon size={26} aria-hidden /><div><p>{title}</p>{text && <span>{text}</span>}</div></div>;
}

/** How long a copy is kept, by whom. */
function Keeps({ list, most }) {
  const wide = (n) => `${Math.max(2, 100 * Math.sqrt(n / most))}%`; // a minute next to a day would not be seen otherwise
  return (
    <div className="cd-keeps">
      {list.map(([who, { line, why, spans }]) => (
        <section key={who}>
          <h2 className="tl-label">{who}</h2>
          <p className="cd-lead">{line}</p>
          <div className="cd-keeps-bar" aria-hidden>{spans.filter((s) => s[1] > 0).map(([kind, n]) => <i key={kind} data-kind={kind} style={{ width: wide(n) }} />)}</div>
          <p className="text-ink-2">{why}</p>
        </section>
      ))}
      <p className="cd-key"><span style={{ "--h": "var(--cat-game)" }}>Used without asking</span><span style={{ "--h": "var(--cat-ai)" }}>Old copy, new one on its way</span></p>
    </div>
  );
}

/** The page as a search result, and as the card under a shared link. */
function Snippets({ title, text, url, site, image, alt, color }) {
  let host = "example.com", path = "";
  try { const u = new URL(url); host = u.hostname.replace(/^www\./, ""); path = u.pathname.split("/").filter(Boolean).join(" › "); } catch { /* the form says it */ }
  const cut = (s, n) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")} …` : s);
  return (
    <div className="cd-snips" data-preview>
      <figure><figcaption className="tl-label">In a search</figcaption>
        <div className="cd-hit"><p><i style={{ background: color || undefined }} aria-hidden>{(site || host)[0]?.toUpperCase()}</i><span>{site || host}<small>{host}{path && ` › ${path}`}</small></span></p><b>{cut(title, 60)}</b><span>{cut(text, 155) || "Some words of the page itself."}</span></div>
      </figure>
      <figure><figcaption className="tl-label">As a shared link</figcaption>
        <div className="cd-card"><div className="cd-card-pic" data-none={!image || undefined} style={{ "--h": color || undefined }}><span>{image ? alt || "Your picture" : "No picture"}</span></div><div><small>{host}</small><b>{cut(title, 90)}</b><span>{cut(text, 110)}</span></div></div>
      </figure>
    </div>
  );
}

/** An address in its bits: groups of [name, bits], with the first ones, `prefix` of them, for the network. */
function Octets({ groups, prefix, wide, words = ["Network", "Device"] }) {
  let n = 0;
  return (
    <div>
      <ul className="cd-octets" data-wide={wide || undefined} aria-label="The address in bits">
        {groups.map(([name, bits], i) => { const start = n; n += bits.length; return <li key={i}><b>{name}</b><span aria-hidden>{[...bits].map((b, k) => <i key={k} data-net={start + k < prefix || undefined}>{b}</i>)}</span></li>; })}
      </ul>
      <p className="cd-key mt-3"><span style={{ "--h": "var(--cat-tool)" }}>{words[0]}{words[0] === "Network" && `, ${prefix} bits`}</span><span style={{ "--h": "var(--cat-ai)" }}>{words[1]}{words[1] === "Device" && `, ${n - prefix} bits`}</span></p>
    </div>
  );
}

/** Numbers in bits under each other, in pieces of sixteen. The row number `mark` is the result. */
function BitRows({ rows }) {
  const w = rows[0][1].length, step = Math.min(16, w);
  return (
    <div className="cd-bitrows" role="img" aria-label={rows.map(([n, b]) => `${n} ${b}`).join(", ")}>
      {Array.from({ length: w / step }, (_, g) => <div key={g}>{rows.map(([name, bits], r) => <p key={name} data-end={r === rows.length - 1 || undefined}><b>{name}</b>{[...bits.slice(g * step, g * step + step)].map((b, k) => <i key={k} data-on={b === "1" || undefined}>{b}</i>)}</p>)}</div>)}
    </div>
  );
}

/** Selectors with their three numbers, the strongest first. */
function Weights({ list }) {
  return (
    <ol className="cd-weights">
      {list.map((x, i) => (
        <li key={i} data-first={i === 0 || undefined}>
          <p className="cd-pieces-line" title={x.text}>{x.parts.map(([t, name, w], k) => (name ? <span key={k} title={`${name}${w ? `, ${w}` : ""}`} style={{ "--h": !w || w === "0-0-0" ? "transparent" : w[0] !== "0" ? "var(--rose)" : /^0-[^0]/.test(w) ? "var(--cat-tool)" : "var(--cat-game)" }}>{t}</span> : <i key={k}>{t}</i>))}</p>
          <p className="cd-three">{["Ids", "Classes", "Elements"].map((w, k) => <span key={w} data-none={!x.sum[k] || undefined} style={{ "--h": ["var(--rose)", "var(--cat-tool)", "var(--cat-game)"][k] }}><b>{x.sum[k]}</b><small>{w}</small></span>)}</p>
        </li>
      ))}
    </ol>
  );
}

/** Who gets where: { from, to?, state, word }, where from and to are [text, small?]. */
function Ways({ list, label }) {
  const end = ([text, small], name) => <span className={name}><b>{text}</b>{small && <small>{small}</small>}</span>;
  return (
    <ul className="cd-ways" aria-label={label}>
      {list.map((w, i) => (
        <li key={i} data-state={w.state} data-lone={!w.to || undefined}>
          {end(w.from, "cd-ways-from")}
          {w.to && <><ArrowRight size={17} role="img" aria-label="leads to" />{end(w.to, "cd-ways-to")}</>}
          <em>{w.word}</em>
        </li>
      ))}
    </ul>
  );
}

/** The Unix time as it runs. It holds still while somebody wants to read or copy. */
function Clock() {
  const [now, setNow] = useState(() => Date.now()), [held, setHeld] = useState(false);
  useEffect(() => {
    if (held) return undefined;
    let id;
    const tick = () => { setNow(Date.now()); id = setTimeout(tick, 1000 - (Date.now() % 1000)); };
    tick();
    return () => clearTimeout(id);
  }, [held]);
  const sec = Math.floor(now / 1000), zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <div className="cd-clock" aria-live="off" data-held={held || undefined}>
      <div className="tl-big">
        <p className="tl-label">Unix time now</p>
        <p className="tl-big-value" style={{ "--len": "10" }}>{sec}</p>
        <p className="tl-big-note">Seconds since 1 January 1970, UTC.</p>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={String(sec)} variant="ghost" />
          <Button variant="ghost" className="!min-h-[44px]" onClick={() => setHeld(!held)} icon={held ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}>{held ? "Go on" : "Hold it"}</Button>
        </div>
      </div>
      <ul className="tl-rows">{[["Your time", dayOf(sec, zone), zone.replace(/_/g, " ").replace(/\//g, "/\u200b")], ["UTC", dayOf(sec)], ["ISO 8601", new Date(sec * 1000).toISOString().replace(".000", "")], ["Milliseconds", held ? String(now) : `${sec}000`]].map(([k, v, more]) => <li key={k}><span>{k}{more && <small>{more}</small>}</span><Value>{v}</Value></li>)}</ul>
    </div>
  );
}

function Commands({ list, box }) {
  return (
    <>
      <ul className="cd-commands">{list.map(([name, line]) => <li key={name}><span>{name}</span><code>{line}</code><CopyButton text={line} variant="subtle" label="" aria-label={`Copy ${line}`} /></li>)}</ul>
      {box && <TextOut {...box} />}
    </>
  );
}

/** The bookmark itself, to drag into the bar. Pressing it does nothing: the code of a visitor never runs on this page. */
function Drag({ name, href }) {
  const link = useRef(null), [asked, setAsked] = useState(false);
  useEffect(() => { link.current.setAttribute("href", href); }, [href]); // React does not write such addresses
  const stay = (e) => { e.preventDefault(); setAsked(true); };
  return (
    <div className="cd-drag">
      <a ref={link} draggable onClick={stay} onAuxClick={stay}><Bookmark size={17} aria-hidden /><span>{name}</span></a>
      <p className="tl-hint" data-for="mouse" role="status">{asked ? "It does not run here. Drag it up into the bookmarks bar, then press it on another page." : "Drag this into the bookmarks bar. Ctrl+Shift+B shows the bar, on a Mac ⌘+Shift+B."}</p>
      <p className="tl-hint" data-for="touch">Copy the address below. Then save any page as a bookmark, edit it, and put this in as its address.</p>
    </div>
  );
}

const SIZES = [16, 24, 48, 96];
/** An SVG in four sizes on a light and a dark ground. Only ever an <img>, so nothing in it runs. `svg(colour)` gives its text. */
function Icon({ svg }) {
  const box = useRef(null), [colors, setColors] = useState(null), [lost, setLost] = useState(false);
  useEffect(() => { setColors([...box.current.children].map((e) => getComputedStyle(e).color)); }, []);
  useEffect(() => { setLost(false); }, [svg]);
  return (
    <figure className="cd-icon" hidden={lost}>
      <div ref={box}>{["light", "dark"].map((t, i) => <div key={t} data-theme={t}>{colors && SIZES.map((n) => <img key={n} src={`data:image/svg+xml,${encodeURIComponent(svg(colors[i]))}`} width={n} height={n} alt={n === 96 ? `The drawing on a ${t} ground` : ""} onError={() => setLost(true)} />)}</div>)}</div>
      <figcaption className="tl-hint">{SIZES.join(", ")} pixels, on a light and a dark page.</figcaption>
    </figure>
  );
}

/** Before and after as bars: [name, before, after], in bytes. */
function Shrink({ list }) {
  const n = (x) => x.toLocaleString("en-US");
  return (
    <ul className="cd-shrink">
      {list.map(([name, a, b]) => { const saved = a ? Math.round(100 - (100 * b) / a) : 0; return (
        <li key={name}>
          <p><span>{name}</span><b>{saved > 0 ? `${saved}% smaller` : b > a ? `${n(b - a)} bytes more` : "the same size"}</b></p>
          <i aria-hidden style={{ "--part": a ? Math.min(1, b / a) : 0 }} />
          <small>{n(a)} bytes before, {n(b)} after</small>
        </li>
      ); })}
    </ul>
  );
}

const VIEWS = { Drag, Icon, Shrink, Commands, Ways, Clock, Bytes, Pieces, Checks, Token, Letters, Fits, Places, Table, Verdict, Keeps, Snippets, CodeBox: TextOut, Octets, BitRows, Weights };
export default function View({ what, ...props }) {
  const Shape = VIEWS[what];
  return <Shape {...props} />;
}

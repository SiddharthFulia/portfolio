// Regular expressions: a bench to try them on, and a shelf of common ones. The
// pattern runs in a worker that is stopped after a second and a half.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import { TextOut } from "../../parts/Answer";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { asker } from "./ask.js";
import { count, plural } from "./common.js";
import { PATTERNS } from "./regex-list.js";
import { explainRegex, regexMistake } from "./regex-read.js";
import "./code.css";

// letter, what it does, and the same for the small buttons of a phone
const FLAGS = [["g", "All matches, not only the first", "all"], ["i", "Capital and small letters are the same", "any case"], ["m", "^ and $ also fit at every line", "lines"], ["s", "The dot also takes line ends", "dot all"], ["u", "Full Unicode, for emojis and \\p{…}", "Unicode"], ["v", "Like u, and sets inside of [ ]", "sets"]];
const START = { pattern: "(?<user>[\\w.+-]+)@(?<host>[\\w-]+(?:\\.[\\w-]+)+)", flags: "g", text: "Write to ada@example.com or to tea.shop+orders@mail.example.org.\nNot an address: ada@example, @example.com\nOffice: hello@example.net", put: "$<user> at $<host>", tab: "list" };
const MOST = 200_000, SHOWN = 200;

export function Marked({ text, list }) {
  const out = [];
  let at = 0;
  list.forEach((m, i) => {
    if (m.from < at) return;
    if (m.from > at) out.push(text.slice(at, m.from));
    out.push(m.to > m.from ? <mark key={i} data-n={i % 2}>{text.slice(m.from, m.to)}</mark> : <i key={i} className="cd-here" />);
    at = m.to;
  });
  out.push(text.slice(at), "\n");
  return out;
}

function Tester({ work }) {
  const { pattern, flags, text, put, tab } = work.state;
  const [out, setOut] = useState({ list: [], count: 0 });
  const [busy, setBusy] = useState(false);
  const ask = useRef(null);
  useEffect(() => { // /tools/regex-tester?pattern=…&flags=…&text=…
    const asked = new URLSearchParams(window.location.search);
    if (asked.has("pattern")) { work.set({ pattern: asked.get("pattern").slice(0, 2000), flags: (asked.get("flags") ?? "").replace(/[^gimsuv]/g, ""), ...(asked.has("text") ? { text: asked.get("text").slice(0, 5000) } : {}) }); window.history.replaceState(window.history.state, "", window.location.pathname); }
    ask.current = asker(() => new Worker(new URL("./regex.worker.js", import.meta.url), { type: "module" }));
    return () => ask.current.close();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const wrong = useMemo(() => { try { new RegExp(pattern, flags); return null; } catch (e) { return regexMistake(e.message); } }, [pattern, flags]);
  const said = useMemo(() => { if (wrong || !pattern) return []; try { return explainRegex(pattern, flags); } catch { return []; } }, [pattern, flags, wrong]);
  useEffect(() => {
    if (wrong || !pattern || text.length > MOST) { setOut({ list: [], count: 0 }); return undefined; }
    let here = true;
    const t = setTimeout(async () => { setBusy(true); const r = await ask.current({ pattern, flags, text, put }); if (here) { setOut(r); setBusy(false); } }, 90);
    return () => { here = false; clearTimeout(t); };
  }, [pattern, flags, text, put, wrong]);

  const flip = (f) => { const on = flags.includes(f); let next = on ? flags.replace(f, "") : flags + f; if (!on && f === "u") next = next.replace("v", ""); if (!on && f === "v") next = next.replace("u", ""); work.set({ flags: [...next].sort().join("") }); };
  const list = out.list ?? [];
  const fits = out.late || wrong || !pattern ? null : out.count;
  const tabs = [["list", "Matches"], ["put", "Replace"], ["say", "Explain"]];
  return (
    <div className="cd-page">
      <div className="tl-panel">
        <div className="tl-panel-head">
          <label htmlFor="rx-pattern" className="tl-label">Pattern</label>
          <span className="tl-tools"><CopyButton text={`/${pattern}/${flags}`} label="Copy" aria-label="Copy the pattern" variant="subtle" /><CopyButton text={() => `${window.location.origin}/tools/regex-tester?${new URLSearchParams({ pattern, flags, text: text.slice(0, 500) })}`} label="Link" aria-label={`Copy a link with the pattern and ${text.length > 500 ? "the first 500 characters of the text" : "the text"}`} variant="subtle" /></span>
        </div>
        <div className="cd-rx" data-wrong={!!wrong || undefined}><span aria-hidden>/</span><textarea id="rx-pattern" className="tl-input" rows={1} value={pattern} spellCheck={false} autoCapitalize="off" autoComplete="off" onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} onChange={(e) => work.set({ pattern: e.target.value.replace(/[\r\n]+/g, "") })} aria-invalid={!!wrong} /><span aria-hidden>/{flags}</span></div>
        <ul className="cd-flags">{FLAGS.map(([f, what, short]) => <li key={f}><Button variant="bare" className="cd-flag" aria-pressed={flags.includes(f)} onClick={() => flip(f)}><b>{f}</b><span data-long>{what}</span><span data-short>{short}</span></Button></li>)}</ul>
        {wrong && <Note kind="error" className="mt-4">{wrong}</Note>}
        {out.late && !wrong && <Note kind="error" className="mt-4">This took longer than a second and a half and was stopped. Often a repeat inside of a repeat is the reason, such as (a+)+. Say more exactly what may come next.</Note>}
      </div>
      <div className="tl-bench">
        <div className="tl-panel">
          <div className="tl-panel-head"><label htmlFor="rx-text" className="tl-label">Text to search</label><span className="cd-count" role="status" data-none={fits === 0 || undefined} data-busy={busy || undefined}>{fits == null ? "" : fits === 0 ? "No match" : plural(fits, "match", "matches")}</span></div>
          <div className="cd-over"><pre aria-hidden><Marked text={text} list={list} /></pre><textarea id="rx-text" className="tl-input" value={text} spellCheck={false} onChange={(e) => work.set({ text: e.target.value })} /></div>
          {text.length > MOST && <Note className="mt-3">Up to 200,000 characters are searched here. This text has {count(text.length)}.</Note>}
          {out.count > list.length && list.length > 0 && <p className="tl-hint mt-2">The first {count(list.length)} matches are coloured, and replacing takes all of them.</p>}
        </div>
        <div className="tl-panel">
          <Fields fields={[{ id: "tab", label: "Show", type: "choice", options: tabs }]} values={work.state} onChange={(v) => work.set(v)} />
          {tab === "list" && (list.length ? (
            <ol className="cd-hits" tabIndex={0} aria-label="The matches">
              {list.slice(0, SHOWN).map((m, i) => (
                <li key={i} data-n={i % 2}>
                  <p><code>{text.slice(m.from, m.to) || "(empty)"}</code><small>{count(m.from)} to {count(m.to)}</small></p>
                  {m.groups.length > 0 && <dl>{m.groups.map((g, k) => <div key={k}><dt>{g.name ?? `Group ${k + 1}`}</dt><dd>{g.text == null ? <i>not used</i> : g.text === "" ? <i>empty</i> : <code>{g.text}</code>}</dd></div>)}</dl>}
                </li>
              ))}
              {out.count > SHOWN && <li className="tl-hint">The first {SHOWN} of {count(out.count)} are listed.</li>}
            </ol>
          ) : <p className="tl-nothing mx-auto my-8">{!pattern ? "Write a pattern above." : wrong ? "The pattern has a mistake." : out.late ? "Stopped before it was finished." : "Nothing in the text fits. The Explain view says what the pattern asks for."}</p>)}
          {tab === "put" && (
            <div className="mt-4 grid gap-4">
              <Fields fields={[{ id: "put", label: "Put this in its place", type: "text", hint: "$1 or $<name> for a group, $& for the whole match, $$ for a dollar sign." }]} values={work.state} onChange={(v) => work.set(v)} />
              {out.replaced != null && <TextOut text={out.replaced} label="After replacing" file="replaced.txt" mono />}
            </div>
          )}
          {tab === "say" && (said.length ? <ul className="cd-say">{said.map((r, i) => <li key={i} style={{ "--deep": r.deep }} data-kind={r.kind}>{r.code && <code>{r.code}</code>}<span>{r.what}{r.times && <small>{r.times}</small>}</span></li>)}</ul> : <p className="tl-nothing mx-auto my-8">Write a pattern that works, and every part of it is explained here.</p>)}
        </div>
      </div>
    </div>
  );
}
export const regexTester = { kind: "page", start: START, titleOf: (s) => `/${s.pattern}/${s.flags}`.slice(0, 60), Page: Tester };

function Library({ work }) {
  const { q } = work.state;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const fits = PATTERNS.filter(([name, re, , about, , , group]) => words.every((w) => `${name} ${about} ${group} ${re}`.toLowerCase().includes(w)));
  const groups = [...new Set(fits.map((p) => p[6]))];
  return (
    <div className="cd-page !gap-8">
      <div className="tl-panel"><Fields fields={[{ id: "q", label: "Search", type: "text", placeholder: "email, date, number, colour" }]} values={work.state} onChange={(v) => work.set(v)} /></div>
      {groups.map((g) => (
        <section key={g}>
          <h2 className="text-h3 mb-3">{g}</h2>
          <ul className="cd-cards">
            {fits.filter((p) => p[6] === g).map(([name, re, flags, about, good, bad]) => (
              <li key={name} className="tl-panel cd-rx-card">
                <h3 className="font-semibold">{name}</h3>
                <p className="text-ink-2">{about}</p>
                <pre className="cd-line" tabIndex={0} role="region" aria-label={`Pattern for ${name}`}><i>/</i>{re}<i>/{flags}</i></pre>
                <ul className="cd-fits">{good.map((t) => <li key={t}><Check size={16} aria-label="Fits" /><code>{t.replace(/\n/g, "↵").replace(/\t/g, "⇥")}</code></li>)}{bad.map((t) => <li key={t} data-no><X size={16} aria-label="Does not fit" /><code>{t.replace(/\n/g, "↵")}</code></li>)}</ul>
                <div className="tl-actions mt-auto"><CopyButton text={`/${re}/${flags}`} variant="secondary" aria-label={`Copy the pattern for ${name}`} /><Link className="tl-back" to={`/tools/regex-tester?${new URLSearchParams({ pattern: re, flags, text: [...good, ...bad].join("\n") })}`}>Try it<ArrowRight size={16} aria-hidden /><span className="sr-only">: {name}</span></Link></div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!fits.length && <p className="tl-nothing mx-auto my-8">None of these patterns is about that. The regex tester explains and tries your own.</p>}
    </div>
  );
}
export const commonRegexes = { kind: "page", start: { q: "" }, titleOf: (s) => s.q, Page: Library };

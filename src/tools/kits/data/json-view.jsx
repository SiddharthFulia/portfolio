// A JSON as a tree to walk through. Only the rows that can be seen are drawn,
// so a file of several megabytes stays quick.
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, ChevronUp, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { CopyButton, SaveButton } from "../../parts/actions";
import Source from "./Source";
import { openJson } from "./jobs.js";
import { writeTree } from "./json-text.js";
import { PATHS, childAt, countIn, findIn, isBox, openAll, openSome, pathOf, rowsOf, sizeOfNode } from "./json-tree.js";
import { count } from "./slow.js";
import useJob from "./useJob";

const SAMPLE = JSON.stringify({ order: 48213, paid: true, placed: "2024-05-27T09:41:00Z", customer: { name: "Mina Okafor", city: "Lagos", notes: null }, items: [{ sku: "TEA-012", title: "Green tea, loose", price: 12.5, amount: 2, tags: ["tea", "organic"] }, { sku: "CUP-003", title: "Stoneware cup", price: 18, amount: 1, tags: ["kitchen"] }], delivery: { by: "bike", "from-to": ["10:00", "14:00"], address: { street: "12 Palm Road", country: "NG" } } }, null, 2);

const kindOf = (raw) => (raw[0] === '"' ? "text" : raw === "null" ? "null" : /^[tf]/.test(raw) ? "yes" : "number");
const plain = (raw) => (raw[0] === '"' ? JSON.parse(raw) : raw);
const LINK = /^https?:\/\/[^\s"]+$/;

function Marked({ text, word }) {
  const at = word ? text.toLowerCase().indexOf(word) : -1;
  return at < 0 ? text : <>{text.slice(0, at)}<mark>{text.slice(at, at + word.length)}</mark>{text.slice(at + word.length)}</>;
}

const coarse = () => window.matchMedia("(pointer: coarse), (max-width: 639px)").matches;

function Tree({ tree, word, paths, setPaths }) {
  const box = useRef(null);
  const [row, setRowHeight] = useState(() => (coarse() ? 44 : 32));
  const [open, setOpen] = useState(() => openSome(tree));
  const [at, setAt] = useState({ node: tree, up: null, key: null });
  const [view, setView] = useState({ top: 0, tall: 520 });
  const [hit, setHit] = useState(0);
  const rows = useMemo(() => rowsOf(tree, open), [tree, open]);
  const found = useMemo(() => findIn(tree, word), [tree, word]);
  // a value such as true is the same string everywhere, so a row is known by its box and its name
  const here = rows.findIndex((r) => r.key === at.key && (r.up?.node ?? null) === at.up), now = rows[here];

  useLayoutEffect(() => {
    const el = box.current, see = () => { setRowHeight(coarse() ? 44 : 32); setView({ top: el.scrollTop, tall: el.clientHeight }); };
    see();
    const watch = new ResizeObserver(see);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const place = (r) => ({ node: r.node, key: r.key, up: r.up?.node ?? null });
  const reveal = (i) => { const el = box.current, y = i * row; if (y < el.scrollTop + row) el.scrollTop = Math.max(0, y - row * 2); else if (y > el.scrollTop + el.clientHeight - row * 2) el.scrollTop = y - el.clientHeight + row * 3; };
  const toggle = (node, on = !open.has(node)) => { const next = new Set(open); if (on) next.add(node); else next.delete(node); setOpen(next); return next; };
  const go = (k) => {
    if (!found.length) return;
    const n = (k + found.length) % found.length, f = found[n], next = new Set(open);
    for (let u = f.up; u; u = u.up) next.add(u.node);
    const list = rowsOf(tree, next), key = f.up ? childAt(f.up.node, f.i)[0] : null, up = f.up?.node ?? null;
    setOpen(next); setHit(n); setAt({ key, up, node: f.up ? childAt(f.up.node, f.i)[1] : tree });
    const i = list.findIndex((r) => r.key === key && (r.up?.node ?? null) === up);
    requestAnimationFrame(() => box.current && (box.current.scrollTop = Math.max(0, i * row - box.current.clientHeight / 3)));
  };
  const first = useRef(go);
  first.current = go;
  useEffect(() => { if (word && found.length) first.current(0); }, [word, found]);

  const keys = (e) => {
    if (!now) return;
    const to = { ArrowDown: here + 1, ArrowUp: here - 1, Home: 0, End: rows.length - 1, PageDown: here + 12, PageUp: here - 12 }[e.key];
    if (to !== undefined) { e.preventDefault(); const i = Math.min(rows.length - 1, Math.max(0, to)); setAt(place(rows[i])); reveal(i); return; }
    if (e.key === "ArrowRight" && isBox(now.node)) { e.preventDefault(); if (!open.has(now.node)) toggle(now.node, true); else if (rows[here + 1]) { setAt(place(rows[here + 1])); reveal(here + 1); } }
    if (e.key === "ArrowLeft") { e.preventDefault(); if (isBox(now.node) && open.has(now.node)) toggle(now.node, false); else if (now.up) { setAt(place(now.up)); reveal(rows.indexOf(now.up)); } }
    if ((e.key === "Enter" || e.key === " ") && isBox(now.node)) { e.preventDefault(); toggle(now.node); }
  };
  const from = Math.max(0, Math.floor(view.top / row) - 8), until = Math.min(rows.length, Math.ceil((view.top + view.tall) / row) + 8);
  const path = now ? PATHS.find(([k]) => k === paths)[2](pathOf(now)) : "";
  const value = now && (isBox(now.node) ? () => writeTree(now.node, "  ", true) : plain(now.node));
  return (
    <>
      <div className="dt-tree-bar">
        <span className="tl-hint" role="status">{word ? (found.length ? `${count(hit + 1)} of ${found.length >= 2000 ? "2,000 or more" : count(found.length)}` : "Not found") : `${count(rows.length, "row")} open`}</span>
        <span className="tl-tools">
          {word && <><Button variant="subtle" disabled={!found.length} onClick={() => go(hit - 1)} aria-label="Match before" icon={<ChevronUp size={18} aria-hidden />} /><Button variant="subtle" disabled={!found.length} onClick={() => go(hit + 1)} aria-label="Next match" icon={<ChevronDown size={18} aria-hidden />} /></>}
          <Button variant="subtle" onClick={() => { const all = openAll(tree); if (all) setOpen(all); else notice.info("There are too many rows to open all of them. Search instead, or open the parts you need."); }}>Open all</Button>
          <Button variant="subtle" onClick={() => { setOpen(new Set([tree])); setAt({ node: tree, up: null, key: null }); box.current.scrollTop = 0; }}>Close all</Button>
        </span>
      </div>
      <div ref={box} className="dt-tree" role="tree" aria-label="JSON" tabIndex={0} aria-activedescendant={now && here >= from && here < until ? `dt-row-${here}` : undefined} onKeyDown={keys} onScroll={(e) => setView({ top: e.currentTarget.scrollTop, tall: e.currentTarget.clientHeight })} style={{ "--row": `${row}px` }}>
        <div style={{ height: rows.length * row }}><div style={{ transform: `translateY(${from * row}px)` }}>
          {rows.slice(from, until).map((r, k) => {
            const i = from + k, big = isBox(r.node), n = big ? sizeOfNode(r.node) : 0, isOpen = big && open.has(r.node), text = big ? "" : plain(r.node);
            return (
              <div key={i} id={`dt-row-${i}`} role="treeitem" aria-level={r.depth + 1} aria-expanded={big && n ? isOpen : undefined} aria-selected={i === here} className="dt-tree-row" style={{ "--deep": Math.min(r.depth, 40) }} onClick={() => { setAt(place(r)); if (big && n) toggle(r.node); }}>
                <span className="dt-tree-in" aria-hidden>{big && n > 0 && <ChevronRight size={15} />}</span>
                {r.key !== null && <span className="dt-tree-key" data-index={typeof r.key === "number" || undefined}><Marked text={String(r.key)} word={typeof r.key === "number" ? "" : word} /></span>}
                {big ? <span className="dt-tree-box">{r.node.o ? "{" : "["}<i>{n === 0 ? "" : r.node.o ? count(n, "entry", "entries") : count(n, "item")}</i>{r.node.o ? "}" : "]"}</span>
                  : LINK.test(text) ? <a href={text} target="_blank" rel="noopener noreferrer nofollow" data-kind="text" onClick={(e) => e.stopPropagation()}><Marked text={text} word={word} /></a>
                  : <span className="dt-tree-value" data-kind={kindOf(r.node)}><Marked text={text === "" ? "empty text" : text.slice(0, 400)} word={word} /></span>}
              </div>
            );
          })}
        </div></div>
      </div>
      {now && (
        <div className="dt-here">
          <div className="dt-here-path"><code>{path || "(the whole)"}</code></div>
          <div className="tl-actions">
            <select className="tl-input tl-select !w-auto" aria-label="Write the path for" value={paths} onChange={(e) => setPaths(e.target.value)}>{PATHS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <CopyButton text={path} label="Copy the path" /><CopyButton text={value === "" ? '""' : value} label={isBox(now.node) ? "Copy this part" : "Copy the value"} />{isBox(now.node) && now.up && <SaveButton variant="ghost" label="Save this part" blob={() => new Blob([value()], { type: "application/json" })} name={`${String(now.key).replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 40) || "part"}.json`} />}</div>
        </div>
      )}
    </>
  );
}

export const jsonViewer = {
  kind: "page", start: { input: SAMPLE, name: "", paths: "js" }, titleOf: (s) => s.name || s.input.trim().slice(0, 60).replace(/\s+/g, " "),
  Page: function Viewer({ tool, work }) {
    const { input, paths } = work.state, { answer, error } = useJob(openJson, input);
    const [word, setWord] = useState("");
    const late = useDeferredValue(word.trim().toLowerCase());
    const facts = useMemo(() => { if (!answer) return null; const c = countIn(answer.tree); return `${[[c.objects, "object"], [c.lists, "list"], [c.texts, "text"], [c.numbers, "number"]].filter(([n]) => n).map(([n, w]) => count(n, w)).join(", ")}, ${count(c.deep, "level")} deep`; }, [answer]);
    return (
      <div className="tl-bench">
        <Source tool={tool} work={work} sample={SAMPLE} title="Open a JSON file" accept=".json,.geojson,.har,.webmanifest,.map,.ipynb,.txt,application/json,text/*" input={{ label: "The JSON as text", mono: true }}
          facts={facts} error={error} empty="There is nothing to show yet. Open a file or paste some JSON." onNew={() => setWord("")}
          help={<p className="tl-hint">The <Link to="/tools/json-repair" className="underline underline-offset-4">JSON repair</Link> mends most of such mistakes.</p>} />
        {answer && (
          <section className="tl-panel" aria-label="Tree">
            <label className="dt-search"><Search size={18} aria-hidden /><input className="tl-input" value={word} placeholder="Search names and values" aria-label="Search names and values" onChange={(e) => setWord(e.target.value)} />{word && <Button variant="bare" onClick={() => setWord("")} aria-label="Clear the search"><X size={18} aria-hidden /></Button>}</label>
            <Tree key={input} tree={answer.tree} word={late} paths={paths} setPaths={(p) => work.set({ paths: p })} />
          </section>
        )}
      </div>
    );
  },
};

// What some PDF tools show of their result beside the file itself: the words
// that were found, the poster as it will hang, a Word document as it will look.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, LockKeyhole, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, SaveButton } from "../../parts/actions";
import { toCsv } from "../../parts/Answer";
import Note, { saying } from "../../parts/Note";
import { PdfPage } from "../../parts/PdfPages";
import usePdf from "../../parts/usePdf";
import { findOn, lettersOf } from "./find";
import "./pdf.css";

/* ── Search: every place with the word in it, and its page ─── */
const FIRST = 200;
function Found({ hits, files, pattern, more, csv }) {
  const [at, setAt] = useState(0), [most, setMost] = useState(FIRST), hit = hits[Math.min(at, hits.length - 1)], file = files[hit.file];
  const { pdf, sizes, error } = usePdf(file), [marks, setMarks] = useState({}), look = useRef(null);
  const groups = useMemo(() => hits.slice(0, most).reduce((all, h, i) => { const g = all.at(-1); if (g && g.file === h.file && g.page === h.page) g.list.push([h, i]); else all.push({ file: h.file, page: h.page, list: [[h, i]] }); return all; }, []), [hits, most]);
  useEffect(() => setAt(0), [hits]);
  useEffect(() => {
    if (!pdf) return undefined;
    let here = true;
    setMarks({});
    if (hit.page > pdf.numPages) return undefined;
    lettersOf(pdf, hit.page - 1).then((p) => here && setMarks({ boxes: findOn(p, pattern).flat(), W: p.W, H: p.H })).catch(() => {});
    return () => { here = false; };
  }, [pdf, hit.file, hit.page, pattern]);
  const choose = (i) => { setAt(i); const box = look.current?.getBoundingClientRect(); if (box && (box.top < 0 || box.top > innerHeight * 0.6)) look.current.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  return (
    <div className="pf-found">
      <div className="pf-found-in">
        <figure ref={look} className="pf-found-page">
          {error ? <Note kind="error">{saying(error)}</Note> : (
            <span className="pf-found-sheet">
              <PdfPage key={`${hit.file}-${hit.page}`} pdf={pdf && hit.page <= pdf.numPages ? pdf : null} at={hit.page - 1} shape={sizes ? sizes.width / sizes.height : undefined} label={`Page ${hit.page} of ${file.name}`} />
              {marks.boxes?.map((b, i) => <i key={i} style={{ left: `${(100 * b.x) / marks.W}%`, top: `${(100 * b.y) / marks.H}%`, width: `${(100 * b.w) / marks.W}%`, height: `${(100 * b.h) / marks.H}%` }} />)}
            </span>
          )}
          <figcaption className="tl-hint">{files.length > 1 ? `${file.name}, page ${hit.page}` : `Page ${hit.page}`}</figcaption>
        </figure>
        <div className="pf-found-list" tabIndex={-1}>
          {groups.map((g, k) => (
            <section key={`${g.file}-${g.page}-${k}`} aria-label={`${files[g.file].name}, page ${g.page}`}>
              <p className="tl-label"><span className="min-w-0">{files.length > 1 && groups[k - 1]?.file !== g.file ? files[g.file].name : ""}</span><b>Page {g.page}</b></p>
              {g.list.map(([h, i]) => <Button variant="bare" key={i} aria-pressed={i === at} onClick={() => choose(i)}>{h.before}<mark>{h.word}</mark>{h.after}</Button>)}
            </section>
          ))}
          {hits.length > most && <Button variant="secondary" onClick={() => setMost(most + FIRST)}>Show more</Button>}
        </div>
      </div>
      <div className="tl-actions"><CopyButton text={() => toCsv(csv[0], csv.slice(1))} label="Copy the list" /><SaveButton variant="ghost" label="CSV" blob={() => new Blob([toCsv(csv[0], csv.slice(1))], { type: "text/csv" })} name="found.csv" /></div>
      {more > 0 && <p className="tl-hint">The list has the first {hits.length.toLocaleString("en-US")} places, there are {more.toLocaleString("en-US")} more.</p>}
    </div>
  );
}
export const foundView = (props) => <Found {...props} />;

/* ── A Word document as it will look ───────────────────────── */
const Runs = ({ runs }) => runs.map((r, i) => <span key={i} style={{ fontWeight: r.bold ? 700 : undefined, fontStyle: r.italic ? "italic" : undefined }}>{r.text}</span>);
function Doc({ blocks }) {
  const [most, setMost] = useState(80);
  return (
    <div className="pf-doc" tabIndex={0} role="region" aria-label="The Word document">
      {blocks.slice(0, most).map((b, i) => (b.kind === "table"
        ? <table key={i}><tbody>{b.rows.map((r, k) => <tr key={k}>{r.map((t, c) => <td key={c} data-right={b.right[c] || undefined}>{t}</td>)}</tr>)}</tbody></table>
        : <p key={i} data-kind={b.kind} data-level={b.level || undefined}>{b.mark && <i>{b.kind === "li" ? "\u2022" : b.mark}</i>}<span><Runs runs={b.runs} /></span></p>))}
      {blocks.length > most && <Button variant="secondary" onClick={() => setMost(most + 200)}>Show more</Button>}
    </div>
  );
}
export const docView = (props) => <Doc {...props} />;

/* ── A locked file: what somebody without the password gets ── */
function Locked({ file, checks }) {
  const { pdf, sizes } = usePdf(file);
  return (
    <div className="pf-locked">
      <span className="pf-locked-page" aria-hidden><PdfPage pdf={pdf} at={0} shape={sizes ? sizes.width / sizes.height : undefined} /><b><LockKeyhole size={26} /></b></span>
      <ul>{checks.map(([yes, text]) => <li key={text} data-no={!yes || undefined}>{yes ? <Check size={18} aria-hidden /> : <X size={18} aria-hidden />}{text}</li>)}</ul>
    </div>
  );
}
export const lockedView = (props) => <Locked {...props} />;

/* ── What was taken out ─────────────────────────────────────── */
export const goneView = ({ rows }) => (
  <dl className="pf-gone" aria-label="Removed">{rows.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v ? <del>{v}</del> : null}<span className={v ? "sr-only" : undefined}> removed</span></dd></div>)}</dl>
);

/* ── The poster as it will hang ─────────────────────────────── */
function Poster({ file, page, cols, rows, w, h, over, W, H }) {
  const { pdf, sizes } = usePdf(file), all = [cols * w - (cols - 1) * over, rows * h - (rows - 1) * over], pc = (n, of) => `${(100 * n) / of}%`;
  return (
    <figure className="pf-poster">
      <div style={{ aspectRatio: `${all[0]} / ${all[1]}`, "--ratio": all[0] / all[1] }} role="img" aria-label={`${cols} sheets side by side, ${rows} below each other`}>
        <span style={{ width: pc(W, all[0]), height: pc(H, all[1]) }}>{pdf && page < pdf.numPages && <PdfPage pdf={pdf} at={page} shape={sizes ? sizes.width / sizes.height : W / H} />}</span>
        {Array.from({ length: rows * cols }, (_, i) => { const c = i % cols, r = Math.floor(i / cols); return <i key={i} style={{ left: pc(c * (w - over), all[0]), top: pc(r * (h - over), all[1]), width: pc(w, all[0]), height: pc(h, all[1]) }}><b>{i + 1}</b></i>; })}
      </div>
      <figcaption className="tl-hint">{over > 0 ? "The poster glued together. Where two frames cross each other the sheets overlap." : "The poster with its sheets side by side."}</figcaption>
    </figure>
  );
}
export const posterView = (props) => <Poster {...props} />;

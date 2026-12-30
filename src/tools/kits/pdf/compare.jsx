// Two PDFs laid on each other: what is only in the first one shows red, what is
// only in the second one blue. The words are compared as well.
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../../../components/ui";
import Note, { saying } from "../../parts/Note";
import { readPdf } from "../../parts/pdf";
import { canvas } from "../../parts/pictures";
import { problem } from "../../problem";
import { linesOf } from "./lines";
import { count, small } from "./marks";
import { drawPage } from "./raster";
import "./pdf.css";

const OLD = [208, 36, 48], NEW = [20, 92, 214];

/** Compares two pictures (or null) of pages. A shift of one pixel is not a difference. Gives { canvas, changed: 0…1 }. */
export function compareSheets(a, b) {
  const w = Math.max(a?.width ?? 0, b?.width ?? 0), h = Math.max(a?.height ?? 0, b?.height ?? 0), out = canvas(w, h), x = out.getContext("2d", { willReadFrequently: true });
  const grey = (c) => { x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h); if (c) x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h * 3); for (let i = 0, p = 0; i < g.length; i += 3, p += 4) { g[i] = d[p]; g[i + 1] = d[p + 1]; g[i + 2] = d[p + 2]; } return g; };
  const A = grey(a), B = grey(b), image = x.createImageData(w, h), d = image.data;
  const far = (P, i, Q, k) => Math.abs(P[i] - Q[k]) + Math.abs(P[i + 1] - Q[k + 1]) + Math.abs(P[i + 2] - Q[k + 2]) > 110;
  const lost = (P, Q, X, Y, i) => { for (let v = Math.max(0, Y - 1); v <= Math.min(h - 1, Y + 1); v++) for (let u = Math.max(0, X - 1); u <= Math.min(w - 1, X + 1); u++) if (!far(P, i, Q, (v * w + u) * 3)) return false; return true; };
  let changed = 0;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const n = Y * w + X, i = n * 3, p = n * 4, differs = far(A, i, B, i), gone = differs && lost(A, B, X, Y, i), came = differs && lost(B, A, X, Y, i);
    const la = A[i] + A[i + 1] + A[i + 2], lb = B[i] + B[i + 1] + B[i + 2];
    d[p + 3] = 255;
    if (gone || came) { changed += 1; const c = la <= lb ? OLD : NEW; [d[p], d[p + 1], d[p + 2]] = c; } else { const v = 255 - (255 - Math.min(la, lb) / 3) * 0.42; d[p] = d[p + 1] = d[p + 2] = v; }
  }
  x.putImageData(image, 0, 0);
  return { canvas: out, changed: w * h ? changed / (w * h) : 0 };
}

/** Words that went and words that came, by the shortest way from one text to the other. */
export function wordChanges(a, b) {
  let s = 0, e = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s += 1;
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e += 1;
  const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e);
  if (A.length * B.length > 9e6) return { gone: A, came: B };
  const w = B.length + 1, t = new Uint16Array((A.length + 1) * w);
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) t[i * w + j] = A[i] === B[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
  const gone = [], came = [];
  let i = 0, j = 0;
  while (i < A.length || j < B.length) if (i < A.length && j < B.length && A[i] === B[j]) { i += 1; j += 1; } else if (j >= B.length || (i < A.length && t[(i + 1) * w + j] >= t[i * w + j + 1])) gone.push(A[i++]); else came.push(B[j++]);
  return { gone, came };
}

const wordsOn = async (pdf, i) => (i < pdf.numPages ? (await linesOf(pdf, i)).flatMap((l) => l.text.split(" ")) : []);
const sheet = (pdf, i, scale) => (i < pdf.numPages ? drawPage(pdf, i, { scale }) : null);

function Stage({ files, values, set, answer }) {
  const [a, b] = files, [pdfs, setPdfs] = useState(null), [error, setError] = useState(null), [at, setAt] = useState(0), [busy, setBusy] = useState(true), out = useRef(null), view = values.view ?? "both";
  useEffect(() => {
    setPdfs(null); setError(null); setAt(0);
    if (!a || !b) return undefined;
    let here = true; const open = [readPdf(a), readPdf(b)];
    Promise.all(open).then((l) => here && setPdfs(l)).catch((e) => here && setError(e));
    return () => { here = false; open.forEach((o) => o.then((p) => p.destroy()).catch(() => {})); };
  }, [a, b]);
  const pages = answer?.differs?.map((d) => d.page) ?? [], here = answer?.differs?.find((d) => d.page === at + 1);
  // the first page that differs is the one to see, unless somebody has turned the pages already
  const first = pages[0], moved = useRef(false), go = (i) => { moved.current = true; setAt(i); };
  useEffect(() => { moved.current = false; }, [a, b]);
  useEffect(() => { if (first && !moved.current) setAt(first - 1); }, [first]);
  const n = pdfs ? Math.max(...pdfs.map((p) => p.numPages)) : 0;
  useEffect(() => {
    if (!pdfs) return undefined;
    let here = true; setBusy(true);
    (async () => {
      const one = await pdfs[0].getPage(1), k = Math.min(2, 1400 / one.getViewport({ scale: 1 }).width), [x, y] = [await sheet(pdfs[0], at, k), await sheet(pdfs[1], at, k)];
      if (!here) return;
      const c = view === "both" ? compareSheets(x, y).canvas : (view === "first" ? x : y) ?? canvas(4, 5), to = out.current;
      if (!to) return;
      to.width = c.width; to.height = c.height; to.getContext("2d").drawImage(c, 0, 0); setBusy(false);
    })().catch((e) => here && setError(e));
    return () => { here = false; };
  }, [pdfs, at, view]);
  if (error) return <Note kind="error">{saying(error)}</Note>;
  if (!b) return <p className="tl-nothing">Add the second PDF. The first one is the old version, the second one the new.</p>;
  return (
    <div className="pf-board">
      <div className="pf-tools" role="group" aria-label="Show">
        {[["both", "Differences"], ["first", "First"], ["second", "Second"]].map(([id, label]) => <Button key={id} variant="secondary" aria-pressed={view === id} data-on={view === id || undefined} onClick={() => set({ view: id })}>{label}</Button>)}
        {view === "both" && <span className="pf-legend"><i style={{ "--c": `rgb(${OLD})` }} />only in the first<i style={{ "--c": `rgb(${NEW})` }} />only in the second</span>}
      </div>
      <div className="pf-view"><canvas ref={out} className="pf-both" data-busy={busy || undefined} role="img" aria-label={`Page ${at + 1}, ${view === "both" ? "both versions on each other" : `the ${view} file`}`} /></div>
      <div className="pf-pager"><span className="pf-group">
        <Button variant="subtle" disabled={!at} onClick={() => go(at - 1)} aria-label="Page before" icon={<ChevronLeft size={19} aria-hidden />} />
        <span className="tabular-nums" aria-live="polite">Page {at + 1} of {n || 1}</span>
        <Button variant="subtle" disabled={at >= n - 1} onClick={() => go(at + 1)} aria-label="Next page" icon={<ChevronRight size={19} aria-hidden />} />
      </span></div>
      {pages.length > 0 && n > 1 && <div className="pf-jump"><span className="tl-hint">Different:</span>{pages.slice(0, 60).map((p) => <Button key={p} variant="subtle" aria-current={p === at + 1 || undefined} onClick={() => go(p - 1)}>Page {p}</Button>)}</div>}
      {[["Words taken out on this page", here?.gone, OLD], ["Words added", here?.came, NEW]].map(([label, list, c]) => list?.length > 0 && <div key={label}><p className="tl-label">{label}</p><p className="pf-words-list" style={{ "--c": `rgb(${c})` }}>{list.slice(0, 200).join(" ")}{list.length > 200 ? ` and ${list.length - 200} more` : ""}</p></div>)}
    </div>
  );
}

export const comparePdfs = {
  kind: "files", saving: false, auto: small, accept: ".pdf,application/pdf", many: true, order: true, least: 2, short: "Add the second PDF.", title: "Drop two PDFs here", verb: "Compare", Stage,
  async run(files, _, { progress, signal }) {
    if (files.length > 2) problem("Two files can be compared at a time. Take the others away.");
    const [a, b] = [await readPdf(files[0]), await readPdf(files[1])], differs = [];
    try {
      const n = Math.max(a.numPages, b.numPages);
      for (let i = 0; i < n; i++) {
        if (signal.aborted) return null;
        const [x, y] = [await sheet(a, i, 1.25), await sheet(b, i, 1.25)], { changed, canvas: c } = compareSheets(x, y), { gone, came } = wordChanges(await wordsOn(a, i), await wordsOn(b, i));
        for (const o of [x, y, c]) if (o) o.width = o.height = 1;
        if (changed || gone.length || came.length || !x || !y) differs.push({ page: i + 1, how: !x ? "only in the second" : !y ? "only in the first" : gone.length || came.length ? `${gone.length + came.length} ${gone.length + came.length === 1 ? "word" : "words"}` : "only how it looks", gone, came });
        progress((i + 1) / n);
      }
      return {
        big: { label: "Pages that differ", value: differs.length ? `${differs.length} of ${n}` : "none", note: differs.length ? undefined : `${count(n)}, the same in both files` },
        differs,
        rows: differs.slice(0, 100).map((d) => [`Page ${d.page}`, d.how]),
        note: a.numPages !== b.numPages ? `The first file has ${count(a.numPages)}, the second ${b.numPages}. Page 1 is compared with page 1 and so on, so after an added page everything differs.` : undefined,
      };
    } finally { a.destroy(); b.destroy(); }
  },
};

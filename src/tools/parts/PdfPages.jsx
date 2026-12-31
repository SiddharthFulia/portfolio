// The pages of a PDF as pictures: drawn when they come into view, one of them
// large when it is tapped. Every tool that gives back a PDF shows it with this.
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "../../components/ui";
import Note, { saying } from "./Note";
import usePdf from "./usePdf";

/** One page, as wide as its place. `shape` is width / height until its own is known; `forms` leaves out the fields, for a page that has real ones on top. */
export function PdfPage({ pdf, at, shape = 0.707, turn = 0, onSize, label, className = "", forms = false }) {
  const box = useRef(null), out = useRef(null);
  const [ratio, setRatio] = useState(null);
  const [near, setNear] = useState(false);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "500px" });
    const sized = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    seen.observe(box.current); sized.observe(box.current);
    return () => { seen.disconnect(); sized.disconnect(); };
  }, []);
  useEffect(() => {
    if (!near || !width || !pdf) return undefined;
    let task, here = true;
    (async () => {
      try {
        const page = await pdf.getPage(at + 1), one = page.getViewport({ scale: 1 });
        if (!here) return;
        setRatio(one.width / one.height);
        onSize?.(one.width, one.height);
        const k = Math.min(devicePixelRatio || 1, 2), view = page.getViewport({ scale: Math.min((width * k) / one.width, Math.sqrt(12e6 / (one.width * one.height))) });
        const next = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(view.width)), height: Math.max(1, Math.round(view.height)) });
        task = page.render({ canvas: next, viewport: view, background: "#ffffff", annotationMode: forms ? 2 : 1 });
        await task.promise;
        const c = out.current;
        if (!here || !c) return;
        c.width = next.width; c.height = next.height; c.getContext("2d").drawImage(next, 0, 0);
        c.dataset.ready = "";
      } catch (e) { if (here && !/cancel|destroy|terminated/i.test(`${e.name} ${e.message}`)) console.warn(e); }
    })();
    return () => { here = false; task?.cancel(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdf, at, near, width, forms]);
  return (
    <span ref={box} className={`tl-pdf-page ${className}`} data-side={turn % 180 ? true : undefined} style={{ aspectRatio: ratio ?? shape, "--ratio": ratio ?? shape, "--turn": `${turn}deg` }}>
      <canvas ref={out} role="img" aria-label={label ?? `Page ${at + 1}`} />
    </span>
  );
}

export default function PdfPages({ blob, most = 300, large = false }) {
  const { pdf, sizes, error, busy } = usePdf(blob);
  const [big, setBig] = useState(large ? 0 : null);
  const n = pdf?.numPages ?? 0;
  if (error) return <Note kind="error">{saying(error)}</Note>;
  if (!pdf) return <span className="tl-pdf-page mx-auto w-full max-w-sm" style={{ aspectRatio: 0.707 }} role="status" aria-label="Loading the pages" />;
  const shape = sizes.width / sizes.height, at = big == null ? null : Math.min(big, n - 1);
  if (n === 1) return <div className="tl-pdf" data-one data-stale={busy || undefined}><PdfPage pdf={pdf} at={0} shape={shape} /></div>;
  return (
    <div className="tl-pdf" data-stale={busy || undefined}>
      {at != null && (
        <div className="tl-pdf-big">
          <PdfPage key={at} pdf={pdf} at={at} shape={shape} />
          <div className="tl-actions justify-center">
            <Button variant="subtle" disabled={!at} onClick={() => setBig(at - 1)} aria-label="Page before" icon={<ChevronLeft size={18} aria-hidden />} />
            <span className="tabular-nums">Page {at + 1} of {n}</span>
            <Button variant="subtle" disabled={at === n - 1} onClick={() => setBig(at + 1)} aria-label="Next page" icon={<ChevronRight size={18} aria-hidden />} />
            <Button variant="subtle" onClick={() => setBig(null)} aria-label="Back to all pages" icon={<X size={18} aria-hidden />} />
          </div>
        </div>
      )}
      <ul className="tl-pdf-grid">
        {Array.from({ length: Math.min(n, most) }, (_, i) => <li key={i}><Button variant="bare" aria-label={`Show page ${i + 1} large`} aria-current={i === at || undefined} onClick={() => setBig(i === at ? null : i)}><PdfPage pdf={pdf} at={i} shape={shape} /><span>{i + 1}</span></Button></li>)}
      </ul>
      {n > most && <p className="tl-hint mt-3">The first {most} of {n} pages are shown. The file has all of them.</p>}
    </div>
  );
}

/** Only the first page, small, for a list of many files. */
export function PdfCover({ blob }) {
  const box = useRef(null);
  const [near, setNear] = useState(false);
  const { pdf, sizes } = usePdf(near ? blob : null);
  useEffect(() => { const seen = new IntersectionObserver((entries) => setNear(entries.at(-1).isIntersecting), { rootMargin: "200px" }); seen.observe(box.current); return () => seen.disconnect(); }, []);
  return <span ref={box} className="tl-pdf-cover">{pdf && <PdfPage pdf={pdf} at={0} shape={sizes.width / sizes.height} label="First page" />}</span>;
}

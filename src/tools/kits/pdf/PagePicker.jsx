// The pages of the opened PDF beside the settings of a tool. Tapping one chooses
// it; the chosen ones are kept as text ("1-3, 5"), which can be typed as well.
//
//   Stage: picker({ hint: "Tap the pages to delete.", look: (values, i, chosen, n) => ({ tone: "gone" }) })
//
// look says how page i is shown: { tone: "keep" | "gone" | "dim", turn: 90, tag: "Part 2", hue: 0…4, cut: true }
import { useMemo, useRef } from "react";
import { Button } from "../../../components/ui";
import Note, { saying } from "../../parts/Note";
import { PdfPage } from "../../parts/PdfPages";
import { pagesOf, pagesText } from "../../parts/pdf";
import usePdf from "../../parts/usePdf";
import "./pdf.css";

export const chosenIn = (text, n) => { try { return text?.trim() ? new Set(pagesOf(text, n)) : new Set(); } catch { return new Set(); } };

export default function PagePicker({ files, values, set, look, hint, tap, quick = true }) {
  const { pdf, sizes, error } = usePdf(files[0]);
  const last = useRef(0);
  const n = pdf?.numPages ?? 0, chosen = useMemo(() => chosenIn(values.pages, n), [values.pages, n]);
  if (error) return <Note kind="error">{saying(error)}</Note>;
  const choose = (list) => set({ pages: pagesText(list), ...(tap?.also ?? {}) });
  const press = (i, e) => {
    if (tap?.on) { set(tap.on(values, i, n)); return; }
    const next = new Set(chosen);
    if (e.shiftKey) { const [a, b] = [Math.min(last.current, i), Math.max(last.current, i)]; for (let k = a; k <= b; k++) next.add(k); } else if (next.has(i)) next.delete(i); else next.add(i);
    last.current = i;
    choose([...next]);
  };
  const all = Array.from({ length: n }, (_, i) => i);
  return (
    <>
      <div className="pf-head">
        <p className="tl-hint">{hint}</p>
        {quick && n > 1 && !tap?.on && (
          <div className="tl-tools">
            {[["All", all], ["Odd", all.filter((i) => i % 2 === 0)], ["Even", all.filter((i) => i % 2)], ["None", []]].map(([name, list]) => <Button key={name} variant="subtle" onClick={() => choose(list)} aria-label={name === "None" ? "Choose no page" : `Choose ${name.toLowerCase()} pages`}>{name}</Button>)}
          </div>
        )}
      </div>
      <ul className="pf-grid">
        {!pdf && [0, 1, 2].map((i) => <li key={i}><span className="pf-cell"><span className="tl-pdf-page" style={{ aspectRatio: 0.707, "--ratio": 0.707 }} /></span></li>)}
        {all.map((i) => {
          const { tone, turn = 0, tag, hue, cut } = look?.(values, i, chosen, n) ?? {};
          return (
            <li key={i} data-cut={cut || undefined}>
              <Button variant="bare" aria-pressed={tap?.on ? undefined : chosen.has(i)} aria-label={`Page ${i + 1}${tag ? `, ${tag}` : ""}`} data-tone={tone} data-hue={hue} onClick={(e) => press(i, e)}>
                <span className="pf-cell"><PdfPage pdf={pdf} at={i} shape={sizes.width / sizes.height} turn={turn} /></span>
                <span className="pf-num">{i + 1}{tag && <b>{tag}</b>}</span>
              </Button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
export const picker = (options) => function Stage(props) { return <PagePicker {...props} {...options} />; };

// A calculator or a generator: fields on one side, the answer on the other.
//
//   export const tip = {
//     kind: "form",
//     fields: [{ id: "bill", label: "Bill", type: "number", default: "80" }, …],
//     compute: (values, turn) => ({ big: { label: "Each pays", value: "$ 24.00" }, rows: […], chart: {…} }),
//     again: "Another one",     // a button that runs it again, for random things; `turn` counts
//   }
//
// `big.brief` is the value in one line, for the bar at the bottom of a phone.
// compute may be async. Throw problem("…") while something is missing or wrong.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, CircleAlert, RefreshCw, RotateCcw } from "lucide-react";
import { Button } from "../../components/ui";
import Answer from "./Answer";
import Fields from "./Fields";
import Note, { saying } from "./Note";
import { startState } from "./values";

const SHOWING = 130; // this much of the answer is its label and its number
/** On a small screen the answer is below the fields. Until it comes into view it stands in one line at the bottom, above the keyboard. */
function Glance({ panel, big, error }) {
  const [below, setBelow] = useState(false), [keys, setKeys] = useState(0);
  useEffect(() => {
    const eye = window.visualViewport;
    let soon = 0;
    const look = () => {
      cancelAnimationFrame(soon);
      soon = requestAnimationFrame(() => {
        if (!panel.current) return;
        const bottom = eye ? eye.offsetTop + eye.height : window.innerHeight;
        setBelow(panel.current.getBoundingClientRect().top > bottom - SHOWING);
        // zoomed in with two fingers the page is larger than the screen, and that is no keyboard
        setKeys(eye && eye.scale < 1.05 ? Math.max(0, Math.round(window.innerHeight - bottom)) : 0);
      });
    };
    look();
    const size = new ResizeObserver(look);
    size.observe(document.body);
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    eye?.addEventListener("resize", look);
    eye?.addEventListener("scroll", look);
    return () => { cancelAnimationFrame(soon); size.disconnect(); window.removeEventListener("scroll", look); window.removeEventListener("resize", look); eye?.removeEventListener("resize", look); eye?.removeEventListener("scroll", look); };
  }, [panel]);
  if (!below || !(error || big)) return null;
  const go = () => { document.activeElement?.blur(); panel.current.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  // the answer below is read out when it changes, so this second copy stays silent and out of the tab order
  return createPortal(
    <Button variant="bare" aria-hidden tabIndex={-1} className="tl-glance" data-error={error ? true : undefined} style={{ "--keys": `${keys}px` }} onClick={go}>
      {error && <CircleAlert size={18} />}
      <span>{!error && big.label && <small>{big.label}</small>}<b>{error ?? big.brief ?? big.value}</b></span>
      {!error && <ArrowDown size={18} />}
    </Button>, document.body);
}

export default function FormTool({ def, tool, work }) {
  const { values } = work.state;
  const [turn, setTurn] = useState(0);
  const [out, setOut] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let here = true;
    (async () => {
      try { const r = await def.compute(values, turn); if (here) { setOut(typeof r === "string" ? { text: r } : r); setError(null); } } catch (e) { if (here) setError(e); }
    })();
    return () => { here = false; };
  }, [def, values, turn]);

  const start = startState(def.fields, tool.preset);
  const moved = def.fields?.some((f) => values[f.id] !== start.values[f.id]);
  const panel = useRef(null);
  const above = def.fields?.filter((f) => !f.under), under = def.fields?.filter((f) => f.under && !error) ?? [];
  const change = (v) => work.set({ values: v });
  return (
    <div className="tl-bench" data-form={def.fields?.length ? true : undefined}>
      {def.fields?.length > 0 && (
        <div className="tl-panel">
          <Fields fields={above} values={values} onChange={change} />
          {moved && <Button variant="subtle" className="mt-4 !min-h-[44px]" onClick={() => work.set(start)} icon={<RotateCcw size={15} aria-hidden />}>Reset</Button>}
        </div>
      )}
      <div className="tl-panel" ref={panel}>
        {error ? <Note kind="error">{saying(error)}</Note> : out && <Answer {...def.output} {...out} />}
        {def.again && !error && <Button variant="primary" className="mt-4 !min-h-[48px]" onClick={() => setTurn((n) => n + 1)} icon={<RefreshCw size={16} aria-hidden />}>{def.again}</Button>}
        {under.length > 0 && <Fields fields={under} values={values} onChange={change} />}
        {def.about && <p className="tl-hint mt-4">{def.about}</p>}
      </div>
      {def.fields?.length > 0 && <Glance panel={panel} big={out?.big} error={error && saying(error)} />}
    </div>
  );
}

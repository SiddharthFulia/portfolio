// The page behind the one link of a profile, made here and saved as one file.
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Button } from "../../../components/ui";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { CopyButton, SaveButton } from "../../parts/actions";
import { canvas } from "../../parts/pictures";
import { X } from "lucide-react";
import { Looks, usePicture } from "./board";
import { bioPage, linksIn } from "./biopage";
import { cover } from "./paint";
import "./social.css";

const fields = [
  { id: "name", label: "Name", type: "text", default: "Ada Moreira", wide: true },
  { id: "bio", label: "A few words", type: "area", rows: 2, default: "Boats, bread and bad weather.\nLisbon, mostly." },
  { id: "links", label: "Links, one on each line", type: "area", rows: 7, default: "My new book https://example.com/book\nBaking on open water, the course https://example.com/course\nElsewhere\nPhotos https://example.com/photos\nWrite to me hello@example.com", hint: "The words first, then the address. A line without an address becomes a heading." },
  { id: "shape", label: "Buttons", type: "choice", options: [["soft", "Soft"], ["round", "Round"], ["square", "Square"]], wide: true },
];
const OWN = [{ id: "back", label: "Background", type: "color" }, { id: "back2", label: "Running into", type: "color" }, { id: "ink", label: "Letters", type: "color" }, { id: "accent", label: "Second colour", type: "color" }];
const start = { ...Object.fromEntries(fields.map((f) => [f.id, f.default ?? f.options?.[0][0]])), look: "dusk", back: "#1c1b29", back2: "#4b2e6b", ink: "#ffffff", accent: "#f6b23c" };

function Page({ work }) {
  const v = work.state.values, set = (values) => work.set({ values: { ...v, ...values } }), late = useDeferredValue(v), { pic, error: bad } = usePicture(work.files[0], 1200), [face, setFace] = useState("");
  useEffect(() => { if (!pic) { setFace(""); return; } const c = canvas(256, 256); cover(c.getContext("2d"), pic, 0, 0, 256, 256, { x: 0.5, y: 0.35 }); setFace(c.toDataURL("image/jpeg", 0.88)); }, [pic]);
  const { html, error } = useMemo(() => { try { return { html: bioPage(late, face) }; } catch (e) { return { error: e }; } }, [late, face]);
  const [shown, setShown] = useState(html ?? "");
  // the preview waits for a pause, so that it does not begin again with every letter
  useEffect(() => { if (!html) return undefined; const id = setTimeout(() => setShown(html), 250); return () => clearTimeout(id); }, [html]);
  const n = useMemo(() => { try { return linksIn(late.links).filter((l) => l[1]).length; } catch { return 0; } }, [late.links]);
  return (
    <div className="tl-bench tx-maker" data-form>
      <div className="tl-panel">
        <Fields fields={fields} values={v} onChange={set} />
        {work.files[0] ? <p className="tl-label"><span className="min-w-0 truncate">{work.files[0].name}</span><Button variant="subtle" onClick={() => work.setFiles([])} icon={<X size={16} aria-hidden />}>Remove</Button></p> : <DropZone small accept="image/*" title="Your picture" note="It becomes round and part of the file." open={(f) => work.setFiles(f.slice(0, 1))} />}
        {bad && <Note kind="error">{saying(bad)}</Note>}
        <Looks value={v.look} own={v} set={(look) => set({ look })} />
        {v.look === "own" && <Fields fields={OWN} values={v} onChange={set} />}
      </div>
      <div className="tl-panel tx-stage">
        {error ? <Note kind="error">{saying(error)}</Note> : <div className="tx-phone"><iframe title="Your page on a phone" sandbox="" srcDoc={shown} /></div>}
        <div className="tl-actions tx-center"><SaveButton label="Download the page" blob={html ? () => new Blob([html], { type: "text/html" }) : null} name="index.html" /><CopyButton text={html ?? ""} label="Copy HTML" /></div>
        <p className="tl-hint tx-center-text">{n ? `${n} ${n === 1 ? "link" : "links"}, one file, no scripts and no counting of visitors. Put it on any web space and use its address in your profile.` : "Your page appears here."}</p>
      </div>
    </div>
  );
}
export const linkInBio = { kind: "page", many: false, start: { values: start }, Page, titleOf: (s) => s.values?.name };

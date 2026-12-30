// What the makers of this shelf share: choosing a picture, saving pages, and the
// page with settings on one side and the live drawing on the other.
import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import { FileDown, ImageDown, ImagePlus, PenTool, Printer, RotateCcw, X } from "lucide-react";
import { zipSync } from "fflate";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { saveBlob } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { decode, encode } from "../../parts/pictures.js";
import { startValues } from "../../parts/values.js";
import PaperView from "./PaperView";
import { toPdf, toPng, toSvg } from "./paperFiles.js";
import "./bz.css";

/** A picture as { src, w, h }, small enough to be kept with the rest of the work. */
export async function pictureFrom(file, edge = 700) {
  const pic = await decode(file), k = Math.min(1, edge / Math.max(pic.width, pic.height)), w = Math.round(pic.width * k), h = Math.round(pic.height * k);
  let blob = await encode(pic, { width: w, height: h, type: "image/png" });
  if (blob.size > 140_000) { const jpg = await encode(pic, { width: w, height: h, type: "image/jpeg", quality: 0.86 }); if (jpg.size < blob.size && !(await seeThrough(pic))) blob = jpg; }
  pic.close?.();
  const src = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  return { src, w, h };
}
async function seeThrough(pic) {
  const c = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }), x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(pic, 0, 0, 64, 64);
  return x.getImageData(0, 0, 64, 64).data.some((v, i) => i % 4 === 3 && v < 250);
}

/** Tab stops once at a group of choices, and the arrows go through it: onKeyDown for role="radiogroup". */
export function arrows(e) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], all = [...e.currentTarget.querySelectorAll("[role=radio]")], i = all.indexOf(document.activeElement);
  if (!step || i < 0) return;
  e.preventDefault();
  const next = all[(i + step + all.length) % all.length];
  next.focus(); next.click();
}

export function PictureField({ label, value, onChange, edge, hint }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const take = async (file) => {
    if (!file) return;
    setBusy(true);
    try { onChange(await pictureFrom(file, edge)); } catch (e) { notice.warning(saying(e)); }
    setBusy(false);
  };
  return (
    <div className="tl-field" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { if (e.dataTransfer.files[0]) { e.preventDefault(); e.stopPropagation(); take(e.dataTransfer.files[0]); } }}>
      <p className="tl-label">{label}</p>
      <div className="bz-picture">
        {value?.src && <img src={value.src} alt={`${label} as chosen`} />}
        <Button variant="secondary" loading={busy} onClick={() => input.current.click()} icon={<ImagePlus size={17} aria-hidden />}>{value?.src ? "Another" : "Choose a picture"}</Button>
        {value?.src && <Button variant="subtle" onClick={() => onChange(null)} icon={<X size={16} aria-hidden />} aria-label={`Remove: ${label}`} />}
      </div>
      {hint && <p className="tl-hint">{hint}</p>}
      <input ref={input} type="file" hidden accept="image/*" aria-label={label} tabIndex={-1} onChange={(e) => { take(e.target.files[0]); e.target.value = ""; }} />
    </div>
  );
}

const safe = (s) => s.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "page";

/** Download as PDF or picture, or open the PDF to print it. */
export function SavePages({ make, name, title, png = 3, print = true, svg, children }) {
  const [busy, setBusy] = useState("");
  const run = (kind, work) => async () => {
    setBusy(kind);
    try { await work(await make()); } catch (e) { if (e?.name !== "Problem") console.error(e); notice.error(saying(e)); }
    setBusy("");
  };
  const pdf = (pages) => toPdf(pages, { title: title ?? name });
  return (
    <div className="tl-actions">
      <Button variant="primary" className="!min-h-[48px] !px-5" loading={busy === "pdf"} onClick={run("pdf", async (p) => saveBlob(await pdf(p), `${safe(name)}.pdf`))} icon={<FileDown size={17} aria-hidden />}>PDF</Button>
      <Button variant="secondary" loading={busy === "png"} icon={<ImageDown size={17} aria-hidden />} onClick={run("png", async (p) => {
        if (p.length === 1) return saveBlob(await toPng(p[0], png), `${safe(name)}.png`);
        const files = {};
        for (const [i, page] of p.entries()) files[`${safe(name)}-${i + 1}.png`] = [new Uint8Array(await (await toPng(page, png)).arrayBuffer()), { level: 0 }];
        return saveBlob(new Blob([zipSync(files)], { type: "application/zip" }), `${safe(name)}.zip`);
      })}>Picture</Button>
      {svg && <Button variant="secondary" loading={busy === "svg"} icon={<PenTool size={17} aria-hidden />} onClick={run("svg", async (p) => saveBlob(new Blob([toSvg(p[0])], { type: "image/svg+xml" }), `${safe(name)}.svg`))}>SVG</Button>}
      {print && <Button variant="secondary" loading={busy === "print"} icon={<Printer size={17} aria-hidden />} onClick={run("print", async (p) => { const url = URL.createObjectURL(await pdf(p)); if (!window.open(url, "_blank")) notice.info("The browser did not open a new tab. Use the PDF button and print from there."); setTimeout(() => URL.revokeObjectURL(url), 120_000); })}>Print</Button>}
      {children}
    </div>
  );
}

/**
 * A tool with settings and a live page:
 *   maker({ fields, pictures: [{ id, label, hint }], draw: (values, state) => pages, name: (values) => "business-card", about, Extra })
 * draw throws problem("…") when something is missing. `file: { pages }` can draw other pages for the PDF than for the view.
 */
export function maker({ fields, pictures = [], draw, print, name, about, png, svg, Extra, titleOf }) {
  return {
    kind: "page", fields, draw, print, start: { values: startValues(fields) }, titleOf: titleOf ?? ((s) => Object.values(s.values ?? {}).find((v) => typeof v === "string" && v.length > 3 && !v.startsWith("#"))),
    Page({ tool, work }) {
      const { state } = work, values = useDeferredValue(state.values), pics = useDeferredValue(state.pics);
      const set = useCallback((v) => work.set({ values: v }), [work]);
      const [pages, error] = useMemo(() => { try { return [draw(values, pics ?? {}), null]; } catch (e) { return [[], e]; } }, [values, pics]);
      const start = startValues(fields, tool.preset), moved = fields.some((f) => state.values[f.id] !== start[f.id]) || Object.values(state.pics ?? {}).some(Boolean);
      return (
        <div className="tl-bench bz-maker" data-form>
          <div className="tl-panel">
            <Fields fields={fields} values={state.values} onChange={set} />
            {pictures.filter((p) => !p.when || p.when(state.values)).map((p) => <PictureField key={p.id} {...p} value={state.pics?.[p.id]} onChange={(v) => work.set((s) => ({ ...s, pics: { ...s.pics, [p.id]: v } }))} />)}
            {Extra && <Extra values={state.values} set={set} />}
            {moved && <Button variant="subtle" className="self-start" onClick={() => work.set({ values: start, pics: {} })} icon={<RotateCcw size={15} aria-hidden />}>Reset</Button>}
          </div>
          <div className="tl-panel">
            {error ? <Note kind="error">{saying(error)}</Note> : (
              <>
                <PaperView pages={pages} label={tool.name} />
                <SavePages make={() => (print ?? draw)(state.values, state.pics ?? {})} name={name(state.values)} png={png} svg={svg} />
              </>
            )}
            {about && <p className="tl-hint">{about}</p>}
          </div>
        </div>
      );
    },
  };
}

// Title, author and the rest: the fields start with what is in the file. What was
// written before the first file came, or stood in the link, stays.
import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { baseName } from "../../parts/files";
import Note, { saying } from "../../parts/Note";
import { openPdf, savePdf } from "../../parts/pdf";
import { PdfPage } from "../../parts/PdfPages";
import usePdf from "../../parts/usePdf";
import { problem } from "../../problem";
import { infoOf } from "./about";
import "./pdf.css";

const IDS = [["title", "Title"], ["author", "Author"], ["subject", "Subject"], ["keywords", "Keywords"], ["creator", "Creator"]];
const keyOf = (f) => `${f.name}|${f.size}|${f.lastModified}`;

function Stage({ files: [file], values, set }) {
  const [error, setError] = useState(null);
  const { pdf, sizes } = usePdf(file), key = keyOf(file);
  useEffect(() => {
    let here = true;
    setError(null);
    if (values.of !== key) openPdf(file).then(infoOf).then((info) => here && set({ ...Object.fromEntries(IDS.map(([id, k]) => [id, (!values.of && values[id]?.trim()) || (info[k] ?? "")])), of: key })).catch((e) => here && setError(e));
    return () => { here = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return error ? <Note kind="error">{saying(error)}</Note> : (
    <div className="pf-window">
      <p className="pf-tab" aria-hidden><span><FileText size={16} /><b>{values.title?.trim() || file.name}</b></span></p>
      <div className="pf-behind">{pdf && <PdfPage pdf={pdf} at={0} shape={sizes.width / sizes.height} label="First page" />}</div>
    </div>
  );
}

export const editPdfDetails = {
  kind: "files", saving: false, accept: ".pdf,application/pdf", title: "Drop a PDF here", verb: "Save the details", Stage,
  fields: [
    { id: "title", label: "Title", type: "text", wide: true, hint: "Browsers show it in the tab instead of the file name." }, { id: "author", label: "Author", type: "text", wide: true }, { id: "subject", label: "Subject", type: "text", wide: true },
    { id: "keywords", label: "Keywords", type: "text", wide: true, placeholder: "one, two, three" }, { id: "creator", label: "Made with", type: "text", wide: true }, { id: "of", type: "text", label: "File", hidden: true, when: () => false },
  ],
  async run([file], v) {
    if (v.of !== keyOf(file)) await openPdf(file); // or says what is wrong with it
    if (v.of !== keyOf(file)) problem("One moment, the file is still being read.");
    const { PDFDict, PDFHexString, PDFName, PDFString } = await import("@cantoo/pdf-lib"), doc = await openPdf(file), c = doc.context, N = (s) => PDFName.of(s), before = await infoOf(doc);
    let info = c.lookup(c.trailerInfo.Info);
    if (!(info instanceof PDFDict)) { info = c.obj({}); c.trailerInfo.Info = c.register(info); }
    const changed = IDS.filter(([id, k]) => v[id].trim() !== (before[k] ?? ""));
    if (!changed.length) problem("Nothing is different yet. Change one of the fields first.");
    for (const [id, k] of changed) if (v[id].trim()) info.set(N(k), PDFHexString.fromText(v[id].trim())); else info.delete(N(k));
    info.set(N("ModDate"), PDFString.fromDate(new Date()));
    // the second, hidden description would still say the old things
    doc.catalog.delete(N("Metadata"));
    if (v.title.trim()) { const p = doc.catalog.lookup(N("ViewerPreferences")); if (p instanceof PDFDict) p.set(N("DisplayDocTitle"), c.obj(true)); else doc.catalog.set(N("ViewerPreferences"), c.obj({ DisplayDocTitle: true })); }
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-details.pdf`, note: `Changed: ${changed.map(([, k]) => k.toLowerCase()).join(", ")}` };
  },
};

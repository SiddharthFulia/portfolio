// Whole pages of PDF files: joining, taking apart, turning.
import { openPdf, savePdf } from "../../parts/pdf.js";

export const mergePdf = {
  kind: "files", accept: ".pdf,application/pdf", many: true, order: true, least: 2, verb: "Merge",
  title: "Drop your PDFs here", short: "Add one more PDF to merge them.",
  async run(files, _, { progress }) {
    const { PDFDocument } = await import("@cantoo/pdf-lib");
    const out = await PDFDocument.create();
    for (const [i, f] of files.entries()) {
      const doc = await openPdf(f);
      (await out.copyPages(doc, doc.getPageIndices())).forEach((p) => out.addPage(p));
      progress((i + 1) / files.length);
    }
    const n = out.getPageCount();
    return { blob: await savePdf(out), name: "merged.pdf", note: `${n} ${n === 1 ? "page" : "pages"}` };
  },
};

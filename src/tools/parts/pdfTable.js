/** Takes the table of contents out of a document that was opened. A new one is written when it is saved, and the old one still names the lock the file had: this site would take the new file for a locked one. */
export function forgetTable({ context: c }, { PDFInvalidObject, PDFName, PDFStream }) {
  const old = (o) => (o instanceof PDFStream ? o.dict.get(PDFName.of("Type")) === PDFName.of("XRef") : o instanceof PDFInvalidObject && new TextDecoder("latin1").decode(o.data.subarray(0, 600)).includes("/XRef"));
  for (const [ref, o] of c.enumerateIndirectObjects()) if (old(o)) c.delete(ref);
}

// A password for a PDF, and taking it off again. The file is encrypted with
// AES-256; after saving it is opened again to see that it really is locked.
import { baseName } from "../../parts/files.js";
import { asPdf, openPdf } from "../../parts/pdf.js";
import { problem } from "../../problem.js";
import { sweep } from "./assemble.js";

const PDF = { kind: "files", saving: false, accept: ".pdf,application/pdf", many: true, each: true, title: "Drop a PDF here" };
const random = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))));

/** How a file is locked: "no", "limits" (opens, but forbids things) or "password". */
export async function lockOf(bytes) {
  const { PDFDocument } = await import("@cantoo/pdf-lib");
  const opens = async (o) => { try { await PDFDocument.load(bytes, { updateMetadata: false, ...o }); return true; } catch (e) { if (/encrypt|password/i.test(`${e.name} ${e.message}`)) return false; throw e; } };
  return (await opens({})) ? "no" : (await opens({ password: "" })) ? "limits" : "password";
}

export const protectPdf = {
  ...PDF, verb: "Protect",
  fields: [
    { id: "password", label: "Password to open it", type: "password", wide: true, hint: "Write it down. Nobody can open the file without it, and it can't be found out again." },
    { id: "print", label: "Whoever opens it may print", type: "switch", default: true }, { id: "copy", label: "and copy text and pictures", type: "switch", default: true },
    { id: "change", label: "and change it", type: "switch", default: true, hint: "Programs follow these three out of politeness. Only the password really protects." },
  ],
  async run(file, { password, print, copy, change }) {
    if (!password) problem("Choose a password first.");
    if (new TextEncoder().encode(password).length > 127) problem("That password is too long, a PDF takes about 120 characters.");
    const doc = await openPdf(file), free = print && copy && change;
    // the second password would lift the limits: nobody knows it, unless there are none
    try { doc.encrypt({ userPassword: password, ownerPassword: free ? password : random(), permissions: { printing: print ? "highResolution" : false, copying: copy, contentAccessibility: true, modifying: change, annotating: change, fillingForms: change, documentAssembly: change } }); }
    catch (e) { if (/PDF\/A/i.test(e.message)) problem("this is an archive file (PDF/A), and those may not be locked."); throw e; }
    const bytes = await doc.save();
    if (await lockOf(bytes) !== "password") throw new Error("It is not locked");
    await openPdf(new File([bytes], file.name), password);
    return { blob: asPdf(bytes), name: `${baseName(file.name)}-protected.pdf`, locked: true, note: `Locked with AES-256. Checked: it does not open without the password${password.length < 8 ? ". A longer one would be harder to guess" : ""}` };
  },
};

export const unlockPdf = {
  ...PDF, verb: "Unlock",
  fields: [{ id: "password", label: "Its password", type: "password", wide: true, hint: "Leave it empty when the file opens but doesn't let you print or copy." }],
  async run(file, { password }) {
    const bytes = await file.arrayBuffer(), lock = await lockOf(bytes).catch(() => null);
    if (lock === "no") problem("is not locked, it opens without a password.");
    if (lock === "password" && !password) problem("needs its password. Without it the file can't be opened, here or anywhere.");
    const doc = await openPdf(file, lock === "limits" ? undefined : password);
    await sweep(doc);
    const out = await doc.save({ useObjectStreams: true });
    if (await lockOf(out) !== "no") throw new Error("Still locked");
    return { blob: asPdf(out), name: `${baseName(file.name)}-unlocked.pdf`, note: lock === "limits" ? "Printing, copying and changing are allowed again" : "Opens without a password now" };
  },
};

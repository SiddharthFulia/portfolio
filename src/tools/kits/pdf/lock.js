// A password for a PDF, and taking it off again. The file is encrypted with
// AES-256; after saving it is opened again to see that it really is locked.
import { baseName } from "../../parts/files.js";
import { asPdf, openPdf, savePdf, spellings } from "../../parts/pdf.js";
import { problem } from "../../problem.js";
import { sweep } from "./assemble.js";

const PDF = { kind: "files", saving: false, accept: ".pdf,application/pdf", many: true, each: true, title: "Drop a PDF here" };
const random = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))));

/** One job of lockWork.js, beside the page. Stopping it gives null. */
function beside(job, bytes, more, signal) {
  return new Promise((ok, no) => {
    const w = new Worker(new URL("./lock.worker.js", import.meta.url), { type: "module" }), end = (f, x) => { w.terminate(); f(x); };
    signal?.addEventListener("abort", () => end(ok, null), { once: true });
    w.onmessage = ({ data }) => (data.done ? end(ok, data.done) : end(no, new Error(data.failed)));
    w.onerror = (e) => end(no, new Error(e.message ?? "The worker did not start"));
    w.postMessage({ job, bytes, more }, [bytes]);
  });
}

export const protectPdf = {
  ...PDF, verb: "Protect",
  fields: [
    { id: "password", label: "Password to open it", type: "password", wide: true, hint: "Write it down. Nobody can open the file without it, and it can't be found out again." },
    { id: "print", label: "Whoever opens it may print", type: "switch", default: true }, { id: "copy", label: "and copy text and pictures", type: "switch", default: true },
    { id: "change", label: "and change it", type: "switch", default: true, hint: "Programs follow these three out of politeness. Only the password really protects." },
  ],
  async run(file, { password, print, copy, change }, { signal } = {}) {
    if (!password) problem("Choose a password first.");
    if (new TextEncoder().encode(password).length > 127) problem("That password is too long, a PDF takes about 120 characters.");
    const odd = [...password.normalize("NFC")].filter((ch) => ch.normalize("NFKC") !== ch);
    if (odd.length) problem(`Programs disagree about "${odd[0]}" in a password, some would not open the file. Use other signs.`);
    await openPdf(file); // says what is wrong with it
    const free = print && copy && change, key = password.normalize("NFC");
    // the second password would lift the limits: nobody knows it, unless there are none
    const permissions = { printing: print ? "highResolution" : false, copying: copy, contentAccessibility: true, modifying: change, annotating: change, fillingForms: change, documentAssembly: change };
    let done;
    try { done = await beside("locked", await file.arrayBuffer(), { key, owner: free ? key : random(), permissions }, signal); }
    catch (e) { if (/PDF\/A/i.test(e.message)) problem("this is an archive file (PDF/A), and those may not be locked."); throw e; }
    if (!done) return null;
    const { lockedView } = await import("./views.jsx"), n = done.pages, may = (yes, what) => [yes, yes ? `${what} is allowed` : `Programs are asked not to allow ${what.toLowerCase()}`];
    const checks = [[true, "Tried without the password: it stays closed"], [true, `Tried with it: it opens, ${n.toLocaleString("en-US")} ${n === 1 ? "page" : "pages"}`], may(print, "Printing"), may(copy, "Copying"), may(change, "Changing it")];
    return { blob: asPdf(done.bytes), name: `${baseName(file.name)}-protected.pdf`, locked: true, view: lockedView({ file, checks }), note: `Locked with AES-256${password.trim() !== password ? ". Mind the space at the start or the end of it" : password.length < 8 ? ". A longer one would be harder to guess" : ""}` };
  },
};

export const unlockPdf = {
  ...PDF, verb: "Unlock",
  fields: [{ id: "password", label: "Its password", type: "password", wide: true, hint: "Leave it empty when the file opens but doesn't let you print or copy." }],
  async run(file, { password }, { signal } = {}) {
    const got = await beside("unlocked", await file.arrayBuffer(), password ? [password, ...spellings(password)] : [], signal).catch(async (e) => { await openPdf(file, password); throw e; });
    if (!got) return null;
    if (got.lock === "no") await openPdf(file); // or says that it is damaged
    if (got.lock === "no") problem("is not locked, it opens without a password.");
    if (!got.bytes) problem(password ? "That password does not open it." : "needs its password. Without it the file can't be opened, here or anywhere.");
    const doc = await openPdf(new File([got.bytes], file.name));
    await sweep(doc);
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-unlocked.pdf`, note: got.lock === "limits" ? "Printing, copying and changing are allowed again" : "Opens without a password now" };
  },
};

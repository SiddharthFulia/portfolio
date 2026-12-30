// Locking and unlocking itself, for lock.worker.js: a large file takes seconds
// here, and the page must not stand still meanwhile.
import * as lib from "@cantoo/pdf-lib";
import { forgetTable } from "../../parts/pdfTable.js";

async function load(bytes, password) { const doc = await lib.PDFDocument.load(bytes, { password, updateMetadata: false, parseSpeed: Infinity }); forgetTable(doc, lib); return doc; }
/** The document, or null when this password (or none) does not open it. */
const tried = async (bytes, password) => { try { return await load(bytes, password); } catch (e) { if (/encrypt|password/i.test(`${e.name} ${e.message}`)) return null; throw e; } };

/** How a file is locked, "no", "limits" (opens, but forbids things) or "password", and without its lock when one of the passwords opens it: { lock, bytes }. */
export async function unlocked(bytes, passwords = []) {
  if (await tried(bytes)) return { lock: "no" };
  let doc = await tried(bytes, "");
  const lock = doc ? "limits" : "password";
  for (const p of passwords) doc ??= await tried(bytes, p);
  if (!doc) return { lock };
  const out = await doc.save({ objectsPerTick: Infinity });
  if (!await tried(out)) throw new Error("Still locked");
  return { lock, bytes: out };
}

/** Locks a file and tries the lock: { bytes, pages }. */
export async function locked(bytes, { key, owner, permissions }) {
  const doc = await tried(bytes) ?? await load(bytes, "");
  doc.encrypt({ userPassword: key, ownerPassword: owner, permissions });
  const out = await doc.save({ objectsPerTick: Infinity });
  if (await tried(out) || await tried(out, "")) throw new Error("It is not locked");
  return { bytes: out, pages: (await load(out, key)).getPageCount() };
}

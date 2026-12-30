// What somebody does in a tool, kept while they do it: after a reload the text,
// the settings and the files are there again.
//
//   const work = useWork(tool, { input: "", values: {} })
//   work.state, work.set(next)      any plain data
//   work.files, work.setFiles(list) files that were opened
//   work.id, work.savedAt
//   work.fresh()                    start again; the old one stays in the history
//   work.open(id)                   go on with an older one
//
// `given` is what the address asks for: then the last work is left alone.
//
// `fields` are the settings of the tool: one that is about today stays about today
// when the work is opened on another day, until somebody chooses a date (values.js).
//
// Tools marked `secret` keep nothing. `titleOf(state, files)` names the entry.
import { useCallback, useEffect, useRef, useState } from "react";
import { takeUp, withChosen } from "../parts/values";
import { MOST_FILES, currentOf, getFiles, getWork, putFiles, putWork, setCurrent } from "./device";
import { sendLater, syncSometimes } from "./online";

const newId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 20);

async function read(id, start, fields) {
  const kept = id && (await getWork(id));
  if (!kept) return null;
  const files = kept.hasFiles ? await getFiles(id) : [];
  return { id, state: takeUp(fields, start, kept.data), files, ready: true, savedAt: kept.updatedAt, touched: false, lostFiles: kept.hasFiles && !files.length };
}

export default function useWork(tool, start, titleOf, given, fields) {
  const [work, setWork] = useState(() => ({ id: newId(), state: given ?? start, files: [], ready: !!(tool.secret || given), savedAt: 0, touched: false }));
  const latest = useRef(work);
  latest.current = work;

  useEffect(() => {
    if (tool.secret || given) return undefined;
    let here = true;
    const show = () => read(currentOf(tool.slug), start, fields).then((kept) => here && setWork((w) => (kept && !w.touched ? kept : { ...w, ready: true })));
    // Another device may have gone on with it
    const look = async () => { if (!document.hidden && !latest.current.touched && (await syncSometimes()).includes(currentOf(tool.slug))) show(); };
    show().then(look);
    document.addEventListener("visibilitychange", look);
    return () => { here = false; document.removeEventListener("visibilitychange", look); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.slug]);

  // Written down half a second after the last change, and at once when the page goes away
  const pending = useRef(0);
  const write = useCallback(async () => {
    clearTimeout(pending.current);
    pending.current = 0;
    const { id, state, files, touched } = latest.current;
    if (!touched) return;
    const at = Date.now();
    setCurrent(tool.slug, id);
    await putWork({ id, tool: tool.slug, title: String(titleOf(state, files) || tool.name).trim().slice(0, 90), data: state, updatedAt: at, hasFiles: files.length > 0 });
    sendLater(id);
    setWork((w) => (w.id === id ? { ...w, savedAt: at } : w));
  }, [tool, titleOf]);
  const later = useCallback(() => {
    if (tool.secret) return;
    clearTimeout(pending.current);
    pending.current = setTimeout(write, 500);
  }, [tool, write]);
  useEffect(() => {
    const away = () => { if (pending.current) write(); };
    document.addEventListener("visibilitychange", away);
    window.addEventListener("pagehide", away);
    return () => { away(); document.removeEventListener("visibilitychange", away); window.removeEventListener("pagehide", away); };
  }, [write]);

  const set = useCallback((next) => {
    setWork((w) => ({ ...w, touched: true, state: withChosen(fields, w.state, typeof next === "function" ? next(w.state) : { ...w.state, ...next }) }));
    later();
  }, [later, fields]);
  const setFiles = useCallback((files) => {
    setWork((w) => ({ ...w, touched: true, files, lostFiles: false }));
    if (!tool.secret) putFiles(latest.current.id, files);
    later();
  }, [later, tool]);
  const fresh = useCallback(async () => {
    if (pending.current) await write();
    setCurrent(tool.slug, undefined);
    setWork({ id: newId(), state: start, files: [], ready: true, savedAt: 0, touched: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool, write]);

  const open = useCallback(async (id) => {
    if (pending.current) await write();
    const kept = await read(id, start, fields);
    if (!kept) return;
    setCurrent(tool.slug, id);
    setWork(kept);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool, write]);

  return { ...work, set, setFiles, fresh, open, tooBig: work.files.reduce((n, f) => n + f.size, 0) > MOST_FILES };
}

// What somebody does in a tool, kept while they do it: after a reload the text,
// the settings and the files are there again.
//
//   const work = useWork(tool, { input: "", values: {} })
//   work.state, work.set(next)      any plain data
//   work.files, work.setFiles(list) files that were opened
//   work.id, work.savedAt, work.fresh()  start again; the old one stays in the history
//
// Tools marked `secret` keep nothing. `titleOf(state, files)` names the entry.
import { useCallback, useEffect, useRef, useState } from "react";
import { MOST_FILES, currentOf, getFiles, getWork, putFiles, putWork, setCurrent } from "./device";
import { sendLater } from "./online";

const newId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 20);

export default function useWork(tool, start, titleOf, openId) {
  const [work, setWork] = useState(() => ({ id: newId(), state: start, files: [], ready: !!tool.secret, savedAt: 0, touched: false }));
  const latest = useRef(work);
  latest.current = work;

  useEffect(() => {
    if (tool.secret) return undefined;
    let here = true;
    (async () => {
      const id = openId ?? currentOf(tool.slug);
      const kept = id && (await getWork(id));
      const files = kept?.hasFiles ? await getFiles(id) : [];
      if (!here) return;
      setWork((w) => (kept && !w.touched ? { id, state: { ...start, ...kept.data }, files, ready: true, savedAt: kept.updatedAt, touched: false, lostFiles: kept.hasFiles && !files.length } : { ...w, ready: true }));
    })();
    return () => { here = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.slug, openId]);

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
    setWork((w) => ({ ...w, touched: true, state: typeof next === "function" ? next(w.state) : { ...w.state, ...next } }));
    later();
  }, [later]);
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

  return { ...work, set, setFiles, fresh, tooBig: work.files.reduce((n, f) => n + f.size, 0) > MOST_FILES };
}

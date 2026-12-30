// Walk through an archive like through a folder, look at files and take single ones out.
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Download, File as Paper, FileImage, FileText, Folder, Lock, Search } from "lucide-react";
import { Button } from "../../../components/ui";
import { saveBlob } from "../../parts/actions";
import DropZone from "../../parts/DropZone";
import { extOf, sizeOf } from "../../parts/files.js";
import Note, { saying } from "../../parts/Note";
import useUrl from "../../parts/useUrl";
import { openArchive } from "./archive.js";
import { makeZip } from "./files.js";
import "./privacy.css";

const PICTURES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", svg: "image/svg+xml", bmp: "image/bmp", ico: "image/x-icon" };
const last = (path) => path.replace(/\/$/, "").split("/").pop();
const clean = (name) => last(name).replace(/[\\:*?"<>|]+/g, "-") || "file";

function Look({ entry, close }) {
  const [got, setGot] = useState(null), url = useUrl(got?.picture ?? null);
  useEffect(() => {
    let here = true;
    setGot(null);
    (async () => {
      try {
        if (entry.size > 60e6) { setGot({ say: "This file is too large to show here. Download it instead." }); return; }
        const data = await entry.read(), type = PICTURES[extOf(entry.name)];
        if (!here) return;
        if (type) { setGot({ picture: new Blob([data], { type }) }); return; }
        const some = data.subarray(0, 200_000), odd = some.subarray(0, 4000).filter((b) => b < 9 || (b > 13 && b < 32 && b !== 27)).length;
        setGot(odd ? { say: "This is not a text or a picture, so there is nothing to show. Download it instead." } : { text: new TextDecoder().decode(some), cut: data.length > some.length });
      } catch (e) { if (here) setGot({ error: e }); }
    })();
    return () => { here = false; };
  }, [entry]);
  return (
    <section className="tl-panel" aria-label={`What is in ${last(entry.name)}`}>
      <div className="dt-bar"><h2 className="tl-label">{last(entry.name)}</h2><Button variant="subtle" onClick={close}>Close</Button></div>
      {!got && <p className="tl-hint">Unpacking…</p>}
      {got?.error && <Note kind="error">{saying(got.error)}</Note>}
      {got?.say && <Note>{got.say}</Note>}
      {url && <img src={url} alt={last(entry.name)} className="dt-look" />}
      {got?.text !== undefined && <pre className="dt-text" tabIndex={0}>{got.text}{got.cut ? "\n…" : ""}</pre>}
    </section>
  );
}

function Page({ work }) {
  const file = work.files[0];
  const [zip, setZip] = useState(null), [error, setError] = useState(null), [at, setAt] = useState(""), [find, setFind] = useState(""), [look, setLook] = useState(null), [busy, setBusy] = useState(null), [more, setMore] = useState(300);
  useEffect(() => {
    let here = true;
    setZip(null); setError(null); setAt(""); setFind(""); setLook(null); setBusy(file ? "Reading the list…" : null);
    if (file) openArchive(file, (n) => here && setBusy(`Unpacking, ${Math.round(n * 100)}%`)).then((z) => { if (here) { setZip(z); setBusy(null); } }, (e) => { if (here) { setError(e); setBusy(null); } });
    return () => { here = false; };
  }, [file]);
  useEffect(() => setMore(300), [at, find]);
  const rows = useMemo(() => {
    if (!zip) return [];
    const q = find.trim().toLowerCase();
    if (q) return zip.files.filter((f) => !f.folder && f.name.toLowerCase().includes(q)).map((f) => ({ f, name: f.name }));
    const folders = new Map(), out = [];
    for (const f of zip.files) {
      const name = f.name.replace(/^\/+/, "");
      if (!name.startsWith(at) || name === at) continue;
      const rest = name.slice(at.length), cut = rest.indexOf("/");
      if (cut >= 0) { const d = rest.slice(0, cut), e = folders.get(d) ?? { folder: at + d + "/", name: d, size: 0, many: 0 }; if (!f.folder) { e.size += f.size; e.many += 1; } folders.set(d, e); } else out.push({ f, name: rest });
    }
    const sort = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
    return [...[...folders.values()].sort(sort), ...out.sort(sort)];
  }, [zip, at, find]);
  const save = async (f) => { try { saveBlob(new Blob([await f.read()]), clean(f.name)); } catch (e) { setLook(null); setError(e); } };
  const saveFolder = async () => {
    setError(null);
    try {
      const all = zip.files.filter((f) => !f.folder && f.name.replace(/^\/+/, "").startsWith(at)), list = [];
      for (const [i, f] of all.entries()) { list.push({ name: f.name.replace(/^\/+/, "").slice(at.length), file: new Blob([await f.read()]), date: f.date ?? undefined }); setBusy(`Unpacking, ${Math.round((50 * i) / all.length)}%`); }
      saveBlob(await makeZip(list, 6, (n) => setBusy(`Packing, ${Math.round(50 + 50 * n)}%`)), `${last(at)}.zip`);
    } catch (e) { setError(e); }
    setBusy(null);
  };
  const full = zip?.files.reduce((n, f) => n + f.size, 0) ?? 0, many = zip?.files.filter((f) => !f.folder).length ?? 0, crumbs = at.split("/").slice(0, -1);
  if (!file)
    return <div className="tl-panel"><DropZone accept="" open={work.setFiles} title="Drop a ZIP, TAR or gzip file" note="Word, Excel and EPUB files are ZIPs too, look inside. Large ones open at once." /></div>;
  return (
    <div className="grid gap-4">
      <div className="tl-panel">
        <div className="dt-bar">
          <p className="min-w-0"><b className="dt-break">{file.name}</b><span className="tl-hint block">{zip ? `${zip.kind}, ${many.toLocaleString("en-US")} file${many === 1 ? "" : "s"}, ${sizeOf(file.size)}, unpacked ${sizeOf(full)}` : sizeOf(file.size)}</span></p>
          <Button variant="ghost" onClick={() => work.setFiles([])}>Another file</Button>
        </div>
        {busy && <p className="tl-hint mt-3" role="status">{busy}</p>}
        {error && <Note className="mt-3" kind="error">{saying(error)}</Note>}
        {zip && (
          <>
            {many > 8 && <label className="dt-search mt-4"><Search size={16} aria-hidden /><input className="tl-input" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search all names" aria-label="Search all names" autoComplete="off" /></label>}
            {!find && at && (
              <nav aria-label="Folder" className="dt-crumbs mt-3">
                <Button variant="subtle" onClick={() => setAt("")}>{file.name}</Button>
                {crumbs.map((c, i) => <span key={i}><ChevronRight size={14} aria-hidden /><Button variant="subtle" aria-current={i === crumbs.length - 1 ? "page" : undefined} onClick={() => setAt(`${crumbs.slice(0, i + 1).join("/")}/`)}>{c}</Button></span>)}
                <Button variant="ghost" disabled={!!busy} onClick={saveFolder} icon={<Download size={15} aria-hidden />}>This folder as ZIP</Button>
              </nav>
            )}
            {!rows.length && <Note className="mt-4">{find ? "No name has this in it." : many ? "This folder is empty." : "There is nothing in this archive."}</Note>}
            <ul className="dt-files mt-3">
              {rows.slice(0, more).map((r) => (r.folder
                ? <li key={r.folder}><Button variant="bare" onClick={() => setAt(r.folder)}><Folder size={18} aria-hidden /><b>{r.name}</b><span>{r.many} file{r.many === 1 ? "" : "s"}, {sizeOf(r.size)}</span></Button></li>
                : (
                  <li key={r.f.name} data-on={look === r.f || undefined}>
                    <Button variant="bare" onClick={() => setLook(look === r.f ? null : r.f)} aria-expanded={look === r.f}>{r.f.locked ? <Lock size={18} aria-hidden /> : PICTURES[extOf(r.name)] ? <FileImage size={18} aria-hidden /> : /^(txt|md|csv|json|xml|html?|css|m?jsx?|tsx?|log|ya?ml|py|sql|ini|rels)$/.test(extOf(r.name)) ? <FileText size={18} aria-hidden /> : <Paper size={18} aria-hidden />}<b>{r.name}</b><span>{r.f.locked ? "locked, " : ""}{sizeOf(r.f.size)}{r.f.date ? <i>{r.f.date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</i> : null}</span></Button>
                    <Button variant="subtle" onClick={() => save(r.f)} aria-label={`Download ${last(r.f.name)}`} icon={<Download size={17} aria-hidden />} />
                  </li>
                )))}
            </ul>
            {rows.length > more && <Button variant="ghost" className="mt-3" onClick={() => setMore(more + 1000)}>Show more of {rows.length.toLocaleString("en-US")}</Button>}
          </>
        )}
      </div>
      {look && <Look entry={look} close={() => setLook(null)} />}
    </div>
  );
}
export const openZip = { kind: "page", start: {}, Page };

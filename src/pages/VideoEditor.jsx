// /ai/video/edit: the visitor's projects, and the way into a new one.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Clapperboard, CopyPlus, FolderOpen, MoreVertical, PencilLine, Trash2, Upload } from "lucide-react";
import { Button } from "../components/ui";
import { Confirm, Dialog, MenuBtn } from "../components/editor/ui";
import { ShapeChoice } from "../components/editor/Inspector";
import { useMedia } from "../components/editor/ctx";
import { refusal, roomNote } from "../lib/editor/room";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import { createProject, deleteProject, duplicateProject, getLimits, getProject, listProjects, saveProject } from "../api/editor";
import { SHAPES, bytes, clock, newDoc, seconds } from "../lib/editor/doc";
import { dropDraft } from "../lib/editor/saver";
import { handOver } from "../lib/editor/handoff";
import { ACCEPT } from "../lib/editor/probe";
import { notice } from "../lib/notice";
import "../styles/picked.css";
import "../styles/editor.css";
import { followText } from "../components/effects/follow-text";

const ago = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!Number.isFinite(s)) return "";
  const f = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (s < 60) return "just now";
  if (s < 3600) return f.format(-Math.round(s / 60), "minute");
  if (s < 86400) return f.format(-Math.round(s / 3600), "hour");
  return f.format(-Math.round(s / 86400), "day");
};
const today = () => new Date().toLocaleDateString("en", { day: "numeric", month: "long" });

export default function VideoEditor() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState(null);
  const [limits, setLimits] = useState(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [asking, setAsking] = useState(null);       // { kind: 'delete' | 'rename', project }
  const input = useRef(null);
  const touch = useMedia("(hover: none) and (pointer: coarse)");

  const load = useCallback(async () => {
    setError(null);
    try {
      const [list, l] = await Promise.all([listProjects(), getLimits()]);
      setProjects(list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)));
      setLimits(l);
    } catch (err) { setError(err.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const start = useCallback(async ({ shape = SHAPES[0], files: picked, fixed } = {}) => {
    if (busy) return;
    setBusy(true);
    try {
      let files = picked;
      if (picked?.length) {
        const no = await Promise.all(picked.map((f) => refusal(f, limits)));
        no.filter(Boolean).forEach((text) => notice.error(text));
        files = picked.filter((_, i) => !no[i]);
        if (!files.length) { setBusy(false); return; }        // no empty project for files that don't fit
      }
      const doc = newDoc(shape);
      if (fixed) doc.ui.shaped = true;               // picked on purpose: files don't change it
      const name = files?.length === 1 ? files[0].name.replace(/\.[^.]+$/, "").slice(0, 80) : `Video of ${today()}`;
      const p = await createProject(name, doc);
      handOver(p.id, files);
      navigate(`/ai/video/edit/p/${p.id}`);
    } catch (err) { notice.error(err.message); setBusy(false); }
  }, [busy, limits, navigate]);

  useEffect(() => {
    let depth = 0;
    const has = (e) => e.dataTransfer?.types.includes("Files");
    const on = {
      dragenter: (e) => { if (has(e)) { depth += 1; setOver(true); } },
      dragleave: (e) => { if (has(e)) { depth -= 1; if (depth <= 0) { depth = 0; setOver(false); } } },
      dragover: (e) => { if (has(e)) e.preventDefault(); },
      drop: (e) => { if (!has(e)) return; e.preventDefault(); depth = 0; setOver(false); start({ files: [...e.dataTransfer.files] }); },
    };
    Object.entries(on).forEach(([k, f]) => window.addEventListener(k, f));
    return () => Object.entries(on).forEach(([k, f]) => window.removeEventListener(k, f));
  }, [start]);

  const again = async (p) => {
    try { await duplicateProject(p.id); await load(); notice.success(`"${p.title}" was copied.`); } catch (err) { notice.error(err.message); }
  };
  const remove = async (p) => {
    await deleteProject(p.id);
    dropDraft(p.id);
    setProjects((l) => l.filter((x) => x.id !== p.id));
    getLimits().then(setLimits).catch(() => {});
  };
  const rename = async (p, title) => {
    const { rev } = await getProject(p.id);
    await saveProject(p.id, { rev, title });
    setProjects((l) => l.map((x) => (x.id === p.id ? { ...x, title } : x)));
  };

  const room = roomNote(limits);
  const full = limits && projects && projects.length >= limits.maxProjects;
  return (
    <div className="ed-projects relative min-h-screen w-full bg-bg text-ink-1 page-top pb-28 px-4 sm:px-6 overflow-hidden" data-over={over || undefined}>
      <AmbientBackdrop hues={["var(--rose)", "var(--cat-ai)"]} />
      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 ref={followText} className="text-h1 text-ink-1">Cut your <span className="serif-accent text-grad">video</span></h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-2">Trim and join clips, add titles, music and effects, then download the finished film. Free, without an account or a watermark.</p>
          </div>
          <Link to="/ai/video/edit/library" className="ed-projects-link"><FolderOpen size={17} aria-hidden="true" />Finished videos</Link>
        </header>

        {room && <p className="ed-room" role="status">{room}</p>}
        <section className="ed-start" aria-label="Start a new project">
          <button type="button" className="ed-start-drop" onClick={() => input.current.click()} disabled={busy || full}>
            <span className="ed-start-film" aria-hidden="true"><i /><i /><i /></span>
            <span className="ed-start-words">
              <b>{over ? "Let go to start" : busy ? "Opening" : touch ? "Start with your videos" : "Drop your videos here"}</b>
              <span>{touch ? "Pick them from your phone. You can start cutting while they upload." : "or choose files. You can start cutting while they upload."}</span>
            </span>
            <span className="ed-start-go"><Upload size={18} aria-hidden="true" />Choose files</span>
          </button>
          <div className="ed-start-shapes">
            <h2>Or begin with an empty project</h2>
            <ShapeChoice onChange={(shape) => !full && start({ shape, fixed: true })} />
            {limits && <p>One file can have {bytes(limits.maxFileBytes)} and {seconds(limits.maxMediaSec)}, all files together {bytes(limits.maxWorkspaceBytes)}. The finished video can be {seconds(limits.maxOutputSec)} long. {full && <strong>You have {limits.maxProjects} projects, the most possible. Delete one to start another.</strong>}</p>}
          </div>
          <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { const files = [...e.target.files]; e.target.value = ""; if (files.length) start({ files }); }} />
        </section>

        <section aria-labelledby="ed-mine" className="mt-12">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="ed-mine" className="text-xl font-semibold tracking-tight">Your projects</h2>
            {limits && projects?.length > 0 && <p className="text-[13px] text-ink-2">{bytes(limits.usedBytes)} of {bytes(limits.maxWorkspaceBytes)} used</p>}
          </div>
          {error ? (
            <div className="rounded-2xl border border-line bg-surface-1/70 p-6 text-center" role="alert">
              <p className="mb-4 text-sm text-ink-2">{error}</p>
              <Button size="large" onClick={load}>Try again</Button>
            </div>
          ) : projects === null ? (
            <div className="ed-project-grid" aria-label="Loading">{[1, 2, 3].map((i) => <div key={i} className="aspect-[4/3] rounded-2xl bg-surface-1/70 motion-safe:animate-pulse" />)}</div>
          ) : projects.length === 0 ? (
            <div className="ed-none"><Clapperboard size={24} strokeWidth={1.5} aria-hidden="true" /><p>Nothing here yet. Everything you start is saved by itself and waits here for you.</p></div>
          ) : (
            <ul className="ed-project-grid">
              {projects.map((p) => (
                <li key={p.id} className="ed-project">
                  <Link to={`/ai/video/edit/p/${p.id}`} aria-label={`Open ${p.title}`}>
                    <span className="ed-project-pic">
                      {p.posterUrl ? <img src={p.posterUrl} alt="" loading="lazy" style={{ aspectRatio: `${p.width} / ${p.height}` }} /> : <i style={{ aspectRatio: `${p.width} / ${p.height}` }} />}
                      {p.durationSec > 0 && <em>{clock(p.durationSec)}</em>}
                    </span>
                  </Link>
                  <div>
                    <p><b title={p.title}>{p.title}</b><small>Changed {ago(p.updatedAt)}</small></p>
                    <MenuBtn label={`More about ${p.title}`} icon={MoreVertical} items={[
                      { label: "Rename", icon: PencilLine, run: () => setAsking({ kind: "rename", project: p }) },
                      { label: "Duplicate", icon: CopyPlus, disabled: full, run: () => again(p) },
                      "-",
                      { label: "Delete", icon: Trash2, danger: true, run: () => setAsking({ kind: "delete", project: p }) },
                    ]} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-7 text-[13px] leading-relaxed text-ink-2">
            Projects belong to this browser: another device doesn&apos;t show them. {limits && `A project you don't open for ${limits.keepDays} days is deleted with its files. `}
            There is also a <Link to="/ai/video/edit/advanced" className="text-accent underline-offset-4 hover:underline">second editor that works only in the browser</Link>, without saved projects.
          </p>
        </section>
      </div>
      <Confirm open={asking?.kind === "delete"} onClose={() => setAsking(null)} title={`Delete "${asking?.project.title}"?`} action="Delete project" onConfirm={() => remove(asking.project)}>
        The project, its files and its finished exports are deleted. This can&apos;t be taken back.
      </Confirm>
      <Rename open={asking?.kind === "rename"} project={asking?.project} onClose={() => setAsking(null)} onSave={rename} />
    </div>
  );
}

function Rename({ open, project, onClose, onSave }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { if (open) { setName(project.title); setError(null); } }, [open, project]);
  const save = async () => {
    const title = name.trim().slice(0, 120);
    if (!title) return;
    setBusy(true);
    try { await onSave(project, title); onClose(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onClose={onClose} title="Rename" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} disabled={!name.trim()} onClick={save}>Save</Button></>}>
      <input className="ed-words" value={name} maxLength={120} aria-label="Name of the project" data-first onFocus={(e) => e.target.select()} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); }} />
      {error && <p className="ed-error mt-3" role="alert">{error}</p>}
    </Dialog>
  );
}

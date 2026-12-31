// /ai/video/realism/library — Library of locally-stored realism renders.
//
// All saved videos live on the BE disk (data/realism-library/). The list of
// them (/api/realism/list) is for the Vault. Without it the page shows the
// renders of this browser, from its own history, and asks for each by its id.
// Hover-preview tiles, vault-gated delete.

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notice } from "../lib/notice";
import { CaretRightFilled, DeleteOutlined, DownloadOutlined, FileSearchOutlined, LockOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { useVault } from "../contexts/VaultContext";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import { del } from "../api/request";
import { pollBeside, watchJobEvents } from "../lib/jobWatcher";
import { Bone, Button, ButtonLink } from "../components/ui";
import { Modal } from "antd";
import { plainLog } from "../components/aiVideo/logText";
import VideoLightbox from "../components/aiVideo/VideoLightbox";
import saveVideo from "../components/aiVideo/saveVideo";
import { Arrive, Roll } from "../components/redesign/motion";
import "../styles/video-studio.css";
import { followText } from "../components/effects/follow-text";
import { plain, readAnswer } from '../lib/plainError';

const BE_URL = import.meta.env.VITE_BE_URL || "http://localhost:4001";
const HISTORY_KEY = "sid-realism-jobs";   // local in-flight tracker, same key Realism uses

function vaultHeaders() {
  try {
    const t = localStorage.getItem("sid-vault-token");
    return t ? { Authorization: `Bearer ${t}` } : {};
  } catch { return {}; }
}
function readHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; }
}
// What is over is written down, so the server is asked once and not at every visit.
function noteInHistory(jobId, more) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(readHistory().map((h) => (h.jobId === jobId ? { ...h, ...more } : h)))); } catch {}
}

const ASKED = 24;   // so many per visit, the newest; what is known already is not asked for
const addressOf = (url) => (/^https?:/.test(url) ? url : `${BE_URL}${url}`);
const fmtBytes = (b) => {
  if (!b && b !== 0) return "";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};
const fmtDate = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" });
  } catch { return iso; }
};

const GRID = "grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3";
const MODEL = { "wan-2.1-i2v": "Wan 2.1", "wan-2.2": "Wan 2.2", hunyuan: "Hunyuan", "ltx-video": "LTX" };

export default function RealismLibrary() {
  const navigate = useNavigate();
  const { isUnlocked, requireUnlock } = useVault();
  const [items, setItems]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState(null);
  const [viewing, setViewing]   = useState(null);
  // Locally-tracked in-flight jobs that haven't shown up on the BE
  // library yet (still rendering on the worker).
  const [inFlight, setInFlight] = useState([]);

  const fetchList = async () => {
    setRefreshing(true); setError(null);
    try {
      let kept = [];
      if (isUnlocked) {
        const res = await fetch(`${BE_URL}/api/realism/list`, { headers: vaultHeaders() });
        const body = await readAnswer(res);
        if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`);
        kept = body?.data?.items || [];
      }
      // Show in-flight history entries whose jobId isn't yet on the
      // BE list, so the user can see the live render in progress.
      const savedJobIds = new Set(kept.map((i) => i.sourceJobId || i.id));
      const hist = readHistory();
      const pending = [];
      const own = [];
      const film = (h) => own.push({ ...h, id: h.jobId, sourceJobId: h.jobId, url: h.videoUrl });
      const open = hist.filter((h) => !savedJobIds.has(h.jobId) && !h.failed && (!h.vault || isUnlocked));
      open.filter((h) => h.videoUrl).forEach(film);
      await Promise.all(open.filter((h) => !h.videoUrl).slice(0, ASKED).map(async (h) => {
        // Probe AI Video status — if failed we skip, if running we include
        // it on the list as a placeholder.
        try {
          const r = await fetch(`${BE_URL}/api/ai-video/status/${h.jobId}`, { headers: vaultHeaders() });
          const j = await r.json();
          const row = r.status === 404 ? { status: "failed" } : j?.data || j;   // 404: deleted
          if (row?.status === "completed" && row.videoUrl) {
            film({ ...h, videoUrl: row.videoUrl });
            noteInHistory(h.jobId, { videoUrl: row.videoUrl });
          } else if (row?.status === "failed") {
            noteInHistory(h.jobId, { failed: true });
          } else if (row?.status && row.status !== "completed") {
            pending.push({ ...h, status: row.status, progressMessage: row.progressMessage });
          }
        } catch {}
      }));
      setInFlight(pending);
      // With the Vault open the list has them all, under their own ids.
      setItems(isUnlocked ? kept : own.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")));
    } catch (e) { setError(plain(e.message)); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { fetchList(); /* eslint-disable-next-line */ }, [isUnlocked]);
  // Re-probe live items: SSE events on each in-flight jobId refresh
  // immediately; the interval is a safety net (30s with SSE, 12s without).
  useEffect(() => {
    if (inFlight.length === 0) return undefined;
    const subs = inFlight.map((h) => watchJobEvents(h.jobId, fetchList)).filter(Boolean);
    const stopPoll = pollBeside(subs, fetchList, 12000, 30000);
    return () => { stopPoll(); subs.forEach((s) => s()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inFlight.length]);

  const erase = async (item) => {
    if (!(await requireUnlock())) return;
    try {
      await del(`/api/realism/${item.id}`);
      notice.success("Deleted");
      fetchList();
    } catch (e) { notice.error(e.message || "Delete failed"); }
  };

  const onDelete = (item) => {
    Modal.confirm({
      title: `Delete "${item.title}"?`,
      content: "The film is deleted for good.",
      okText: "Delete",
      okButtonProps: { danger: true },
      // Not awaited: the question has to be gone before the Vault asks for its password.
      onOk: () => { erase(item); },
    });
  };

  const total       = items.length;
  const vaultCount  = items.filter((i) =>  i.vault).length;

  return (
    <div className="relative min-h-screen w-full bg-bg text-ink-1 page-top pb-24 px-4 sm:px-6 overflow-x-clip">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative z-10 max-w-7xl mx-auto">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h1 ref={followText} className="text-h1 text-ink-1">
              My <span className="serif-accent text-grad">renders</span>
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[17px] text-ink-2">
              {total > 0 && <span><Roll value={total} /> {total === 1 ? "film" : "films"}{isUnlocked && vaultCount > 0 && <>, <Roll value={vaultCount} /> of them in the Vault</>}</span>}
              {inFlight.length > 0 && <span className="text-accent">{inFlight.length} in the making</span>}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!isUnlocked && <Button size="large" variant="subtle" className="max-sm:-ml-4" icon={<LockOutlined />} onClick={() => requireUnlock()}>Show private ones</Button>}
            <Button size="large" onClick={fetchList} loading={refreshing} icon={<ReloadOutlined />}>Refresh</Button>
            <ButtonLink to="/ai/video/realism" size="large" variant="primary" className="max-sm:order-first max-sm:w-full" icon={<PlusOutlined />}>New render</ButtonLink>
          </div>
        </header>

        {loading ? (
          <div className={GRID} aria-label="Loading your renders">{Array.from({ length: 6 }, (_, i) => <Bone key={i} className="aspect-video w-full rounded-[22px]" />)}</div>
        ) : error ? (
          <div role="alert" className="mo-unfold rounded-[28px] bg-accent-rose/10 p-6 sm:p-8">
            <p className="text-xl font-semibold text-ink-1">Your renders could not be loaded</p>
            <p className="mt-2 mb-5 text-[17px] text-ink-1 break-words">{error}</p>
            <Button size="large" variant="primary" onClick={fetchList} loading={refreshing}>Try again</Button>
          </div>
        ) : (items.length === 0 && inFlight.length === 0) ? (
          <div className="vs-panel flex flex-col items-start gap-5 p-6 sm:p-10">
            <p className="max-w-[30ch] text-2xl font-semibold leading-snug text-ink-1">Your first film will show up here by itself.</p>
            <ButtonLink to="/ai/video/realism" size="large" variant="primary">Make one</ButtonLink>
          </div>
        ) : (
          <Arrive how="photo" watch={[...inFlight.map((h) => h.jobId), ...items.map((i) => i.id)]}>
          <div className={GRID}>
            {inFlight.map((h) => (
              <PendingTile key={h.jobId} entry={h} onOpen={() => navigate(`/ai/video/realism/job/${h.jobId}`)} />
            ))}
            {items.map((it) => (
              <Tile
                key={it.id}
                item={it}
                onView={() => setViewing({ url: addressOf(it.url), title: it.title })}
                onLogs={() => it.sourceJobId && navigate(`/ai/video/realism/job/${it.sourceJobId}`)}
                onDelete={isUnlocked ? () => onDelete(it) : undefined}
              />
            ))}
          </div>
          </Arrive>
        )}
      </div>

      <VideoLightbox video={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

function PendingTile({ entry, onOpen }) {
  const text = plainLog(entry.progressMessage) || (entry.status === "queued" ? "Waiting for its turn" : "My graphics card is working");
  return (
    <button type="button" onClick={onOpen} className="vs-job block w-full self-start text-left">
      <div data-theme="dark" className="vs-job-pic">
        <div className="vs-job-wait" style={{ "--hue": "rgb(var(--accent-c))" }}>
          <span className="text-lg font-semibold text-ink-1">{entry.status === "queued" ? "In line" : "Rendering"}</span>
          <span className="mt-1 line-clamp-2 text-sm text-ink-1">{text}</span>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-[15px] font-medium leading-snug text-ink-1" title={entry.title}>{entry.title}</p>
    </button>
  );
}

function Tile({ item, onView, onLogs, onDelete }) {
  const videoRef = useRef(null);
  const [ready, setReady] = useState(false);
  const fullUrl   = addressOf(item.url);

  // #t: a file without a poster then shows a frame instead of black.
  const onEnter = () => { videoRef.current?.play().catch(() => {}); };
  const onLeave = () => { const v = videoRef.current; if (v) { v.pause(); v.currentTime = 0.1; } };

  return (
    <article data-mo-card className="vs-job group" onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <div data-theme="dark" className="vs-job-pic">
        <video ref={videoRef} src={`${fullUrl}#t=0.1`} poster={item.poster ? `${BE_URL}${item.poster}` : undefined} preload="metadata" muted loop playsInline
          onLoadedData={() => setReady(true)} className="h-full w-full object-cover" aria-hidden tabIndex={-1} />
        {!ready && !item.poster && <Bone className="absolute inset-0 !rounded-none" />}
        <button type="button" onClick={onView} aria-label={`Play ${item.title || "video"}`} className="absolute inset-0 grid place-items-center rounded-[22px] text-white">
          <span aria-hidden className="grid h-14 w-14 place-items-center rounded-full bg-black/55 text-2xl transition-opacity duration-200 group-hover:opacity-0"><CaretRightFilled /></span>
        </button>
        {!!item.vault && <span className="pointer-events-none absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white" title="In the Vault"><LockOutlined /></span>}
      </div>
      <p className="mt-3 line-clamp-2 text-[15px] font-medium leading-snug text-ink-1" title={item.title}>{item.title}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm text-ink-2">{[fmtDate(item.createdAt), MODEL[item.model] || item.model, item.resolution, fmtBytes(item.bytes)].filter(Boolean).join(", ")}</p>
        <div className="-mr-3 flex shrink-0">
          {item.sourceJobId && <Button size="large" variant="subtle" className="!w-11 !px-0" onClick={onLogs} title="Job page" aria-label="Job page" icon={<FileSearchOutlined />} />}
          <Button size="large" variant="subtle" className="!w-11 !px-0" title="Save MP4" aria-label="Save MP4" icon={<DownloadOutlined />}
            onClick={() => saveVideo(fullUrl, `${item.title || item.id}.mp4`).catch((e) => notice.error(e.message))} />
          {onDelete && <Button size="large" variant="subtle" className="!w-11 !px-0" onClick={onDelete} title="Delete" aria-label="Delete" icon={<DeleteOutlined />} />}
        </div>
      </div>
    </article>
  );
}

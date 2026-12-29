// /ai/video/realism/library — Library of locally-stored realism renders.
//
// All saved videos live on the BE disk (data/realism-library/) — the
// FE just lists them via /api/realism/list. Vault-aware: anonymous
// users see only public renders, vault-unlocked users see both with
// a fuchsia badge on private rows. Hover-preview tiles, size badge,
// vault-gated delete.

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Modal } from "antd";
import { notice } from "../lib/notice";
import {
  PlayCircleOutlined,
  DownloadOutlined,
  DeleteOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
  EyeOutlined,
  FileSearchOutlined,
  LockOutlined,
  CloudUploadOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import { useVault } from "../contexts/VaultContext";
import ThinkOrb from "../components/loaders/ThinkOrb";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import EmptyState from "../components/redesign/studio/EmptyState";
import { del } from "../api/request";
import { pollBeside, watchJobEvents } from "../lib/jobWatcher";
import { Button } from "../components/ui";
import VideoLightbox from "../components/aiVideo/VideoLightbox";
import saveVideo from "../components/aiVideo/saveVideo";
import { Arrive, Roll } from "../components/redesign/motion";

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

const fmtBytes = (b) => {
  if (!b && b !== 0) return "—";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};
const fmtDate = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString([], {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return iso; }
};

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
      const res = await fetch(`${BE_URL}/api/realism/list`, { headers: vaultHeaders() });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`);
      setItems(body?.data?.items || []);
      // Show in-flight history entries whose jobId isn't yet on the
      // BE list, so the user can see the live render in progress.
      const savedJobIds = new Set((body?.data?.items || []).map((i) => i.sourceJobId || i.id));
      const hist = readHistory();
      const pending = [];
      await Promise.all(hist.map(async (h) => {
        if (savedJobIds.has(h.jobId)) return;
        // Probe AI Video status — if completed/failed we skip, if
        // running we include it on the list as a placeholder.
        try {
          const r = await fetch(`${BE_URL}/api/ai-video/status/${h.jobId}`, { headers: vaultHeaders() });
          const j = await r.json();
          const row = j?.data || j;
          if (row?.status && row.status !== "completed" && row.status !== "failed") {
            pending.push({ ...h, status: row.status, progressMessage: row.progressMessage });
          }
        } catch {}
      }));
      setInFlight(pending);
    } catch (e) { setError(e.message); }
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

  const onDelete = async (item) => {
    Modal.confirm({
      title: `Delete "${item.title}"?`,
      content: "Removes the MP4 from the BE. Cannot be undone.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: async () => {
        const ok = await requireUnlock();
        if (!ok) return;
        try {
          await del(`/api/realism/${item.id}`);
          notice.success("Deleted");
          fetchList();
        } catch (e) { notice.error(e.message || "Delete failed"); }
      },
    });
  };

  const total       = items.length;
  const publicCount = items.filter((i) => !i.vault).length;
  const vaultCount  = items.filter((i) =>  i.vault).length;

  return (
    <div className="relative min-h-screen w-full bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6 overflow-hidden">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-semibold tracking-tight text-3xl sm:text-4xl md:text-5xl text-ink-1">
              My <span className="serif-accent text-grad">renders</span>
            </h1>
            <p className="mt-2 text-sm text-ink-2 flex items-center gap-3 flex-wrap">
              <span><Roll value={total} /> on disk</span>
              <span>·</span>
              <span><Roll value={publicCount} /> public</span>
              {isUnlocked ? (
                <>
                  <span>·</span>
                  <span className="text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]"><Roll value={vaultCount} /> private (vault)</span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]">
                  <LockOutlined /> Private items hidden — unlock vault to see them
                </span>
              )}
              {inFlight.length > 0 && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-accent">
                    <LoadingOutlined spin /> {inFlight.length} rendering
                  </span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/ai/video/realism")}
              className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2 rounded-xl bg-accent-rose hover:opacity-90 text-gray-950 text-sm font-semibold transition-colors"
            >
              <ThunderboltOutlined /> New render
            </button>
            <button
              onClick={fetchList}
              disabled={refreshing}
              title="Refresh"
              aria-label="Refresh"
              className="inline-flex items-center justify-center h-11 w-11 rounded-xl border border-line-strong bg-ink-1/[0.04] hover:bg-ink-1/[0.08] text-ink-1 text-sm"
            >
              <ReloadOutlined spin={refreshing} />
            </button>
          </div>
        </header>

        {loading ? (
          <div className="flex justify-center py-10">
            <ThinkOrb state="searching" label="Loading library…" />
          </div>
        ) : error ? (
          <div className="mo-unfold rounded-2xl border border-line bg-surface-1/60 p-6 text-center">
            <p className="text-sm font-semibold text-ink-1">Couldn’t load your renders</p>
            <p className="mt-1 mb-4 text-sm text-ink-2">{error}</p>
            <Button size="large" onClick={fetchList} loading={refreshing}>Try again</Button>
          </div>
        ) : (items.length === 0 && inFlight.length === 0) ? (
          <EmptyState
            icon={<CloudUploadOutlined />}
            title="No renders yet"
            hint="Head to Realism, type a prompt, hit Generate — finished renders land here automatically."
            example={'Try: "golden-hour portrait, shallow depth of field, 35mm"'}
          />
        ) : (
          <Arrive how="photo" watch={[...inFlight.map((h) => h.jobId), ...items.map((i) => i.id)]}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {inFlight.map((h) => (
              <PendingTile key={h.jobId} entry={h} onOpen={() => navigate(`/ai/video/realism/job/${h.jobId}`)} />
            ))}
            {items.map((it) => (
              <Tile
                key={it.id}
                item={it}
                onView={() => setViewing({ url: `${BE_URL}${it.url}`, title: it.title })}
                onLogs={() => it.sourceJobId && navigate(`/ai/video/realism/job/${it.sourceJobId}`)}
                onDelete={() => onDelete(it)}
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
  return (
    <button
      onClick={onOpen}
      className="text-left rounded-2xl overflow-hidden ring-1 ring-accent/40 bg-accent/[0.04] hover:bg-accent/[0.07] transition-colors"
    >
      <div className="aspect-video bg-bg grid place-items-center">
        <ThinkOrb state="shaping" size={64} label={entry.status || "rendering"} />
      </div>
      <div className="px-3 py-2.5">
        <p className="text-sm font-semibold text-ink-1 line-clamp-2 leading-tight" title={entry.title}>{entry.title}</p>
        <p className="text-[11px] text-accent/80 truncate font-mono" title={entry.progressMessage || "Worker is processing…"}>{entry.progressMessage || "Worker is processing…"}</p>
      </div>
    </button>
  );
}

function Tile({ item, onView, onLogs, onDelete }) {
  const videoRef = useRef(null);
  const fullUrl   = `${BE_URL}${item.url}`;
  const posterUrl = `${BE_URL}${item.poster}`;

  const onEnter = () => {
    const v = videoRef.current;
    if (!v) return;
    try { v.currentTime = 0; v.play().catch(() => {}); } catch {}
  };
  const onLeave = () => {
    const v = videoRef.current;
    if (!v) return;
    try { v.pause(); v.currentTime = 0; } catch {}
  };

  return (
    <div
      data-mo-card
      className={`group relative rounded-2xl overflow-hidden ring-1 transition-[box-shadow] ring-line hover:ring-line-strong`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <div className="aspect-video bg-bg relative">
        <video ref={videoRef} src={fullUrl} poster={posterUrl} preload="metadata" muted loop playsInline className="w-full h-full object-cover" />
        <div className="absolute inset-0 grid place-items-center pointer-events-none opacity-100 group-hover:opacity-0 transition-opacity bg-gradient-to-t from-black/50 via-black/10 to-transparent">
          <PlayCircleOutlined className="text-4xl text-white/80" />
        </div>
        <button type="button" onClick={onView} aria-label={`Play ${item.title || "video"}`} className="absolute inset-0" />
        {item.vault ? (
          <div className="pointer-events-none absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent-fuchsia/20 ring-1 ring-accent-fuchsia/40 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))] text-[10px] font-mono uppercase tracking-[0.18em]">
            <LockOutlined className="text-[9px]" /> vault
          </div>
        ) : null}
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-bg/80 text-ink-1 text-[10px] font-mono">
          {fmtBytes(item.bytes)}
        </div>
        {item.model && (
          <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-bg/80 text-ink-1 text-[10px] font-mono">
            {item.model}
          </div>
        )}
      </div>

      <div className="px-3 py-2.5 bg-bg/40 backdrop-blur-sm">
        <p className="text-sm font-semibold text-ink-1 line-clamp-2 leading-tight" title={item.title}>{item.title}</p>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="text-[11px] text-ink-3 leading-snug flex-1 min-w-0">
            {[item.resolution, item.steps ? `${item.steps} steps` : null, fmtDate(item.createdAt)].filter(Boolean).join(" · ")}
          </p>
          <div className="shrink-0 flex items-center gap-0.5">
            {item.sourceJobId && (
              <button onClick={(e) => { e.stopPropagation(); onLogs(); }} title="Job logs"
                className="inline-flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-md text-ink-2 hover:text-ink-1 hover:bg-surface-2">
                <FileSearchOutlined className="text-[12px]" />
              </button>
            )}
            <button onClick={(e) => { e.stopPropagation(); onView(); }} title="View"
              className="inline-flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-md text-ink-2 hover:text-ink-1 hover:bg-surface-2">
              <EyeOutlined className="text-[12px]" />
            </button>
            <button onClick={() => saveVideo(fullUrl, `${item.title || item.id}.mp4`).catch((e) => notice.error(e.message))} title="Download"
              className="inline-flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-md text-ink-2 hover:text-ink-1 hover:bg-surface-2">
              <DownloadOutlined className="text-[12px]" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); onDelete(); }} title="Delete"
              className="inline-flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-md text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:text-ink-1 hover:bg-accent-rose/20">
              <DeleteOutlined className="text-[12px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// /ai/video/realism/job/:jobId — Detail page for a single realism render.
// Polls /api/ai-video/status/:id every 3 s, shows the full live log
// stream + the finished video. Refresh-safe via the same localStorage
// history table the main Realism page uses.

import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AppstoreOutlined,
  DownloadOutlined,
  ReloadOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  CopyOutlined,
} from "@ant-design/icons";
import { notice } from "../lib/notice";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import { watchJob } from "../lib/jobWatcher";
import { Button, WorkerPanel } from "../components/ui";
import { useWorkerBusy } from "../hooks/useWorkerStatus";
import { workerForProvider } from "../lib/workerStatus";
import saveVideo from "../components/aiVideo/saveVideo";
import { Result, Roll } from "../components/redesign/motion";

const BE_URL = import.meta.env.VITE_BE_URL || "http://localhost:4001";
const HISTORY_KEY = "sid-realism-jobs";

function vaultHeaders() {
  try {
    const t = localStorage.getItem("sid-vault-token");
    return t ? { Authorization: `Bearer ${t}` } : {};
  } catch { return {}; }
}

function readEntry(jobId) {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return list.find((p) => p.jobId === jobId) || null;
  } catch { return null; }
}

export default function RealismJob() {
  const { jobId } = useParams();
  const navigate  = useNavigate();
  const [row, setRow]   = useState(null);
  const [logs, setLogs] = useState([]);
  const [err, setErr]   = useState(null);
  const entry           = readEntry(jobId);
  const pollRef         = useRef(null);

  const fetchOnce = async () => {
    try {
      const res = await fetch(`${BE_URL}/api/ai-video/status/${jobId}`, { headers: vaultHeaders() });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`);
      const r = body?.data || body;
      setRow(r);
      if (Array.isArray(r?.logs)) setLogs(r.logs);
      setErr(null);
      return r;
    } catch (e) { setErr(e.message); return null; }
  };

  // SSE-first watcher (3s poll fallback) — same video-lane events the
  // worker broadcasts for /ai/video jobs.
  useEffect(() => {
    if (!jobId) return undefined;
    pollRef.current = watchJob(jobId, {
      fetchStatus: async () => {
        const res = await fetch(`${BE_URL}/api/ai-video/status/${jobId}`, { headers: vaultHeaders() });
        const body = await res.json();
        if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`);
        return body?.data || body;
      },
      pollMs: 3000,
      isTerminal: (r) => !!r && (r.status === "completed" || r.status === "failed"),
      onUpdate: (r) => {
        if (!r) return;
        setRow(r);
        if (Array.isArray(r.logs)) setLogs(r.logs);
        setErr(null);
      },
      onError: (msg) => { pollRef.current = null; setErr(msg); },
    });
    return () => { if (pollRef.current) { pollRef.current(); pollRef.current = null; } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  const videoUrl = row?.videoUrl || row?.video || null;
  const lost     = !row && !!err;   // unknown id, or the server never answered
  const status   = row?.status   || (lost ? "unavailable" : "queued");
  const isDone   = status === "completed" && !!videoUrl;
  const isFailed = status === "failed" || lost;
  const active   = !isDone && !isFailed;
  const worker   = workerForProvider(row?.provider) || "local";
  useWorkerBusy(active && status === "processing", `${logs.length}${row?.progressMessage}`, worker);

  return (
    <div className="relative min-h-screen w-full bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6 overflow-hidden">
      <AmbientBackdrop hues={["var(--rose)", "var(--cat-ai)"]} />

      <div className="relative z-10 max-w-5xl mx-auto">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-poppins font-black text-2xl sm:text-3xl truncate max-w-2xl" title={entry?.title || jobId}>
              {entry?.title || "Untitled render"}
            </h1>
            <p className="mt-1 text-[11px] text-ink-3 font-mono break-all">
              {jobId}
              <button
                onClick={() => { navigator.clipboard.writeText(jobId).then(() => notice.success("Copied"), () => notice.error("Copy was blocked by the browser")); }}
                aria-label="Copy job id"
                className="inline-grid h-11 w-11 place-items-center text-ink-2 hover:text-ink-1"
              >
                <CopyOutlined />
              </button>
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => navigate("/ai/video/realism/library")}
              className="inline-flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-lg border border-line-strong bg-surface-1/60 hover:bg-surface-2 text-ink-1 text-xs font-semibold"
            >
              <AppstoreOutlined /> Library
            </button>
            <button
              onClick={() => navigate("/ai/video/realism")}
              className="inline-flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-lg bg-accent text-accent-ink hover:opacity-90 text-xs font-semibold"
            >
              New render
            </button>
          </div>
        </header>

        {/* Status banner */}
        <Result on={isDone ? "done" : isFailed ? "failed" : "active"} how="lines" quiet>
        <div className={`mb-5 rounded-card px-5 py-4 ring-1 ${
          isDone   ? "ring-accent-emerald/40 bg-accent-emerald/10" :
          isFailed ? "ring-accent-rose/40 bg-accent-rose/10"       :
                     "ring-accent/40 bg-accent/10"
        }`}>
          <div className="flex items-center gap-3 flex-wrap">
            {active ? (
              <WorkerPanel size="md" source={worker} className="flex-1"
                online="Your render is in line and starts soon."
                working="Your render is running. You can leave this page, it keeps going."
                offline="Your render is saved and starts when it's back.">
                {(row?.progressMessage || row?.message) && (
                  <p className="mt-1 text-xs text-ink-2 break-words">{row.progressMessage || row.message}</p>
                )}
              </WorkerPanel>
            ) : (
              <>
                <span className="text-2xl">
                  {isDone ? <CheckCircleFilled className="text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]" />
                    : <CloseCircleFilled className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" />}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink-1">
                    {isDone ? "Render complete" : lost ? "Couldn’t open this render" : "Render failed"}
                  </p>
                  <p className="text-xs text-ink-2 break-words">
                    {lost ? "The link may be old, or the job was deleted. Your finished renders are in the library."
                      : isFailed ? (row?.error || "The worker reported no reason.")
                      : "Video ready below."}
                  </p>
                </div>
              </>
            )}
            {entry && (
              <div className="text-[10px] text-ink-2 font-mono shrink-0 text-right">
                {entry.model && <p>model · {entry.model}</p>}
                {entry.resolution && <p>{entry.resolution} · {entry.steps} steps</p>}
                {entry.createdAt && <p>{new Date(entry.createdAt).toLocaleString()}</p>}
              </div>
            )}
          </div>
          {err && <p className="mt-2 text-[11px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">{err}</p>}
        </div>
        </Result>

        {/* Video result */}
        {isDone && videoUrl && (
          <div className="mb-5 glass-surface rounded-card overflow-hidden">
            <Result on={videoUrl} how="letterbox"><video src={videoUrl} controls autoPlay muted loop playsInline className="w-full aspect-video bg-bg" /></Result>
            <div className="px-4 py-3 flex items-center gap-3 text-xs">
              <Button variant="primary" size="large" icon={<DownloadOutlined />}
                onClick={() => saveVideo(videoUrl, `${jobId}.mp4`).catch((e) => notice.error(e.message))}>
                Download MP4
              </Button>
              <a
                href={videoUrl} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-lg border border-line-strong hover:bg-surface-2 text-ink-1"
              >
                Open original
              </a>
            </div>
          </div>
        )}

        {/* Live logs */}
        {/* Dark terminal island — worker log stream stays dark in light mode */}
        <div data-theme="dark" className="rounded-card border border-line-strong bg-surface-1 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className={`w-1.5 h-1.5 rounded-full ${isDone ? "bg-accent-emerald" : isFailed ? "bg-accent-rose" : "bg-accent motion-safe:animate-pulse"}`} />
            <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-ink-2">Live · worker · <Roll quiet value={logs.length} /> lines</p>
            <button
              onClick={fetchOnce}
              className="ml-auto text-[10px] font-mono uppercase tracking-[0.18em] text-ink-3 hover:text-ink-1 min-h-[44px]"
            >
              <ReloadOutlined /> refresh
            </button>
          </div>
          {logs.length === 0 ? (
            <p className="text-[11px] text-ink-3 font-mono">{isDone || isFailed ? "No log lines were kept for this job." : "waiting for first log line…"}</p>
          ) : (
            <div className="space-y-1 max-h-[480px] overflow-y-auto pr-1 text-[11px] font-mono leading-snug" data-lenis-prevent>
              {logs.map((line, i) => {
                const msg = typeof line === "string" ? line : (line?.msg ?? line?.message ?? String(line));
                const ts  = typeof line === "object" && line?.ts ? new Date(line.ts) : null;
                const isErr = /error|failed|exception/i.test(msg);
                return (
                  <div key={i} className={`flex gap-2 ${i === logs.length - 1 ? "mo-rise" : ""} ${isErr ? "text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" : "text-ink-2"}`}>
                    {ts && (
                      <span className="text-ink-3 shrink-0">
                        {ts.toLocaleTimeString([], { hour12: false }).slice(3)}
                      </span>
                    )}
                    <span className="break-all">{msg}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// /ai/video/realism/job/:jobId — Detail page for a single realism render.
// Polls /api/ai-video/status/:id every 3 s, shows the full live log
// stream + the finished video. Refresh-safe via the same localStorage
// history table the main Realism page uses.

import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftOutlined, CopyOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { notice } from "../lib/notice";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import { watchJob } from "../lib/jobWatcher";
import { Button } from "../components/ui";
import { workerForProvider } from "../lib/workerStatus";
import StudioTheme from "../components/aiVideo/StudioTheme";
import { Facts, Film, JobLog, JobStage } from "../components/aiVideo/JobParts";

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
  const facts = [
    ["Model", entry?.model], ["Resolution", entry?.resolution], ["Steps", entry?.steps],
    ["Started", entry?.createdAt && new Date(entry.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })],
  ];

  const [head, accent] = isDone ? ["It is", "ready"]
    : lost ? ["No such", "render"]
    : isFailed ? ["That did not", "work"]
    : status === "processing" ? ["Being made", "now"] : ["Waiting for its", "turn"];

  return (
    <StudioTheme>
    <div className="relative min-h-screen w-full bg-bg text-ink-1 page-top pb-24 px-4 sm:px-6 overflow-x-clip">
      <AmbientBackdrop hues={["var(--rose)", "var(--cat-ai)"]} />

      <div className="relative z-10 max-w-5xl mx-auto">
        <header className="mb-8">
          <div className="-ml-3 flex flex-wrap items-center justify-between gap-2">
            <Button size="large" variant="subtle" icon={<ArrowLeftOutlined />} onClick={() => navigate("/ai/video/realism/library")}>My renders</Button>
            <Button size="large" icon={<PlusOutlined />} onClick={() => navigate("/ai/video/realism")}>New render</Button>
          </div>
          <h1 className="mt-3 text-[clamp(2.5rem,5.4vw,4.25rem)] font-semibold leading-none tracking-tight text-ink-1">
            {head} <span className="serif-accent text-grad">{accent}</span>
          </h1>
          {entry?.title && <p className="mt-4 line-clamp-4 max-w-[68ch] text-[17px] leading-relaxed text-ink-2" title={entry.title}>{entry.title}</p>}
        </header>

        <section className="mb-8">
          {isDone ? (
            <Film url={videoUrl} name={`${jobId}.mp4`} autoPlay facts={facts} />
          ) : isFailed ? (
            <div role="alert" className="rounded-[28px] bg-accent-rose/10 p-6 sm:p-8">
              <p className="max-w-[62ch] text-[17px] leading-relaxed text-ink-1 break-words">
                {lost ? "The link may be old, or the job was deleted. Your finished renders are in the library."
                  : row?.error || "The worker gave no reason."}
              </p>
              {err && <p className="mt-2 text-[15px] text-ink-2 break-words">{err}</p>}
            </div>
          ) : (
            <>
              <JobStage film message={row?.progressMessage || row?.message} worker={worker} working={status === "processing"} sign={`${logs.length}${row?.progressMessage}`} />
              <div className="mt-5"><Facts facts={facts} /></div>
              {err && <p role="status" className="mt-4 text-[15px] text-ink-1 break-words">Live updates stopped: {err}. Refresh to check again.</p>}
            </>
          )}
        </section>

        <JobLog logs={logs} live={active} empty={active ? undefined : "No lines were kept for this job."}>
          <Button size="large" variant="subtle" onClick={fetchOnce} icon={<ReloadOutlined />}>Refresh</Button>
        </JobLog>

        <p className="mt-4 flex items-center gap-1 text-sm text-ink-2 break-all">
          Job {jobId}
          <Button size="large" variant="subtle" aria-label="Copy job number" icon={<CopyOutlined />}
            onClick={() => navigator.clipboard.writeText(jobId).then(() => notice.success("Copied"), () => notice.error("Copy was blocked by the browser"))} />
        </p>
      </div>
    </div>
    </StudioTheme>
  );
}

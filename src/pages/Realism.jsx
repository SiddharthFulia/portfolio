// /ai/video/realism — Sandbox / experimental page for Seedance-grade realism.
//
// The point of this page is to teach the user (and us) WHY most
// open-source AI video looks plastic and how to fix it:
//   1. Plain text-to-video gives generic "AI video".
//   2. Image-to-video with a cinematic-quality reference frame +
//      a richly enriched prompt routinely matches Seedance.
//
// Workflow this page enforces:
//   1. User types a basic idea ("a man walking on a wet street at night")
//   2. They pick lens / lighting / grain / tone / motion presets
//   3. We send the base prompt + presets to /api/realism/enrich-prompt
//      which uses Groq to layer in the full cinematic stack (specific
//      physical detail, not buzzwords).
//   4. User can upload a hero image to anchor the first frame (the
//      "image-to-video over text-to-video" secret).
//   5. They submit to the existing /api/ai-video/generate endpoint
//      with the enriched prompt + (optional) hero image URL. We do
//      not touch /api/ai-video logic — we just supply better inputs.
//   6. Result video plays inline + drops into the existing AI Video
//      library on /ai/video.
//
// Future passes can add:
//   - Server-side post-process polish (LUT + grain + chromatic
//     aberration + bloom + subtle motion blur)
//   - PuLID face-consistency upload
//   - RIFE frame interpolation
//   - Real-ESRGAN / SUPIR upscale

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notice } from "../lib/notice";
import { Input } from "antd";
import {
  AppstoreOutlined, CopyOutlined, DownloadOutlined, HighlightOutlined, PictureOutlined, ReloadOutlined, ThunderboltOutlined,
} from "@ant-design/icons";
import { useVault } from "../contexts/VaultContext";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import { watchJob } from "../lib/jobWatcher";
import PcOff from "../components/ai/PcOff";
import { Bone, Button, ButtonLink, Slider, WorkerPulse, WorkerWait } from "../components/ui";
import saveVideo from "../components/aiVideo/saveVideo";
import Monitor from "../components/aiVideo/Monitor";
import LookPreview from "../components/aiVideo/LookPreview";
import { Choice, Field } from "../components/aiVideo/fields";
import { JobLog } from "../components/aiVideo/JobParts";
import { plainLog } from "../components/aiVideo/logText";
import CategoryRail from "../components/redesign/ui/CategoryRail";
import { useLenis } from "../components/redesign/motion/SmoothScroll";
import { Arrive, Result, send } from "../components/redesign/motion";
import "../styles/video-studio.css";
import { followText } from "../components/effects/follow-text";
import { readAnswer, unparsed } from '../lib/plainError';
import { placeOrder } from '../api/order';

const BE_URL = import.meta.env.VITE_BE_URL || "http://localhost:4001";

// Provider catalog — model keys match what local-gpu-worker/worker.py
// recognises (verified from MODEL_VRAM_GB + label table at L444+).
//
// We use provider 'local' (NOT 'optimized') because /api/ai-video
// /generate has a mode-based override that REPLACES the model field
// when provider==='optimized' (default 'balanced' → wan-2.2). 'local'
// lane passes opts.model straight through to the worker. So the
// user's pick of Hunyuan / Wan-I2V / LTX actually lands on the model
// they selected.
const MODELS = [
  { key: "wan-2.1-i2v", label: "Wan 2.1 I2V",   note: "14B, the most natural motion",  duration: 5, provider: "local" },
  { key: "wan-2.2",     label: "Wan 2.2",       note: "5B, faster, text or picture",  duration: 5, provider: "local" },
  { key: "hunyuan",     label: "Hunyuan",       note: "The most cinematic",            duration: 5, provider: "local" },
  { key: "ltx-video",   label: "LTX I2V",       note: "2B, the quickest preview",      duration: 5, provider: "local" },
];

function vaultHeaders() {
  try {
    const t = localStorage.getItem("sid-vault-token");
    return t ? { Authorization: `Bearer ${t}` } : {};
  } catch { return {}; }
}

// The picture the looks are shown on until the visitor brings one.
const STILL = "/media/showreel/still-samurai.webp";

// The camera's dials: a group of presets each, named the way people say it.
const DIALS = [
  { key: "lens", label: "Lens" },
  { key: "lighting", label: "Light" },
  { key: "tone", label: "Colour" },
  { key: "grain", label: "Film" },
  { key: "motion", label: "Camera move" },
];
const NAMES = {
  "35mm-anamorphic": "35 mm anamorphic", "50mm-prime": "50 mm", "85mm-portrait": "85 mm portrait", "wide-24mm": "24 mm wide", macro: "Macro",
  "golden-hour": "Golden hour", "overcast-natural": "Overcast", "practical-night": "Street lamps", "studio-key-fill": "Studio", volumetric: "Sunbeams", "neon-noir": "Neon noir",
  clean: "Digital, clean", "kodak-vision3": "Kodak Vision3", "super-16": "Super 16", "super-8": "Super 8",
  natural: "Natural", "warm-teal": "Teal and orange", desaturated: "Muted", bleach: "Bleach bypass",
  subtle: "Handheld", "slow-push": "Slow push in", orbit: "Orbit", static: "Tripod",
};
const plainLabel = (text) => text.replace(/ · /g, ", ");

export default function Realism() {
  const navigate = useNavigate();
  const { isUnlocked } = useVault();

  const [presets, setPresets] = useState(null);
  const [presetsFailed, setPresetsFailed] = useState(false);
  const [base, setBase]       = useState("");
  const [lens, setLens]         = useState("35mm-anamorphic");
  const [lighting, setLighting] = useState("golden-hour");
  const [grain, setGrain]       = useState("kodak-vision3");
  const [tone, setTone]         = useState("warm-teal");
  const [motion, setMotion]     = useState("subtle");
  const [model, setModel]       = useState("wan-2.1-i2v");
  const [resolution, setResolution] = useState("720p");
  const [steps, setSteps]       = useState(14);
  const [dial, setDial]         = useState("lens");
  const [missing, setMissing]   = useState(false);
  const [enrichResult, setEnrichResult] = useState(null);
  const [enriching, setEnriching]       = useState(false);
  const [heroFile, setHeroFile]         = useState(null);
  const [heroPreview, setHeroPreview]   = useState("");
  const sentHero = useRef(null); // the picture that was uploaded last, and its address
  const heroUrlRef = useRef(null);
  const fileInputRef = useRef(null);

  // Submission + polling state
  const [jobId, setJobId]       = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus]     = useState(null);   // {state, videoUrl, progressMessage}
  const [logs, setLogs]         = useState([]);
  const pollRef = useRef(null);
  const resultRef = useRef(null);
  const promptRef = useRef(null);
  const lenis = useLenis();

  // localStorage key for the realism job history. Reading job IDs
  // from here is what powers the Realism library page.
  const HISTORY_KEY = "sid-realism-jobs";
  const CLOSED_KEY = "sid-realism-closed"; // "Start over" on this job: don't bring it back
  const pushHistory = (entry) => {
    try {
      const prev = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      const next = [entry, ...prev.filter((p) => p.jobId !== entry.jobId)].slice(0, 100);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {}
  };

  const loadPresets = () => {
    setPresetsFailed(false);
    fetch(`${BE_URL}/api/realism/presets`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((b) => setPresets(b?.data || null))
      .catch(() => setPresetsFailed(true));
  };

  useEffect(() => {
    loadPresets();

    // Resume in-flight job from the most recent history entry.
    // If the user refreshed while the worker was still rendering,
    // we re-attach the poll loop so they don't lose context.
    try {
      const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      const top = history[0];
      if (top?.jobId && top.jobId !== localStorage.getItem(CLOSED_KEY)) {
        // Probe status once. If the row says completed/failed we just
        // hydrate the UI without polling. If still running, kick off
        // the poll loop fresh.
        fetch(`${BE_URL}/api/ai-video/status/${top.jobId}`, { headers: vaultHeaders() })
          .then((r) => (r.ok ? r.json() : null))
          .then((body) => {
            const row = body?.data;
            if (!row) return; // gone from the server — nothing to resume
            setJobId(top.jobId);
            if (Array.isArray(row.logs)) setLogs(row.logs);
            if (row.status === "completed" && (row.videoUrl || row.video)) {
              const url = row.videoUrl || row.video;
              if (top.saved) setStatus({ state: "completed", videoUrl: url, progressMessage: "Saved to library." });
              else saveToLibrary(top.jobId, url); // it finished while this tab was closed
            } else if (row.status === "failed") {
              setStatus({ state: "failed", progressMessage: unparsed(row.error) || "The worker gave no reason" });
            } else {
              setStatus({ state: row.status || "processing", progressMessage: row.progressMessage || "Picked up where you left off." });
              beginPoll(top.jobId);
            }
          })
          .catch(() => {});
      }
    } catch {}

    return () => {
      if (heroUrlRef.current) URL.revokeObjectURL(heroUrlRef.current);
      if (pollRef.current) { pollRef.current(); pollRef.current = null; }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const takeHero = (f) => {
    if (!f) return;
    if (!f.type?.startsWith("image/")) { notice.error("Pick an image"); return; }
    if (heroUrlRef.current) URL.revokeObjectURL(heroUrlRef.current);
    const url = URL.createObjectURL(f);
    heroUrlRef.current = url;
    setHeroFile(f);
    setHeroPreview(url);
  };
  const onPickHero = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    takeHero(f);
  };

  const askForPrompt = () => {
    setMissing(true);
    promptRef.current?.focus();
  };

  const onEnrich = async () => {
    if (!base.trim()) { askForPrompt(); return; }
    setEnriching(true);
    try {
      const res = await fetch(`${BE_URL}/api/realism/enrich-prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...vaultHeaders() },
        body: JSON.stringify({ base, lens, lighting, grain, tone, motion }),
      });
      const body = await readAnswer(res);
      if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`);
      setEnrichResult(body?.data || body);
    } catch (err) {
      notice.error(err.message || "Enrich failed");
    } finally {
      setEnriching(false);
    }
  };

  // Upload the hero image first (existing /api/ai-video/upload-image
  // returns a Cloudinary URL we can hand to /generate as imageUrl).
  // Once for each picture: an order that is sent again has to name the same address.
  const uploadHero = async () => {
    if (!heroFile) return "";
    if (sentHero.current?.file === heroFile) return sentHero.current.url;
    const reader = new FileReader();
    const dataUrl = await new Promise((resolve, reject) => {
      reader.onload  = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(heroFile);
    });
    const res = await fetch(`${BE_URL}/api/ai-video/upload-image`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...vaultHeaders() },
      // BE field name is `dataUrl`, not `image` — the handler validates
      // it starts with `data:image/` and forwards to Cloudinary.
      body: JSON.stringify({ dataUrl }),
    });
    const body = await readAnswer(res);
    if (!res.ok) throw new Error(body?.message || "The picture could not be uploaded");
    // postUploadSourceImage returns { url, publicId, bytes, width, height, format }
    // wrapped in the standard `{ status, data }` envelope.
    const url = body?.data?.url || body?.url || "";
    if (url) sentHero.current = { file: heroFile, url };
    return url;
  };

  // `useEnriched` controls which prompt actually ships when the user
  // hits Generate. Two explicit buttons drive it so they can A/B raw
  // vs enriched without losing the rewrite.
  const onSubmit = async (variant /* 'enriched' | 'raw' */) => {
    const finalPrompt = (variant === "raw")
      ? base.trim()
      : (enrichResult?.enriched?.trim() || base.trim());
    if (!finalPrompt) { askForPrompt(); return; }
    if (!isUnlocked && !heroFile) {
      // not a hard block — many AI Video generations are open lane
    }
    setSubmitting(true);
    setStatus({ state: "queued", progressMessage: "Preparing" });
    // on a phone the button sits below the picture
    requestAnimationFrame(() => {
      const el = resultRef.current;
      if (!el || el.getBoundingClientRect().top > 0) return;
      if (lenis) lenis.scrollTo(el, { offset: -130 });
      else el.scrollIntoView();
    });
    try {
      let imageUrl = "";
      if (heroFile) {
        setStatus({ state: "uploading", progressMessage: "Uploading your picture" });
        imageUrl = await uploadHero();
      }
      const m = MODELS.find((x) => x.key === model) || MODELS[0];
      // Negative prompt only travels with the enriched variant — when
      // shipping raw we don't second-guess what the user wrote.
      const negativePrompt = (variant !== "raw" && enrichResult?.negative) ? enrichResult.negative : "";
      const text = JSON.stringify({
        prompt:         finalPrompt,
        negativePrompt,
        provider:       m.provider,
        model:          m.key,
        duration:       m.duration,
        resolution:     resolution,
        aspectRatio:    "16:9",
        steps:          steps,
        imageUrl,
        generateCaption: false,
        silentWake:     true,
      });
      const res = await placeOrder("/api/ai-video/generate", text, (key) => fetch(`${BE_URL}/api/ai-video/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...vaultHeaders(), ...key },
        body: text,
      }));
      const data = await readAnswer(res);
      if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
      const newJobId = data?.data?.jobId || data?.data?.videoId;
      if (!newJobId) throw new Error("The server gave no job number");
      setJobId(newJobId);
      setStatus({ state: "processing", progressMessage: "The job is in line" });
      setLogs([]);
      pushHistory({
        jobId:       newJobId,
        title:       (base || enrichResult.enriched).slice(0, 80),
        model:       m.key,
        resolution,
        steps,
        createdAt:   new Date().toISOString(),
      });
      beginPoll(newJobId);
    } catch (err) {
      setStatus({ state: "failed", progressMessage: err.message });
      notice.error(err.message || "Generate failed");
    } finally {
      setSubmitting(false);
    }
  };

  // Mirror to BE local storage so the Realism library reads from
  // disk, not Cloudinary. Tag with vault if user is unlocked.
  const saveToLibrary = (id, url) => {
    const show = (progressMessage) => setStatus({ state: "completed", videoUrl: url, progressMessage });
    show("Done. Saving to your library…");
    let meta = {};
    try { meta = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]").find((p) => p.jobId === id) || {}; } catch {}
    const text = JSON.stringify({
      url,
      title:      meta.title || "Untitled realism render",
      model:      meta.model || "",
      resolution: meta.resolution || "",
      steps:      meta.steps || null,
      jobId:      id,
    });
    placeOrder("/api/realism/save-from-url", text, (key) => fetch(`${BE_URL}/api/realism/save-from-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...vaultHeaders(), ...key },
      body: text,
    })).then((r) => r.json()).then((body) => {
      if (!body?.status) return show(`Not saved to the library: ${(body?.message || "the server had a problem").replace(/\.$/, "")}. Download it to keep it.`);
      pushHistory({ ...meta, jobId: id, saved: true, ...(body.data?.vault ? { vault: true } : { videoUrl: url }) });
      show("Saved to library.");
    }).catch(() => show("Not saved to the library: can't reach the server. Download it to keep it."));
  };

  const beginPoll = (id) => {
    if (pollRef.current) { pollRef.current(); pollRef.current = null; }
    // SSE-first watcher (3s poll fallback, 15 min hard ceiling).
    pollRef.current = watchJob(id, {
      fetchStatus: async () => {
        const res = await fetch(`${BE_URL}/api/ai-video/status/${id}`, { headers: vaultHeaders() });
        const body = await readAnswer(res);
        if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`);
        return body?.data || body;
      },
      pollMs: 3000,
      maxMs: 15 * 60 * 1000,
      timeoutMessage: "Timed out (>15 min)",
      isTerminal: (row) =>
        !!row && ((row.status === "completed" && (row.videoUrl || row.video)) || row.status === "failed"),
      onUpdate: (row) => {
        // Surface live logs whenever the BE returns them. The
        // /api/ai-video/status/:id endpoint already includes the
        // shared job_logs tail.
        if (Array.isArray(row?.logs)) setLogs(row.logs);
        if (row?.status === "completed" && (row.videoUrl || row.video)) {
          pollRef.current = null;
          const finalUrl = row.videoUrl || row.video;
          saveToLibrary(id, finalUrl);
        } else if (row?.status === "failed") {
          pollRef.current = null;
          setStatus({ state: "failed", progressMessage: unparsed(row.error) || "The worker gave no reason" });
        } else {
          setStatus((prev) => ({
            ...(prev || {}),
            state: row?.status || "processing",
            progressMessage: row?.progressMessage || row?.message || prev?.progressMessage || "Generating…",
          }));
        }
      },
      onError: (msg) => {
        pollRef.current = null;
        setStatus({ state: "failed", progressMessage: msg });
      },
    });
  };

  const reset = () => {
    if (pollRef.current) { pollRef.current(); pollRef.current = null; }
    if (heroUrlRef.current) URL.revokeObjectURL(heroUrlRef.current);
    heroUrlRef.current = null;
    setBase(""); setEnrichResult(null);
    setHeroFile(null); setHeroPreview("");
    try { if (jobId) localStorage.setItem(CLOSED_KEY, jobId); } catch {}
    setJobId(null); setStatus(null); setLogs([]);
  };

  const set = { lens: setLens, lighting: setLighting, grain: setGrain, tone: setTone, motion: setMotion };
  const look = { lens, lighting, grain, tone, motion };
  const picture = heroPreview || STILL;
  const chosen = presets?.[dial]?.find((e) => e.key === look[dial]);
  const running = status && status.state !== "completed" && status.state !== "failed";
  const film = status?.state === "completed" && status.videoUrl;

  // Back to the preview, with the prompt and the look kept.
  const clearStage = () => {
    try { if (jobId) localStorage.setItem(CLOSED_KEY, jobId); } catch {}
    setJobId(null); setStatus(null); setLogs([]);
  };
  const dropHero = () => {
    setHeroFile(null); setHeroPreview("");
    if (heroUrlRef.current) URL.revokeObjectURL(heroUrlRef.current);
    heroUrlRef.current = null;
  };

  return (
    <>
    <div className="relative min-h-screen w-full bg-bg text-ink-1 page-top pb-24 px-4 sm:px-6 overflow-x-clip">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative z-10 max-w-7xl mx-auto">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="min-w-0">
            <h1 ref={followText} className="text-h1 text-ink-1">
              Look <span className="serif-accent text-grad">filmed</span>
            </h1>
            <p className="mt-3 max-w-[52ch] text-[17px] leading-relaxed text-ink-2">
              Say what happens, then choose the lens, the light and the film. The rewrite puts them into the prompt.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <WorkerPulse source="video" />
            <ButtonLink to="/ai/video/realism/library" size="large" icon={<AppstoreOutlined />}>My renders</ButtonLink>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-8">
          {/* The picture with the chosen look, then the render in its place */}
          <div ref={resultRef} className="min-w-0 scroll-mt-32">
            <Monitor aspect="16:9" stage={16 / 9} marks={!film}
              left={film ? status.progressMessage : running ? "Your render" : heroPreview ? "Your picture, roughly graded" : "A still, roughly graded"}
              right={film ? null : `5 s, ${resolution}`}
              media={film
                ? <Result on={status.videoUrl} how="letterbox"><video src={status.videoUrl} controls autoPlay muted loop playsInline /></Result>
                : <LookPreview live src={picture} look={look} alt="" />}>
              {running && (
                <div className="mon-over mon-dim text-center" role="status">
                  <div className="w-full max-w-md space-y-3">
                    {jobId && <WorkerWait source="video" working={status.state === "processing"} sign={`${logs.length}${status.progressMessage}`} />}
                    <p className="text-[15px] leading-relaxed text-ink-1">{plainLog(status.progressMessage)}</p>
                  </div>
                </div>
              )}
              {status?.state === "failed" && (
                <div className="mon-over mon-dim text-center" role="alert">
                  <div className="max-w-md">
                    <p className="text-xl font-semibold text-ink-1">That did not work</p>
                    <p className="mt-2 line-clamp-4 text-[15px] leading-relaxed text-ink-1 break-words">{status.progressMessage}</p>
                    <Button size="large" className="mt-4" onClick={clearStage}>Back to the preview</Button>
                  </div>
                </div>
              )}
            </Monitor>
            {(film || jobId) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {film && <Button variant="primary" size="large" icon={<DownloadOutlined />} onClick={() => saveVideo(status.videoUrl, `${jobId || "realism"}.mp4`).catch((e) => notice.error(e.message))}>Save MP4</Button>}
                {jobId && <Button size="large" onClick={() => navigate(`/ai/video/realism/job/${jobId}`)}>Job page</Button>}
                {film && <Button size="large" onClick={clearStage}>Another shot</Button>}
              </div>
            )}
          </div>

          <section aria-label="Your shot" className="vs-panel min-w-0 lg:self-start">
            <div className="vs-part vs-write">
              <Input.TextArea ref={promptRef} value={base} aria-label="Describe your shot"
                onChange={(e) => { setBase(e.target.value.slice(0, 5000)); setMissing(false); }}
                placeholder="A young woman pauses on a wet city street at night. She looks at her phone, then over her shoulder."
                className="vs-prompt" variant="borderless" autoSize={{ minRows: enrichResult ? 3 : 5, maxRows: 10 }} />
              <div className="mt-3 flex items-center justify-between gap-4 text-sm">
                <p role="status" className="font-semibold text-accent">{missing && "First write what should happen."}</p>
                <span className="shrink-0 tabular-nums text-ink-2">{base.length.toLocaleString()} / 5,000</span>
              </div>
            </div>

            {enrichResult && (
              <div className="vs-part mo-unfold">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h2 className="text-base font-semibold text-ink-1">The rewrite</h2>
                  <Button size="large" variant="subtle" icon={<CopyOutlined />}
                    onClick={() => navigator.clipboard.writeText(enrichResult.enriched).then(() => notice.success("Copied"), () => notice.error("Copy was blocked by the browser"))}>
                    Copy
                  </Button>
                </div>
                <Result on={enrichResult.enriched} how="lines">
                  <div className="max-h-72 overflow-y-auto pr-2 lg:max-h-44" data-lenis-prevent tabIndex={0} role="group" aria-label="The rewritten prompt">
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-1">{enrichResult.enriched}</p>
                    {enrichResult.negative && <p className="mt-4 text-[15px] leading-relaxed text-ink-2"><b className="font-semibold text-ink-1">Kept out: </b>{enrichResult.negative}</p>}
                    {enrichResult.breakdown && (
                      <dl className="mt-4 space-y-2 text-[15px] leading-relaxed">
                        {Object.entries(enrichResult.breakdown).map(([k, v]) => (
                          <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
                            <dt className="font-semibold capitalize text-ink-1">{k}</dt>
                            <dd className="text-ink-2">{String(v)}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                </Result>
              </div>
            )}

            <div className="vs-part space-y-2.5">
              {enrichResult?.enriched ? (
                <>
                  <Button variant="primary" className="vs-go w-full" loading={submitting} icon={<ThunderboltOutlined />} onClick={() => onSubmit("enriched")}>Generate the rewrite</Button>
                  <div className="flex flex-wrap gap-2">
                    <Button size="large" className="flex-1" disabled={submitting} onClick={() => onSubmit("raw")}>Generate as written</Button>
                    <Button size="large" className="flex-1" loading={enriching} onClick={onEnrich}>Rewrite again</Button>
                  </div>
                </>
              ) : (
                <>
                  <Button variant="primary" className="vs-go w-full" loading={enriching} icon={<HighlightOutlined />} onClick={onEnrich}>
                    {enriching ? "Rewriting" : "Rewrite with this look"}
                  </Button>
                  <Button className="vs-go w-full" loading={submitting} onClick={() => onSubmit("raw")}>Generate as written</Button>
                </>
              )}
              <PcOff source="video">The rewrite works, the film waits in line and starts when the PC is back.</PcOff>
              <Button size="large" variant="subtle" className="w-full" onClick={reset}>Start over</Button>
            </div>
          </section>

          {/* The dials of the camera */}
          <section aria-label="The look" className="min-w-0 lg:col-span-2">
            <CategoryRail kind="tabs" marks={false} label="The look" value={dial} onChange={setDial} options={DIALS} panelId="look-tiles" />
            <div id="look-tiles" role="tabpanel" aria-label={DIALS.find((d) => d.key === dial).label} className="mt-4 lg:min-h-[124px]">
              {presets?.[dial] ? (
                <Arrive how="row" watch={dial}>
                <div data-mo-tabs className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
                  {presets[dial].map((e) => (
                    <button key={e.key} type="button" aria-pressed={look[dial] === e.key} title={plainLabel(e.label)} className="look-tile"
                      onClick={(ev) => { if (look[dial] !== e.key) send(ev.currentTarget, promptRef.current?.resizableTextArea?.textArea, { nudge: false }); set[dial](e.key); }}>
                      <LookPreview live={dial === "motion"} src={picture} look={{ [dial]: e.key }} />
                      <span>{NAMES[e.key] || e.key.replace(/-/g, " ")}</span>
                    </button>
                  ))}
                </div>
                </Arrive>
              ) : presetsFailed ? (
                <div className="vs-panel vs-part flex flex-wrap items-center justify-between gap-4">
                  <p className="text-[15px] text-ink-1">The looks could not be loaded. The ones you see here still count.</p>
                  <Button size="large" onClick={loadPresets} icon={<ReloadOutlined />}>Try again</Button>
                </div>
              ) : (
                <Bone className="h-[218px] w-full rounded-[18px] lg:h-[124px]" />
              )}
            </div>
            <p className="mt-3 min-h-[1.5rem] text-[15px] leading-relaxed text-ink-2">{chosen && `In the prompt: ${plainLabel(chosen.label)}.`}</p>
          </section>
        </div>

        <section aria-label="Settings" className="vs-panel mt-6 grid lg:mt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="vs-part" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); takeHero(e.dataTransfer.files?.[0]); }}>
            <h2 className="text-xl font-semibold text-ink-1">Start from a picture</h2>
            <p className="mt-1.5 max-w-[46ch] text-[15px] leading-relaxed text-ink-2">
              The biggest step towards a real look. The model moves your picture instead of inventing every pixel.
            </p>
            {heroPreview ? (
              <div className="mt-5 flex items-center gap-4">
                <Result on={heroPreview} how="focus"><img src={heroPreview} alt="The picture your shot starts from" className="h-24 w-40 rounded-2xl object-cover" /></Result>
                <Button size="large" onClick={dropHero}>Remove</Button>
              </div>
            ) : (
              <Button size="large" className="mt-5" icon={<PictureOutlined />} onClick={() => fileInputRef.current?.click()}>Choose or drop a picture</Button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" aria-label="Picture file" onChange={onPickHero} />
          </div>

          <div className="vs-part space-y-6 border-t border-line lg:!border-l lg:!border-t-0">
            <Field group label="Model">
              <div data-mo-tabs role="group" aria-label="Model" className="grid gap-2.5 sm:grid-cols-2">
                {MODELS.map((m) => (
                  <button key={m.key} type="button" aria-pressed={model === m.key} onClick={() => setModel(m.key)} className="vs-pick picked-glass">
                    <span className="text-[15px] font-semibold text-ink-1">{m.label}</span>
                    <span className="mt-0.5 text-sm leading-snug text-ink-2">{m.note}</span>
                  </button>
                ))}
              </div>
            </Field>
            <div className="grid gap-6 sm:grid-cols-2">
              <Field group label="Resolution"><Choice label="Resolution" options={["480p", "720p", "1080p"]} value={resolution} onChange={setResolution} /></Field>
              <Field group label={`${steps} steps`} note={steps >= 30 ? "1 to 3 minutes" : steps >= 18 ? "Medium" : "Fast"}>
                <Slider min={4} max={60} value={steps} onChange={setSteps} ariaLabelForHandle="Steps" />
              </Field>
            </div>
          </div>
        </section>

        {jobId && logs.length > 0 && <div className="mt-8"><JobLog logs={logs} live={!!running} /></div>}
      </div>
    </div>
    </>
  );
}

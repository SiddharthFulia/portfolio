// /ai/3d/room — AI Room Designer, V2.1 live end-to-end.
//   Upload → POST /api/room/analyze (BE: ffmpeg keyframes → YOLO →
//   Groq critique) → pick catalog items → POST /api/room/render
//   (RabbitMQ room_queue → 5090 worker room_pipeline.py: hero frame →
//   LTX I2V → Cloudinary MP4) → watchJob SSE/poll on
//   /api/room/status/:jobId until mp4Url lands.
// Before there is a video the page shows a drawn room (components/room/
// RoomSketch) that the pieces of the catalogue drop into.
// Jobs persist server-side (room_jobs row) — the ?j= / localStorage
// breadcrumb lets a closed tab resume mid-analyze or mid-render.

import { useEffect, useRef, useState } from "react";
import { CheckOutlined, DownloadOutlined, PlayCircleOutlined, ReloadOutlined, SearchOutlined, UploadOutlined } from "@ant-design/icons";
import { uploadAndAnalyze, startRender, getRoomStatus, newRoomJobId } from "../api/room";
import { watchJob } from "../lib/jobWatcher";
import { saveFile } from "../lib/saveFile";
import PcOff from "../components/ai/PcOff";
import { Button, WorkerPulse } from "../components/ui";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import SplitHeading from "../components/redesign/motion/SplitHeading";
import { Arrive, Result, send } from "../components/redesign/motion";
import { Bench, Panel, Stage } from "../components/vision/Stage";
import { Pair } from "../components/sentinel/Views";
import RoomSketch, { PieceArt } from "../components/room/RoomSketch";
import OrderLog from "../components/order/OrderLog";
import { plain, UNREADABLE, unparsed } from '../lib/plainError';
import "../styles/room.css";

// The pieces to choose from. `slot` is what the reading of the room asks for;
// the worker is told the label. How each one looks is drawn in RoomSketch.
const CATALOG = [
  { id: "lamp-arc",    label: "Brass arc floor lamp",  slot: "Floor lamp",       tone: "warm",    price: "₹6,400" },
  { id: "plant-fid",   label: "Fiddle-leaf fig (XL)",  slot: "Plant",            tone: "green",   price: "₹2,200" },
  { id: "art-mono",    label: "Monochrome canvas set", slot: "Bookshelf or art", tone: "neutral", price: "₹3,800" },
  { id: "shelf-oak",   label: "Oak ladder bookshelf",  slot: "Bookshelf or art", tone: "warm",    price: "₹11,900" },
  { id: "side-walnut", label: "Walnut side table",     slot: "Side table",       tone: "warm",    price: "₹5,500" },
  { id: "lamp-tri",    label: "Tripod floor lamp",     slot: "Floor lamp",       tone: "neutral", price: "₹4,200" },
];

const NAMES = Object.fromEntries(CATALOG.map((c) => [c.id, c.label.toLowerCase()]));

const MAX_VIDEO_MB = 120; // the API's upload limit

const STEPS = ["Film", "Read", "Choose", "Render"];
const STEP_OF = { idle: 0, analyzing: 1, analyzed: 2, rendering: 3, done: 4 };

export default function RoomDesign() {
  const videoRef     = useRef(null);
  const objUrlRef    = useRef(null);

  const [file, setFile]           = useState(null);
  const [previewUrl, setPreview]  = useState("");
  const [sourceUrl, setSourceUrl] = useState("");     // server copy, for resumed jobs
  const [stage, setStage]         = useState("idle");
  // 'idle' | 'analyzing' | 'analyzed' | 'rendering' | 'done'
  const [analysis, setAnalysis]   = useState(null);
  const [picked, setPicked]       = useState(new Set());
  // The pieces in the drawn room. They only become the choice for the real
  // one when the visitor changed them.
  const [sketch, setSketch]       = useState(() => new Set());
  const sketchTouched             = useRef(false);
  const [over, setOver]           = useState(false);  // a file hangs over the picture
  const [jobId, setJobId]         = useState(null);
  const [mp4Url, setMp4Url]       = useState(null);
  const [resumed, setResumed]     = useState(false);  // true if we re-attached
  const [logs, setLogs]           = useState([]);     // live job_logs tail
  const [errorMsg, setErrorMsg]   = useState(null);
  const pollRef                   = useRef(null);
  const submitRef                 = useRef(false);
  const activeJobRef              = useRef(null);     // what the page currently follows

  // Three pieces drop into the drawn room one after the other.
  useEffect(() => {
    const ids = ["art-mono", "plant-fid", "lamp-arc"];
    const timers = ids.map((id, i) => setTimeout(() => {
      if (!sketchTouched.current) setSketch((s) => new Set(s).add(id));
    }, 500 + i * 420));
    return () => timers.forEach(clearTimeout);
  }, []);

  // Clean up object URL + any in-flight job watcher on unmount.
  // pollRef now holds a watchJob stop() function, not an interval id.
  useEffect(() => () => {
    if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
    if (pollRef.current)   pollRef.current();
  }, []);

  // Resume on mount — if a previous session left a jobId in the URL
  // (`?j=room_...`) or localStorage, re-fetch its current state from
  // the BE and rehydrate the UI. Both analyze + render are persisted
  // server-side (room_jobs row), so closing the tab never loses work.
  // Loop:
  //   localStorage `sid-room-active-job` ← latest jobId
  //   URL `?j=jobId` ← shareable / refresh-safe handle
  // Either source wins; URL takes precedence so a deep link works.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const url = new URL(window.location.href);
        const urlJob = url.searchParams.get("j");
        const lsJob  = (typeof localStorage !== "undefined")
                     ? localStorage.getItem("sid-room-active-job")
                     : null;
        const id = urlJob || lsJob;
        if (!id) return;
        const row = await getRoomStatus(id);
        if (cancelled || !row) return;
        if (row.status === "failed") {
          setErrorMsg(plain(row.error) || "Your last room did not work out. Start again with your video.");
          forgetJob();
          return;
        }
        // Rehydrate whatever state we can. We don't have the source
        // file (browser can't recover it), but the analysis + result
        // are server-truth so the user picks up where they left off.
        setJobId(id);
        activeJobRef.current = id;
        if (/^https?:/.test(row.sourceVideoUrl || "")) setSourceUrl(row.sourceVideoUrl);
        if (row.analysis) setAnalysis(row.analysis);
        if (row.pickedItems?.length) {
          setPicked(new Set(row.pickedItems.map((i) => i.id).filter(Boolean)));
        }
        if (Array.isArray(row.logs)) setLogs(row.logs);
        setResumed(true);

        if (row.status === "analyzing") {
          setStage("analyzing");
          beginAnalyzePoll(id);
        } else if (row.status === "rendering") {
          setStage("rendering");
          beginRenderPoll(id);
        } else if (row.status === "completed" && row.mp4Url) {
          setMp4Url(row.mp4Url);
          setStage("done");
        } else if (row.status === "analyzed") {
          setStage("analyzed");
        }
      } catch (err) {
        if (cancelled) return;
        // Unknown id: drop it and start fresh. Any other failure keeps the
        // breadcrumb — the job may still be running on the server.
        if (/not found/i.test(err?.message || "")) forgetJob();
        else setErrorMsg("Couldn't reach the server to resume your last room. Reload the page to try again.");
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mirror the active jobId to URL + localStorage so any close /
  // refresh leaves a resume breadcrumb. Only writes; forgetJob() clears it.
  useEffect(() => {
    if (!jobId || stage === "idle") return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("j", jobId);
      window.history.replaceState(window.history.state, "", url.toString());
      localStorage.setItem("sid-room-active-job", jobId);
    } catch {}
  }, [jobId, stage]);

  const forgetJob = () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("j");
      window.history.replaceState(window.history.state, "", url.toString());
      localStorage.removeItem("sid-room-active-job");
    } catch {}
  };

  // Extracted so both runRender and the resume effect can use the
  // same watch logic. SSE-first via watchJob; falls back to the
  // original 4s polling cadence when the stream isn't available.
  const beginRenderPoll = (id) => {
    if (pollRef.current) pollRef.current();
    pollRef.current = watchJob(id, {
      fetchStatus: (how) => getRoomStatus(id, how),
      pollMs: 4000,
      maxMs: 12 * 60 * 1000,
      timeoutMessage: "The video took longer than 12 minutes, so we stopped waiting. Try again.",
      isTerminal: (row) => !!row && ((row.status === "completed" && row.mp4Url) || row.status === "failed"),
      onUpdate: (row) => {
        if (Array.isArray(row?.logs)) setLogs(row.logs);
        if (row?.status === "completed" && row.mp4Url) {
          pollRef.current = null;
          setMp4Url(row.mp4Url);
          setStage("done");
        } else if (row?.status === "failed") {
          pollRef.current = null;
          setErrorMsg(plain(row.error) || "The video could not be made. Try again.");
          setStage("analyzed");
        }
      },
      onError: (msg) => {
        pollRef.current = null;
        setErrorMsg(plain(msg));
        setStage("analyzed");
      },
    });
  };

  const onPickFile = (f) => {
    if (!f) return;
    if (!f.type.startsWith("video/")) { setErrorMsg("That isn't a video. Use an MP4, MOV or WEBM file."); return; }
    if (f.size > MAX_VIDEO_MB * 1024 * 1024) {
      setErrorMsg(`That video is ${Math.round(f.size / 1024 / 1024)} MB. The limit is ${MAX_VIDEO_MB} MB; a 10–30 second clip is plenty.`);
      return;
    }
    setErrorMsg(null);
    if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
    const url = URL.createObjectURL(f);
    objUrlRef.current = url;
    setFile(f);
    setPreview(url);
    setStage("idle");
    setAnalysis(null);
    setPicked(sketchTouched.current ? new Set(sketch) : new Set());
  };

  const onDrop = (e) => {
    e.preventDefault();
    setOver(false);
    onPickFile(e.dataTransfer?.files?.[0]);
  };

  // V2.0 — hit the real BE /api/room/analyze. The endpoint is
  // synchronous (~10-15s) so the request hangs until the analysis
  // JSON comes back. The UI shows "Reading the room…" the whole time.
  // The BE inserts the room_jobs row BEFORE running the pipeline, so
  // even if the user closes the tab mid-analyze the row is on disk
  // and the analysis completes server-side — the resume effect will
  // pick it up on the next visit.
  const runAnalysis = async () => {
    if (!file || stage === "analyzing" || submitRef.current) return;
    submitRef.current = true;
    // Mint the jobId BEFORE the upload starts so the breadcrumb
    // effect persists it immediately. If the tab closes mid-upload,
    // the next visit can still re-attach via /status/:jobId.
    const newJob = newRoomJobId(file);
    setJobId(newJob);
    activeJobRef.current = newJob;
    setStage("analyzing");
    setErrorMsg(null);
    setResumed(false);
    setLogs([]);

    // The /analyze endpoint is now async: it creates the row,
    // returns the jobId, and runs the pipeline in the background.
    // We poll /status/:jobId every 1.5s for live progress logs +
    // the eventual analysis JSON.
    try {
      const ack = await uploadAndAnalyze(file, { jobId: newJob });
      if (activeJobRef.current !== newJob) return;   // "Start over" during the upload
      if (!ack?.jobId) throw new Error(UNREADABLE);
      beginAnalyzePoll(newJob);
    } catch (err) {
      if (activeJobRef.current !== newJob) return;
      setErrorMsg(plain(err.message) || 'Your video could not be sent. Try again.');
      setStage("idle");
    } finally {
      submitRef.current = false;
    }
  };

  // Watch while analyzing. Faster fallback cadence than render because
  // analyze is short (10-15s) so the user sees each step land.
  const beginAnalyzePoll = (id) => {
    if (pollRef.current) pollRef.current();
    pollRef.current = watchJob(id, {
      fetchStatus: (how) => getRoomStatus(id, how),
      pollMs: 1500,
      maxMs: 90 * 1000,
      timeoutMessage: 'Reading your room took too long. Try again.',
      isTerminal: (row) => !!row && ((row.status === 'analyzed' && row.analysis) || row.status === 'failed'),
      onUpdate: (row) => {
        if (Array.isArray(row?.logs)) setLogs(row.logs);
        if (row?.status === 'analyzed' && row.analysis) {
          pollRef.current = null;
          setAnalysis(row.analysis);
          setStage("analyzed");
        } else if (row?.status === 'failed') {
          pollRef.current = null;
          setErrorMsg(plain(row.error) || 'Your room could not be read just now. Try again in a minute.');
          setStage("idle");
        }
      },
      onError: (msg) => {
        pollRef.current = null;
        setErrorMsg(plain(msg));
        setStage("idle");
      },
    });
  };

  const togglePick = (id) => {
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const toggleSketch = (id) => {
    sketchTouched.current = true;
    setSketch((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  // V2.1 — dispatch the render through the queue, then poll
  // /api/room/status/:jobId every 4s until status becomes
  // 'completed' (mp4Url set) or 'failed'. Worker reports back via
  // /api/gpu-worker/room-{progress,complete,failed}.
  const runRender = async () => {
    if (!jobId) {
      setErrorMsg('Let your room be read first.');
      return;
    }
    if (stage === "rendering" || submitRef.current) return;
    const items = CATALOG.filter((c) => picked.has(c.id));
    if (items.length === 0) return;
    submitRef.current = true;
    setStage("rendering");
    setMp4Url(null);
    setErrorMsg(null);
    try {
      await startRender(jobId, items);
    } catch (err) {
      setErrorMsg(plain(err.message) || 'The video could not be started. Try again.');
      setStage("analyzed");
      return;
    } finally {
      submitRef.current = false;
    }
    beginRenderPoll(jobId);
  };

  const reset = () => {
    if (pollRef.current) { pollRef.current(); pollRef.current = null; }
    if (objUrlRef.current) { URL.revokeObjectURL(objUrlRef.current); objUrlRef.current = null; }
    activeJobRef.current = null;
    submitRef.current = false;
    forgetJob();
    setFile(null);
    setPreview("");
    setSourceUrl("");
    setStage("idle");
    setAnalysis(null);
    setPicked(new Set());
    setJobId(null);
    setMp4Url(null);
    setErrorMsg(null);
    setResumed(false);
    setLogs([]);
  };

  // A resumed job has no local file, but its panel, logs and buttons must
  // still be there.
  const working = !!file || (!!jobId && stage !== "idle");

  const clip = previewUrl || sourceUrl;
  const count = picked.size;
  const fileInput = useRef(null);
  const chooseFile = (
    <input ref={fileInput} type="file" accept="video/*" className="hidden" tabIndex={-1} aria-label="Room video"
      onChange={(e) => { onPickFile(e.target.files?.[0]); e.target.value = ""; }} />
  );

  const result = mp4Url && (
    <Result on={mp4Url} how="letterbox"><video src={mp4Url} controls playsInline loop className={clip ? "" : "sight-fill object-contain"} aria-label="Your room, pictured new" /></Result>
  );
  const doneDock = (
    <>
      {mp4Url && <Button variant="primary" size="large" icon={<DownloadOutlined />} onClick={() => saveFile(mp4Url, "room-redesign.mp4")}>Save the video</Button>}
      <Button size="large" icon={<ReloadOutlined />} onClick={reset}>Start over</Button>
    </>
  );

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <div className="sight-font relative mx-auto max-w-container px-5 sm:px-6">
        <header className="flex flex-col gap-x-10 gap-y-6 lg:flex-row lg:items-end lg:justify-between">
          <SplitHeading as="h1" text="Film your room, *picture it new*"
            className="max-w-[15ch] text-h1" />
          <Steps at={STEP_OF[stage]} />
        </header>

        {resumed && jobId && (
          <div className="mo-unfold mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-ink-1/[0.05] py-2 pl-5 pr-2 text-[15px]">
            <span className="min-w-0 flex-1 basis-60">This is your room from last time. The server kept working while you were away.</span>
            <Button variant="subtle" onClick={reset} className="!min-h-[44px]">Start a new one</Button>
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="mo-unfold mt-5 rounded-2xl bg-rose-500/[0.12] px-5 py-4 text-[16px] font-medium">{errorMsg}</p>
        )}

        <div className="mt-6 space-y-4 lg:space-y-5">
          {!working && (
            <>
              <Bench
                stage={
                  <Stage ratio="8 / 5" className="film" data-over={over || undefined}
                    onDragOver={(e) => { e.preventDefault(); setOver(true); }}
                    onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }}
                    onDrop={onDrop}
                    dock={
                      <>
                        {chooseFile}
                        <Button variant="primary" size="large" icon={<UploadOutlined />} onClick={() => fileInput.current.click()}>Choose a room video</Button>
                        <p className="min-w-0 flex-1 basis-48 text-[15px] leading-snug text-ink-2">Turn slowly for 10 to 30 seconds. MP4, MOV or WEBM, up to {MAX_VIDEO_MB} MB.</p>
                        <PcOff source="room" className="w-full !text-left">Reading your room works, the new picture of it comes when the PC is back.</PcOff>
                      </>
                    }>
                    <RoomSketch picked={sketch} names={NAMES} />
                    <p className="sight-note">Only a drawing. Yours starts with a video.</p>
                    {over && <div className="film-drop">Let go to use this video</div>}
                  </Stage>
                }
                panel={
                  <Panel>
                    <h2 className="text-[20px] font-bold tracking-tight">Put something in</h2>
                    <div className="mt-4 grid flex-1 auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                      {CATALOG.map((item) => <Item key={item.id} item={item} on={sketch.has(item.id)} onToggle={() => toggleSketch(item.id)} />)}
                    </div>
                  </Panel>
                }
              />
              <HowItWorks />
            </>
          )}

          {working && stage !== "done" && (
            <Bench
              stage={
                <Stage id="room-clip" ratio="16 / 10" dock={
                  <>
                    {stage === "analyzed" && (
                      <Button variant="primary" size="large" icon={<PlayCircleOutlined />} onClick={runRender} disabled={count === 0}>
                        {count ? `Render with ${count} ${count === 1 ? "piece" : "pieces"}` : "Choose a piece first"}
                      </Button>
                    )}
                    {file && (stage === "idle" || stage === "analyzed") && (
                      <Button variant={stage === "idle" ? "primary" : "secondary"} size="large" icon={<SearchOutlined />} onClick={runAnalysis}>
                        {stage === "analyzed" ? "Read it again" : "Read my room"}
                      </Button>
                    )}
                    {stage === "analyzing" && <p className="px-1 text-[16px] font-medium">Reading your room. This takes about 15 seconds.</p>}
                    {stage === "rendering" && <WorkerPulse source="room" className="wp-wrap px-1" labels={{ online: "My PC is on. Your room is being rendered.", offline: "My PC is off. The render starts when it's back." }} />}
                    <Button variant="subtle" size="large" icon={<ReloadOutlined />} onClick={reset} className="sm:ml-auto">Start over</Button>
                  </>
                }>
                  {clip ? (
                    <Result on={!!analysis} how="pass" quiet>
                      <video ref={videoRef} src={clip} controls playsInline loop className="sight-fill object-contain" aria-label="Your room" />
                    </Result>
                  ) : (
                    <>
                      <RoomSketch picked={picked} names={NAMES} />
                      <p className="sight-note">Your clip isn&apos;t here any more. What was read from it is.</p>
                    </>
                  )}
                  {(stage === "analyzing" || stage === "rendering") && <div aria-hidden className="room-scan" />}
                </Stage>
              }
              panel={
                <Panel>
                  {stage === "analyzing" || stage === "rendering"
                    ? <Progress logs={logs} stage={stage} />
                    : analysis
                      ? <Reading analysis={analysis} />
                      : <Ready file={file} />}
                </Panel>
              }
            />
          )}
          {(stage === "rendering" || stage === "done") && <OrderLog queue="room" job={jobId} state={stage === "done" ? "completed" : "processing"} />}

          {stage === "done" && (clip
            ? <Pair leftName="Your room" rightName="Pictured new" dock={doneDock} right={result}
                left={<video src={clip} controls muted playsInline loop aria-label="Your room" />} />
            : <Stage ratio="16 / 9" dock={doneDock}>{result}</Stage>
          )}

          {analysis && (stage === "analyzed" || stage === "rendering" || stage === "done") && (
            <Panel>
              <h2 className="text-h2">{stage === "analyzed" ? "Choose what goes in" : "What it was asked to add"}</h2>
              <Arrive how="photo">
                <div className="mt-4 grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
                  {CATALOG.map((item) => (
                    <Item key={item.id} item={item} on={picked.has(item.id)}
                      why={(analysis.missing || []).find((m) => m.label === item.slot)?.why}
                      // A piece that is picked goes into the room.
                      onToggle={(e) => { if (!picked.has(item.id)) send(e.currentTarget.querySelector("svg"), document.getElementById("room-clip"), { nudge: false }); togglePick(item.id); }} />
                  ))}
                </div>
              </Arrive>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

function Item({ item, on, why, onToggle }) {
  return (
    <Button variant="subtle" aria-pressed={on} onClick={onToggle} className="room-item">
      <span className="room-photo">
        <PieceArt id={item.id} />
        {on && <span className="room-check mo-pop"><CheckOutlined /></span>}
      </span>
      <span className="block px-3 pb-3 pt-2.5">
        <b className="block text-[15px] font-semibold leading-tight text-ink-1">{item.label}</b>
        <span className="mt-1 block text-[14px] leading-snug text-ink-2">{why || item.price}</span>
      </span>
    </Button>
  );
}

function Steps({ at }) {
  return (
    <ol className="room-steps w-full max-w-[460px] lg:mb-1.5">
      {STEPS.map((name, i) => (
        <li key={name} data-at={i < at ? "done" : i === at ? "now" : "next"} aria-current={i === at ? "step" : undefined}>{name}</li>
      ))}
    </ol>
  );
}

function Ready({ file }) {
  return (
    <>
      <h2 className="text-panel">Is this the whole room?</h2>
      <p className="mt-3 text-[16px] leading-relaxed text-ink-2">The reading only knows what the video shows. Every wall once is enough.</p>
      <dl className="mt-6 divide-y divide-line text-[15px]">
        <div className="flex justify-between gap-4 py-3"><dt className="text-ink-2">File</dt><dd className="min-w-0 truncate font-semibold" title={file?.name}>{file?.name || "Your saved clip"}</dd></div>
        {file && <div className="flex justify-between gap-4 py-3"><dt className="text-ink-2">Size</dt><dd className="font-semibold tabular-nums">{(file.size / 1024 / 1024).toFixed(1)} MB</dd></div>}
      </dl>
      <p className="mt-auto pt-6 text-[15px] leading-relaxed text-ink-2">It stays on your device until you press the button.</p>
    </>
  );
}

// The last lines the job wrote, so the wait is never blank: reading takes
// 10-15 s, rendering 1-3 minutes.
function Progress({ logs, stage }) {
  const tail = (logs || []).slice(-12);
  return (
    <>
      <h2 className="text-[20px] font-bold tracking-tight">{stage === "analyzing" ? "What it is doing" : "On my PC"}</h2>
      {tail.length === 0 ? (
        <p className="mt-3 text-[15px] text-ink-2">Waiting for the first line.</p>
      ) : (
        <ol data-lenis-prevent className="mt-3 max-h-[420px] space-y-2.5 overflow-y-auto pr-1 text-[15px] leading-snug">
          {tail.map((line, i) => {
            const msg = typeof line === "string" ? line : (line?.msg ?? line?.message ?? String(line));
            const ts = typeof line === "object" && line?.ts ? new Date(line.ts) : null;
            const last = i === tail.length - 1;
            return (
              <li key={i} className={`flex gap-3 ${last ? "mo-rise font-medium text-ink-1" : "text-ink-2"}`}>
                {ts && <span className="shrink-0 tabular-nums text-ink-3">{ts.toLocaleTimeString([], { hour12: false }).slice(3)}</span>}
                <span className="min-w-0 break-words">{unparsed(msg)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

function Reading({ analysis }) {
  const detected = analysis.detected || [];
  const missing = analysis.missing || [];
  return (
    <Result on how="lines">
      <div>
        <h2 className="text-panel first-letter:uppercase">{analysis.roomType || "Your room"}</h2>
        {analysis.toneNotes?.length > 0 && <p className="mt-2 text-[16px] leading-relaxed text-ink-2 first-letter:uppercase">{analysis.toneNotes.join(", ")}.</p>}
        {detected.length > 0 && (
          <>
            <h3 className="mt-6 text-[16px] font-bold">Seen in the video</h3>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {detected.map((d) => (
                <li key={d.label} className="mo-pop rounded-xl bg-ink-1/[0.06] px-3 py-1.5 text-[15px]" title={`${Math.round(d.conf * 100)}% sure`}>{d.label}</li>
              ))}
            </ul>
          </>
        )}
        {missing.length > 0 && (
          <>
            <h3 className="mt-6 text-[16px] font-bold">What could go in{analysis.spaceGapPct ? `, with ${analysis.spaceGapPct}% of the view empty` : ""}</h3>
            <ul className="mt-1 divide-y divide-line">
              {missing.map((m) => (
                <li key={m.label} className="py-2.5 text-[15px] leading-snug"><b className="font-semibold">{m.label}</b><span className="block text-ink-2 first-letter:uppercase">{m.why}</span></li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Result>
  );
}

function HowItWorks() {
  const steps = [
    ["It reads the room", "Six pictures from your video are searched for furniture. A language model then says what the room is missing."],
    ["You choose", "Each piece comes with the reason it was suggested. Nothing goes in without you."],
    ["My PC imagines it", "It gets one picture of your room and the names of your pieces, and makes a short video from them. It has a will of its own, so the result can differ."],
  ];
  return (
    <ol className="grid gap-x-10 gap-y-7 pt-6 md:grid-cols-3">
      {steps.map(([title, text]) => (
        <li key={title}>
          <h2 className="text-[20px] font-bold tracking-tight">{title}</h2>
          <p className="mt-2 max-w-[38ch] text-[16px] leading-relaxed text-ink-2">{text}</p>
        </li>
      ))}
    </ol>
  );
}

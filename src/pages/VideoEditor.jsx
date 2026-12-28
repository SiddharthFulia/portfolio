// /ai/video/edit — Simple multi-clip in-browser editor.
//
// Drop one or more clips, trim each, choose join order, pick an
// aspect / custom crop, set quality + FPS, drop in music, hit Save.
// The BE concatenates → crops → encodes → writes to the library.
//
// All editing decisions are tiny JSON (start/end/order/crop/aspect/
// quality/fps/musicVolume) sent alongside the source files in one
// multipart POST. ffmpeg does all the heavy work server-side.

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, Upload } from "antd";
import { notice } from "../lib/notice";
import {
  InboxOutlined,
  ScissorOutlined,
  PlayCircleOutlined,
  AppstoreOutlined,
  ReloadOutlined,
  CloudUploadOutlined,
  SaveOutlined,
  SoundOutlined,
  PicCenterOutlined,
  CheckCircleFilled,
  PlusOutlined,
  MenuOutlined,
  CloseOutlined,
  ThunderboltOutlined,
  HourglassOutlined,
} from "@ant-design/icons";
import { useVault } from "../contexts/VaultContext";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";

const { Dragger } = Upload;

const BE_URL = import.meta.env.VITE_BE_URL || "http://localhost:4001";
const MAX_BYTES = 500 * 1024 * 1024;

const ASPECT_OPTIONS = [
  { key: "source", label: "Source", note: "Keep original" },
  { key: "16:9",   label: "16:9",   note: "YouTube" },
  { key: "9:16",   label: "9:16",   note: "Reels / Shorts" },
  { key: "1:1",    label: "1:1",    note: "Instagram" },
  { key: "4:5",    label: "4:5",    note: "Feed post" },
  { key: "custom", label: "Custom", note: "Draw a box" },
];

const QUALITY_OPTIONS = [
  { key: "fast",     label: "Fast",     crf: 26, preset: "veryfast", note: "Smaller file" },
  { key: "balanced", label: "Balanced", crf: 22, preset: "medium",   note: "Default" },
  { key: "high",     label: "High",     crf: 18, preset: "slow",     note: "Sharper" },
  { key: "max",      label: "Max",      crf: 14, preset: "slow",     note: "Heaviest" },
];

const FPS_OPTIONS = [
  { key: "source", label: "Source", note: "Don’t touch" },
  { key: "24",     label: "24",     note: "Cinematic" },
  { key: "30",     label: "30",     note: "Standard" },
  { key: "60",     label: "60",     note: "Smooth"  },
  { key: "120",    label: "120",    note: "Slow-mo source" },
];

function vaultHeaders() {
  try {
    const t = localStorage.getItem("sid-vault-token");
    return t ? { Authorization: `Bearer ${t}` } : {};
  } catch { return {}; }
}

const fmtTime = (sec) => {
  if (!Number.isFinite(sec)) return "—:—";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

// trims move in tenths, so show them
const fmtTrim = (sec) => (Number.isFinite(sec) ? `${fmtTime(sec)}.${Math.floor((sec % 1) * 10)}` : fmtTime(sec));

const fmtBytes = (b) => {
  if (!b && b !== 0) return "—";
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

// Each clip: { id, file, url, duration, trimStart, trimEnd,
//              trimMode: 'keep'|'remove' }
//   'keep'   — output = [trimStart, trimEnd] (default)
//   'remove' — output = [0, trimStart] + [trimEnd, duration]
function newClipFromFile(file) {
  const url = URL.createObjectURL(file);
  return {
    id: crypto.randomUUID(),
    file,
    url,
    name:      file.name,
    bytes:     file.size,
    duration:  0,
    trimStart: 0,
    trimEnd:   0,
    trimMode:  "keep",
  };
}

// Length + frame size, read before the clip is ever previewed: the server
// needs the length of every clip, not only of the ones that were opened.
function readMeta(url) {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => resolve({ duration: v.duration || 0, width: v.videoWidth, height: v.videoHeight });
    v.onerror = () => resolve(null);
    v.src = url;
  });
}

const isVideo = (f) => f.type?.startsWith("video/") || /\.(mp4|mov|webm|mkv)$/i.test(f.name);

export default function VideoEditor() {
  const navigate = useNavigate();
  const { isUnlocked } = useVault();

  const videoRef    = useRef(null);
  const audioUrlRef = useRef(null);

  const [clips, setClips]         = useState([]);
  const [picked, setActiveIdx]    = useState(0);
  const activeIdx = Math.max(0, Math.min(picked, clips.length - 1));
  const [aspect, setAspect]       = useState("source");
  const [customCrop, setCustomCrop] = useState(null);
  const [drawing, setDrawing]     = useState(false);
  const drawStartRef = useRef(null);
  const cropLayerRef = useRef(null);
  const [musicFile, setMusicFile] = useState(null);
  const [musicPreview, setMusicPreview] = useState("");
  const [musicVolume, setMusicVolume]   = useState(0.7);
  const [quality, setQuality]   = useState("balanced");
  const [fps, setFps]           = useState("source");
  const [title, setTitle]       = useState("");
  const [saving, setSaving]     = useState(false);
  const [savedItem, setSavedItem] = useState(null);

  const activeClip = clips[activeIdx] || null;
  const frameRatio = activeClip?.width ? activeClip.width / activeClip.height : 16 / 9;

  useEffect(() => () => {
    clips.forEach((c) => { if (c.url) URL.revokeObjectURL(c.url); });
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const acceptClip = (f) => {
    if (!f) return false;
    if (!isVideo(f)) { notice.error("Pick a video file"); return false; }
    if (f.size > MAX_BYTES) { notice.error(`File over 500 MB (${fmtBytes(f.size)})`); return false; }
    const clip = newClipFromFile(f);
    setClips((prev) => [...prev, clip]);
    setActiveIdx(clips.length);
    setTitle((t) => t || f.name.replace(/\.[^.]+$/, "").slice(0, 80));
    setSavedItem(null);
    readMeta(clip.url).then((m) => {
      if (m?.duration) { updateClip(clip.id, { ...m, trimEnd: m.duration }); return; }
      removeClip(clip.id);
      notice.error(`This browser can’t read ${f.name}. Convert it to MP4 and try again.`);
    });
    return false;
  };

  const acceptMusic = (f) => {
    if (!f) return false;
    if (!f.type?.startsWith("audio/")) { notice.error("Pick an audio file"); return false; }
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    const url = URL.createObjectURL(f);
    audioUrlRef.current = url;
    setMusicFile(f);
    setMusicPreview(url);
    return false;
  };

  const reset = () => {
    clips.forEach((c) => { if (c.url) URL.revokeObjectURL(c.url); });
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
    setClips([]); setActiveIdx(0);
    setAspect("source"); setCustomCrop(null);
    setMusicFile(null); setMusicPreview(""); setMusicVolume(0.7);
    setQuality("balanced"); setFps("source");
    setTitle(""); setSavedItem(null);
  };

  const confirmReset = () => Modal.confirm({
    title: "Start over?",
    content: "Every clip, trim and setting on this page is cleared. Edits already in your library stay.",
    okText: "Start over", okButtonProps: { danger: true }, cancelText: "Keep editing", centered: true,
    onOk: reset,
  });

  const removeClip = (id) => {
    const ix = clips.findIndex((c) => c.id === id);
    setClips((prev) => {
      const gone = prev.find((c) => c.id === id);
      if (gone?.url) URL.revokeObjectURL(gone.url);
      return prev.filter((c) => c.id !== id);
    });
    // stay on the same clip; on the previous one if the open clip was removed last
    setActiveIdx((cur) => (ix !== -1 && (ix < cur || cur >= clips.length - 1) ? Math.max(0, cur - 1) : cur));
  };

  const moveClip = (idx, dir) => {
    if (idx + dir < 0 || idx + dir >= clips.length) return;
    setClips((prev) => {
      const next = [...prev];
      const ni = idx + dir;
      if (ni < 0 || ni >= next.length) return prev;
      [next[idx], next[ni]] = [next[ni], next[idx]];
      return next;
    });
    setActiveIdx((cur) => (cur === idx ? idx + dir : cur === idx + dir ? idx : cur));
  };

  const updateClip = (id, patch) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const seekPreview = (t) => {
    const v = videoRef.current;
    if (v) try { v.currentTime = Math.max(0, Math.min(activeClip?.duration || 0, t)); } catch {}
  };

  // Custom crop drawing
  const eventPct = (e) => {
    const layer = cropLayerRef.current;
    if (!layer) return { x: 0, y: 0 };
    const r = layer.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.max(0, Math.min(1, (cx - r.left) / r.width)),
      y: Math.max(0, Math.min(1, (cy - r.top)  / r.height)),
    };
  };
  const onCropDown = (e) => {
    if (aspect !== "custom") return;
    e.preventDefault();
    const p = eventPct(e); drawStartRef.current = p;
    setCustomCrop({ x: p.x, y: p.y, w: 0, h: 0 }); setDrawing(true);
  };
  const onCropMove = (e) => {
    if (!drawing || !drawStartRef.current) return;
    e.preventDefault();
    const p = eventPct(e), s = drawStartRef.current;
    setCustomCrop({
      x: Math.min(s.x, p.x), y: Math.min(s.y, p.y),
      w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y),
    });
  };
  const onCropUp = () => {
    if (!drawing) return;
    setDrawing(false);
    setCustomCrop((c) => (!c || c.w < 0.02 || c.h < 0.02) ? null : c);
  };

  const onSave = async () => {
    if (clips.length === 0) return;
    setSaving(true);
    try {
      const fd = new FormData();
      clips.forEach((c) => fd.append("clips", c.file, c.name));
      if (musicFile) fd.append("music", musicFile);
      fd.append("title",       title || "Untitled edit");
      fd.append("aspectRatio", aspect);
      fd.append("quality",     quality);
      fd.append("fps",         fps);
      fd.append("musicVolume", String(musicVolume));
      const segments = clips.map((c) => ({
        trimStart: c.trimStart || 0,
        trimEnd:   c.trimEnd   || c.duration || 0,
        duration:  c.duration  || 0,
        trimMode:  c.trimMode  || "keep",
      }));
      fd.append("segments", JSON.stringify(segments));
      if (aspect === "custom" && customCrop) {
        fd.append("cropX", String(customCrop.x));
        fd.append("cropY", String(customCrop.y));
        fd.append("cropW", String(customCrop.w));
        fd.append("cropH", String(customCrop.h));
      }

      const res = await fetch(`${BE_URL}/api/edit/process`, {
        method: "POST", body: fd, headers: { ...vaultHeaders() },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || `Save failed: ${res.status}`);
      const item = body?.data || body;
      setSavedItem(item);
      notice.success("Saved to your library");
    } catch (e) {
      notice.error(e.message || "Save failed");
    } finally { setSaving(false); }
  };

  const totalKeptSec = useMemo(() => {
    return clips.reduce((acc, c) => {
      const d = c.duration || 0;
      const s = c.trimStart || 0;
      const e = c.trimEnd   || d;
      if (c.trimMode === "remove") return acc + s + (d - e);
      return acc + Math.max(0, e - s);
    }, 0);
  }, [clips]);

  return (
    <div className="relative min-h-screen w-full bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6 overflow-hidden">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">~/ai/video/edit · ffmpeg on the server</p>
            <h1 className="mt-2 font-semibold tracking-tight text-3xl sm:text-4xl md:text-5xl text-ink-1">
              Trim · join · crop · <span className="serif-accent text-grad">render</span>
            </h1>
            <p className="mt-2 text-sm text-ink-2 max-w-2xl">
              Drop one or many clips, trim each one (keep a section, or cut a section
              out), reorder, set the output aspect or draw a custom crop, choose quality
              + fps, drop in music, save. The server runs ffmpeg and the finished MP4 lands
              in your library.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => navigate("/ai/video/edit/advanced")}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg border border-accent-rose/40 bg-accent-rose/10 hover:bg-accent-rose/20 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] font-semibold transition-colors"
            >
              Timeline editor →
            </button>
            <button
              onClick={() => navigate("/ai/video/edit/library")}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg border border-line-strong bg-ink-1/[0.04] hover:bg-ink-1/[0.08] text-ink-1 font-semibold transition-colors"
            >
              <AppstoreOutlined /> My Library
            </button>
          </div>
        </header>

        {clips.length === 0 ? (
          <Dragger
            accept="video/*"
            multiple
            maxCount={20}
            beforeUpload={acceptClip}
            showUploadList={false}
            className="!bg-ink-1/[0.02] !border-line hover:!border-accent-rose/40 rounded-3xl"
          >
            <p className="ant-upload-drag-icon !text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">
              <InboxOutlined style={{ fontSize: 56, color: "var(--rose)" }} />
            </p>
            <p className="ant-upload-text !text-ink-1 !text-lg !font-semibold">
              Drag one or many videos, or click to pick
            </p>
            <p className="ant-upload-hint !text-ink-2 !text-xs mt-2">
              MP4 · MOV · WEBM · MKV  ·  max 500 MB per file
            </p>
          </Dragger>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            {/* Preview + per-clip trim */}
            <div className="lg:col-span-3 space-y-4">
              <div className="relative rounded-2xl overflow-hidden ring-1 ring-line bg-bg aspect-video">
                {activeClip ? (
                  <video
                    ref={videoRef}
                    key={activeClip.id}
                    src={activeClip.url}
                    controls={aspect !== "custom"}
                    playsInline
                    className="w-full h-full object-contain bg-bg"
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center text-ink-3 text-sm">
                    Pick a clip to preview
                  </div>
                )}
                {aspect === "custom" && activeClip && (
                  <div
                    ref={cropLayerRef}
                    // exactly over the picture, not the letterbox: the server crops the frame
                    style={{ aspectRatio: frameRatio, [frameRatio >= 16 / 9 ? "width" : "height"]: "100%" }}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-crosshair touch-none"
                    onMouseDown={onCropDown} onMouseMove={onCropMove}
                    onMouseUp={onCropUp} onMouseLeave={onCropUp}
                    onTouchStart={onCropDown} onTouchMove={onCropMove} onTouchEnd={onCropUp}
                  >
                    {customCrop && (
                      <>
                        <div className="absolute inset-0 pointer-events-none" style={{
                          background: `linear-gradient(rgba(0,0,0,0.55),rgba(0,0,0,0.55))`,
                          clipPath:   `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 ${customCrop.y*100}%, ${customCrop.x*100}% ${customCrop.y*100}%, ${customCrop.x*100}% ${(customCrop.y+customCrop.h)*100}%, ${(customCrop.x+customCrop.w)*100}% ${(customCrop.y+customCrop.h)*100}%, ${(customCrop.x+customCrop.w)*100}% ${customCrop.y*100}%, 0 ${customCrop.y*100}%)`,
                        }} />
                        <div className="absolute ring-2 ring-accent-rose pointer-events-none" style={{
                          left: `${customCrop.x*100}%`, top: `${customCrop.y*100}%`,
                          width: `${customCrop.w*100}%`, height: `${customCrop.h*100}%`,
                          boxShadow: "0 0 0 1px rgba(0,0,0,0.6) inset",
                        }}>
                          {[{t:0,l:0},{t:0,r:0},{b:0,l:0},{b:0,r:0}].map((c, i) => (
                            <span key={i} className="absolute w-2.5 h-2.5 bg-accent-rose rounded-sm" style={{
                              top: c.t!=null?'-5px':undefined, bottom: c.b!=null?'-5px':undefined,
                              left: c.l!=null?'-5px':undefined, right: c.r!=null?'-5px':undefined,
                            }} />
                          ))}
                        </div>
                      </>
                    )}
                    {!customCrop && (
                      <div className="absolute inset-0 grid place-items-center pointer-events-none">
                        <div className="rounded-xl px-3 py-1.5 bg-bg/80 ring-1 ring-accent-rose/40 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-[11px] font-mono uppercase tracking-[0.2em]">
                          Click + drag to crop
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Trim panel for the active clip */}
              {activeClip && (
                <div className="rounded-2xl ring-1 ring-line bg-ink-1/[0.03] p-5">
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <ScissorOutlined className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" />
                    <p className="text-sm font-semibold text-ink-1">
                      Clip {activeIdx + 1} · {activeClip.name.length > 28 ? activeClip.name.slice(0, 26) + "…" : activeClip.name}
                    </p>
                    <div className="ml-auto inline-flex items-center gap-1 text-[11px]">
                      <button
                        onClick={() => updateClip(activeClip.id, { trimMode: "keep" })}
                        className={`px-3 min-h-[44px] rounded-md ${activeClip.trimMode === "keep" ? "bg-accent-rose/20 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] ring-1 ring-accent-rose/40" : "text-ink-2 hover:text-ink-1"}`}
                      >
                        Keep
                      </button>
                      <button
                        onClick={() => updateClip(activeClip.id, { trimMode: "remove" })}
                        className={`px-3 min-h-[44px] rounded-md ${activeClip.trimMode === "remove" ? "bg-accent-rose/20 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] ring-1 ring-accent-rose/40" : "text-ink-2 hover:text-ink-1"}`}
                        title="Cut the section out, save the rest"
                      >
                        Cut out
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-ink-3 mb-2">
                    {activeClip.trimMode === "remove"
                      ? "We cut THIS range out and stitch the rest together."
                      : "We keep THIS range and drop the rest."}
                    {" "}Range: {fmtTrim(activeClip.trimStart)} → {fmtTrim(activeClip.trimEnd || activeClip.duration)}
                  </p>
                  <label className="block text-[10px] uppercase tracking-[0.18em] font-mono text-ink-3 mb-1">
                    Start · {fmtTrim(activeClip.trimStart)}
                  </label>
                  <input
                    type="range" min={0} max={Math.max(1, activeClip.duration)} step={0.1}
                    value={activeClip.trimStart}
                    onChange={(e) => {
                      const v = Math.min(parseFloat(e.target.value), (activeClip.trimEnd || activeClip.duration) - 0.1);
                      updateClip(activeClip.id, { trimStart: v }); seekPreview(v);
                    }}
                    className="w-full accent-accent-rose"
                  />
                  <label className="block text-[10px] uppercase tracking-[0.18em] font-mono text-ink-3 mt-3 mb-1">
                    End · {fmtTrim(activeClip.trimEnd || activeClip.duration)}
                  </label>
                  <input
                    type="range" min={0} max={Math.max(1, activeClip.duration)} step={0.1}
                    value={activeClip.trimEnd || activeClip.duration}
                    onChange={(e) => {
                      const v = Math.max(parseFloat(e.target.value), activeClip.trimStart + 0.1);
                      updateClip(activeClip.id, { trimEnd: v }); seekPreview(v);
                    }}
                    className="w-full accent-accent-rose"
                  />
                </div>
              )}

              {/* Music */}
              <div className="rounded-2xl ring-1 ring-line bg-ink-1/[0.03] p-5">
                <div className="flex items-center gap-2 mb-3">
                  <SoundOutlined className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" />
                  <p className="text-sm font-semibold text-ink-1">Music · optional</p>
                  {musicFile && (
                    <button
                      onClick={() => { setMusicFile(null); setMusicPreview(""); if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current); audioUrlRef.current = null; }}
                      className="ml-auto min-h-[44px] px-2 text-[11px] text-ink-2 hover:text-ink-1"
                    >Remove</button>
                  )}
                </div>
                {!musicFile ? (
                  <Dragger
                    accept="audio/*" maxCount={1} beforeUpload={acceptMusic} showUploadList={false}
                    className="!bg-ink-1/[0.02] !border-line hover:!border-accent-rose/40 !rounded-xl"
                  >
                    <p className="ant-upload-drag-icon !text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]"><CloudUploadOutlined style={{ fontSize: 28, color: "var(--rose)" }} /></p>
                    <p className="ant-upload-text !text-ink-1 !text-sm">Drop a music track here</p>
                    <p className="ant-upload-hint !text-ink-3 !text-[11px] mt-1">MP3 · WAV · M4A · OGG</p>
                  </Dragger>
                ) : (
                  <div>
                    <p className="text-xs text-ink-2 truncate" title={musicFile.name}>{musicFile.name} · {fmtBytes(musicFile.size)}</p>
                    <audio src={musicPreview} controls className="w-full mt-2" />
                    <label className="block text-[10px] uppercase tracking-[0.18em] font-mono text-ink-3 mt-3 mb-1">
                      Mix level · {Math.round(musicVolume * 100)}%
                    </label>
                    <input type="range" min={0} max={1} step={0.05} value={musicVolume}
                      onChange={(e) => setMusicVolume(parseFloat(e.target.value))} className="w-full accent-accent-rose" />
                  </div>
                )}
              </div>
            </div>

            {/* Right stack */}
            <div className="lg:col-span-2 space-y-5">
              {/* Clip list */}
              <div className="rounded-2xl ring-1 ring-line bg-ink-1/[0.03] p-5">
                <div className="flex items-center gap-2 mb-3">
                  <MenuOutlined className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" />
                  <p className="text-sm font-semibold text-ink-1">Clips · {clips.length}</p>
                  <span className="ml-auto text-[11px] text-ink-3">
                    output ≈ {fmtTime(totalKeptSec)}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {clips.map((c, i) => (
                    <li
                      key={c.id}
                      onClick={() => setActiveIdx(i)}
                      className={`group flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                        activeIdx === i ? "bg-accent-rose/10 ring-1 ring-accent-rose/40" : "hover:bg-ink-1/[0.04] ring-1 ring-transparent"
                      }`}
                    >
                      <span className="w-6 text-center text-[11px] font-mono text-ink-2">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-ink-1 truncate" title={c.name}>{c.name}</p>
                        <p className="text-[10px] text-ink-3 font-mono">
                          {fmtTime((c.duration || 0))} · {c.trimMode === "remove" ? "cut" : "keep"} {fmtTime(c.trimStart)}–{fmtTime(c.trimEnd || c.duration)}
                        </p>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); moveClip(i, -1); }}
                        disabled={i === 0} aria-label={`Move clip ${i + 1} up`}
                        className="h-11 w-9 sm:h-8 sm:w-8 rounded text-sm text-ink-2 hover:text-ink-1 hover:bg-surface-2 disabled:opacity-30" title="Move up">↑</button>
                      <button onClick={(e) => { e.stopPropagation(); moveClip(i, +1); }}
                        disabled={i === clips.length - 1} aria-label={`Move clip ${i + 1} down`}
                        className="h-11 w-9 sm:h-8 sm:w-8 rounded text-sm text-ink-2 hover:text-ink-1 hover:bg-surface-2 disabled:opacity-30" title="Move down">↓</button>
                      <button onClick={(e) => { e.stopPropagation(); removeClip(c.id); }}
                        aria-label={`Remove clip ${i + 1}`}
                        className="h-11 w-9 sm:h-8 sm:w-8 text-[11px] rounded-md text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:text-ink-1 hover:bg-accent-rose/20" title="Remove">
                        <CloseOutlined />
                      </button>
                    </li>
                  ))}
                </ul>
                <label className="mt-3 block cursor-pointer">
                  <input type="file" accept="video/*" multiple className="hidden"
                    onChange={(e) => { Array.from(e.target.files || []).forEach(acceptClip); e.target.value = ""; }} />
                  <span className="block text-center px-3 py-3 rounded-lg border border-dashed border-line-strong text-[11px] text-ink-2 hover:text-ink-1 hover:bg-ink-1/[0.04]">
                    <PlusOutlined /> Add another clip
                  </span>
                </label>
              </div>

              {/* Title */}
              <div className="rounded-2xl ring-1 ring-line bg-ink-1/[0.03] p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] font-mono text-ink-3 mb-2">Title</p>
                <input value={title} onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title (saved in your library)"
                  className="w-full min-h-[44px] bg-ink-1/[0.03] ring-1 ring-line focus:ring-accent-rose/40 outline-none rounded-lg px-3 py-2 text-sm text-ink-1 placeholder:text-ink-3" />
              </div>

              {/* Aspect ratio */}
              <div className="rounded-2xl ring-1 ring-line bg-ink-1/[0.03] p-5">
                <div className="flex items-center gap-2 mb-3"><PicCenterOutlined className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" /><p className="text-sm font-semibold text-ink-1">Aspect ratio</p></div>
                <div className="grid grid-cols-3 gap-2">
                  {ASPECT_OPTIONS.map((a) => {
                    const active = aspect === a.key;
                    return (
                      <button key={a.key} onClick={() => setAspect(a.key)}
                        className={`px-3 py-2 rounded-lg text-left transition-[box-shadow,background-color] ring-1 ${active ? "ring-accent-rose bg-accent-rose/15" : "ring-line bg-ink-1/[0.02] hover:bg-ink-1/[0.05]"}`}>
                        <p className={`text-xs font-mono ${active ? "text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" : "text-ink-1"}`}>{a.label}</p>
                        <p className="text-[10px] text-ink-3">{a.note}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quality */}
              <div className="rounded-2xl ring-1 ring-line bg-ink-1/[0.03] p-5">
                <div className="flex items-center gap-2 mb-3"><ThunderboltOutlined className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" /><p className="text-sm font-semibold text-ink-1">Quality</p></div>
                <div className="grid grid-cols-4 gap-2">
                  {QUALITY_OPTIONS.map((q) => {
                    const active = quality === q.key;
                    return (
                      <button key={q.key} onClick={() => setQuality(q.key)}
                        className={`px-2 py-2 rounded-lg text-center transition-[box-shadow,background-color] ring-1 ${active ? "ring-accent-rose bg-accent-rose/15" : "ring-line bg-ink-1/[0.02] hover:bg-ink-1/[0.05]"}`}>
                        <p className={`text-[11px] font-mono ${active ? "text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" : "text-ink-1"}`}>{q.label}</p>
                        <p className="text-[9px] text-ink-3 truncate">{q.note}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* FPS */}
              <div className="rounded-2xl ring-1 ring-line bg-ink-1/[0.03] p-5">
                <div className="flex items-center gap-2 mb-3"><HourglassOutlined className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" /><p className="text-sm font-semibold text-ink-1">Frame rate</p></div>
                <div className="grid grid-cols-5 gap-2">
                  {FPS_OPTIONS.map((f) => {
                    const active = fps === f.key;
                    return (
                      <button key={f.key} onClick={() => setFps(f.key)}
                        className={`px-1 py-2 min-h-[44px] rounded-lg text-center transition-[box-shadow,background-color] ring-1 ${active ? "ring-accent-rose bg-accent-rose/15" : "ring-line bg-ink-1/[0.02] hover:bg-ink-1/[0.05]"}`}>
                        <p className={`text-[11px] font-mono ${active ? "text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]" : "text-ink-1"}`}>{f.label}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Save */}
              <div className="rounded-2xl ring-1 ring-accent-rose/30 bg-gradient-to-br from-accent-rose/10 to-accent/5 p-5">
                <p className="text-[10px] uppercase tracking-[0.18em] font-mono text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] mb-2">Save</p>
                <p className="text-xs text-ink-2 mb-4">
                  {clips.length === 1
                    ? `Renders 1 clip (${fmtTime(totalKeptSec)})`
                    : `Joins ${clips.length} clips (${fmtTime(totalKeptSec)} total)`}
                  {aspect !== "source" ? `, ${aspect !== "custom" ? aspect : customCrop ? "custom crop" : "no crop drawn yet"}` : ""}
                  {fps !== "source" ? `, ${fps} fps` : ""}
                  {`, ${quality} quality`}
                  {musicFile ? ", + music" : ""}.
                </p>
                <button
                  onClick={onSave}
                  disabled={saving || totalKeptSec <= 0}
                  className="w-full inline-flex min-h-[44px] items-center justify-center gap-2 px-5 py-3 rounded-xl bg-accent-rose hover:opacity-90 disabled:bg-surface-2 disabled:text-ink-3 text-gray-950 font-bold text-sm transition-colors"
                >
                  {saving ? <ReloadOutlined spin /> : <SaveOutlined />}
                  {saving ? "Rendering…" : "Save to library"}
                </button>
                <button onClick={confirmReset} disabled={saving} className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-xl border border-line-strong text-ink-2 hover:text-ink-1 hover:bg-ink-1/[0.04] text-xs">
                  Start over
                </button>
                {totalKeptSec <= 0 && clips.every((c) => c.duration) && (
                  <p className="mt-3 text-xs text-ink-2 text-center">Every second is cut out. Shorten a cut to save.</p>
                )}
                {!isUnlocked && (
                  <p className="mt-3 text-xs text-ink-2 text-center">
                    Logged out — saves are public. Vault login for private saves.
                  </p>
                )}
              </div>

              {savedItem && (
                <div className="rounded-2xl ring-1 ring-accent-emerald/40 bg-accent-emerald/10 p-5 text-center">
                  <CheckCircleFilled className="text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] text-2xl mb-2" />
                  <p className="text-sm text-ink-1 font-semibold">Saved to your library</p>
                  <p className="text-[11px] text-ink-2 mt-1">{savedItem.title} · {fmtBytes(savedItem.bytes)}</p>
                  <button onClick={() => navigate("/ai/video/edit/library")} className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-accent-emerald hover:opacity-90 text-gray-950 text-xs font-bold">
                    <PlayCircleOutlined /> Open library
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// /edit/advanced — Full multi-track timeline editor (OpenReel).
//
// The simple ffmpeg editor at /edit handles 90 % of common edits
// (trim + crop + music) and writes straight into the library. This
// advanced lane gives you the full CapCut-style timeline experience:
// multi-track video / audio / text, keyframes, color grading, chroma
// key, transitions, all WebCodecs / WebGPU client-side.
//
// Since OpenReel runs entirely in the browser it doesn't post back
// to our BE — when you click Export inside the editor the MP4
// downloads to your machine. The companion "Import from device"
// button on /edit/library then pushes that file up to your library
// so the two editors share a single saved-videos collection.
//
// Re-build the embedded editor after upstream pulls:
//   pnpm install && pnpm build
//   replace portfolio/public/video-editor-advanced/* with apps/web/dist/*

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FullscreenOutlined,
  FullscreenExitOutlined,
  AppstoreOutlined,
  CloudUploadOutlined,
  PlusCircleOutlined,
  ScissorOutlined,
  SoundOutlined,
  PicCenterOutlined,
  MobileOutlined,
  ExportOutlined,
  ImportOutlined,
} from "@ant-design/icons";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";

export default function VideoEditorAdvanced() {
  const navigate = useNavigate();
  const frameWrapRef = useRef(null);
  const [isFullscreen,   setIsFullscreen]   = useState(false);
  const [startHintOpen, setStartHintOpen]   = useState(true);

  const toggleFullscreen = async () => {
    const wrap = frameWrapRef.current;
    if (!wrap) return;
    try {
      if (!document.fullscreenElement) {
        if (wrap.requestFullscreen) await wrap.requestFullscreen();
        else if (wrap.webkitRequestFullscreen) wrap.webkitRequestFullscreen();
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch (_) {}
  };

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "F11" || ((e.ctrlKey || e.metaKey) && e.key === ".")) {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="relative min-h-screen w-full bg-bg text-ink-1 pt-20 sm:pt-24 pb-10 px-3 sm:px-5 overflow-hidden">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative z-10 max-w-[1500px] mx-auto">
        {!isFullscreen && (
          <header className="mb-3 flex items-end justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <p className="eyebrow">~/edit/advanced</p>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] px-2 py-0.5 rounded-full bg-accent/10 border border-accent/30 text-accent">
                  <span className="w-1 h-1 rounded-full bg-accent motion-safe:animate-pulse" />
                  Multi-track · WebCodecs + WebGPU
                </span>
              </div>
              <h1 className="font-semibold tracking-tight text-2xl sm:text-3xl md:text-4xl text-ink-1">
                Full <span className="serif-accent text-grad">timeline</span> · keyframes · color · effects
              </h1>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                onClick={() => navigate("/edit")}
                className="inline-flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-lg border border-line-strong bg-surface-1/60 hover:bg-surface-2 text-ink-1 transition-colors"
              >
                ← Simple editor
              </button>
              <button
                onClick={() => navigate("/edit/library")}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-accent text-accent-ink hover:opacity-90 font-semibold transition-[opacity]"
              >
                <AppstoreOutlined /> My Library
              </button>
            </div>
          </header>
        )}

        <div
          ref={frameWrapRef}
          className={`relative overflow-hidden border border-line-strong bg-bg ${
            isFullscreen ? "rounded-none w-screen h-screen" : "rounded-2xl"
          }`}
          style={isFullscreen ? undefined : { height: "calc(100vh - 170px)", minHeight: "560px" }}
        >
          <iframe
            src="/video-editor-advanced/index.html"
            title="OpenReel Editor"
            className="absolute inset-0 w-full h-full border-0"
            allow="clipboard-read; clipboard-write; web-share; camera; microphone; display-capture; encrypted-media"
          />

          {startHintOpen && (
            <>
              <div className="absolute top-16 left-3 z-10 max-w-[min(420px,calc(100%-40px))] pointer-events-none">
                <div data-theme="dark" className="glass-surface rounded-2xl px-4 py-3 shadow-2xl pointer-events-auto">
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 w-9 h-9 rounded-xl bg-accent/15 border border-accent/40 grid place-items-center text-accent">
                      <CloudUploadOutlined />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink-1 flex items-center gap-1.5">
                        Start here
                        <PlusCircleOutlined className="text-accent text-[12px]" />
                      </p>
                      <p className="text-[12px] text-ink-2 leading-relaxed mt-0.5">
                        Click <strong className="text-accent">+ Import Media</strong> in the
                        Media panel on the left ↓ — or drag a file onto the editor.
                      </p>
                      <p className="text-[11px] text-ink-2 mt-1.5">
                        When you&apos;re done, click <strong>Export</strong> inside the editor.
                        The MP4 saves to your downloads, then open My Library and click{" "}
                        <strong>Import from device</strong> to add it to your collection.
                      </p>
                    </div>
                    <button
                      onClick={() => setStartHintOpen(false)}
                      className="shrink-0 -mt-1 -mr-1 w-7 h-7 rounded-md text-ink-2 hover:text-ink-1 hover:bg-surface-2 grid place-items-center"
                      aria-label="Dismiss"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
              <div
                aria-hidden
                className="absolute left-4 top-44 z-10 text-accent pointer-events-none"
                style={{ animation: "advHintArrow 1.4s ease-in-out infinite" }}
              >
                <svg width="36" height="42" viewBox="0 0 36 42" fill="none">
                  <path d="M18 4 L18 32 M6 22 L18 34 L30 22"
                    stroke="currentColor" strokeWidth="3.5"
                    strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <style>{`
                @keyframes advHintArrow {
                  0%, 100% { transform: translateY(0); opacity: 1; }
                  50%      { transform: translateY(8px); opacity: 0.65; }
                }
              `}</style>
            </>
          )}

          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit fullscreen (Esc)" : "Fullscreen (F11)"}
            className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-lg
                       glass-surface text-ink-1 hover:text-accent text-xs font-semibold"
          >
            {isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
            {isFullscreen ? "Exit" : "Fullscreen"}
          </button>
        </div>

        {!isFullscreen && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-ink-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-1/60 border border-line">
              <ScissorOutlined className="text-accent" /> Multi-track timeline
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-1/60 border border-line">
              Cut · Split · Trim · Ripple-delete
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-1/60 border border-line">
              <PicCenterOutlined className="text-accent" /> Crop · Rotate · Scale · Keyframes
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-1/60 border border-line">
              Transitions · Color grading · Chroma key
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-1/60 border border-line">
              <SoundOutlined className="text-accent" /> Audio mixing · Fades · EQ
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-1/60 border border-line">
              Text overlays · Fonts · Effects
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-1/60 border border-line">
              <MobileOutlined className="text-accent" /> Mobile-ready
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-1/60 border border-line">
              <ExportOutlined className="text-accent" /> Export → <ImportOutlined /> bring it back
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

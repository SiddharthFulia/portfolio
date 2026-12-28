// /ai/video/edit/advanced — Full multi-track timeline editor (OpenReel).
//
// The simple ffmpeg editor at /ai/video/edit handles 90 % of common edits
// (trim + crop + music) and writes straight into the library. This
// advanced lane gives you the full CapCut-style timeline experience:
// multi-track video / audio / text, keyframes, color grading, chroma
// key, transitions, all WebCodecs / WebGPU client-side.
//
// Since OpenReel runs entirely in the browser it doesn't post back
// to our BE — when you click Export inside the editor the MP4
// downloads to your machine. The companion "Import from device"
// button on /ai/video/edit/library then pushes that file up to your library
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
  ScissorOutlined,
  SoundOutlined,
  PicCenterOutlined,
  ExportOutlined,
} from "@ant-design/icons";
import { Button } from "../components/ui";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";

// OpenReel refuses phones, tablets and anything narrower than 768px. Asked
// once: unmounting the editor on a later resize would throw the edit away.
const editorFits = () =>
  !/android|iphone|ipad|ipod|mobile|tablet/i.test(navigator.userAgent) && window.innerWidth >= 820;

export default function VideoEditorAdvanced() {
  const navigate = useNavigate();
  const frameWrapRef = useRef(null);
  const [isFullscreen,   setIsFullscreen]   = useState(false);
  const [fits] = useState(editorFits);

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
    <div className="relative min-h-screen w-full bg-bg text-ink-1 page-top [--page-top:1rem] pb-10 px-3 sm:px-5 overflow-hidden">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative z-10 max-w-[1500px] mx-auto">
        {!isFullscreen && (
          <header className="mb-3 flex items-end justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <p className="eyebrow">~/ai/video/edit/advanced</p>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] px-2 py-0.5 rounded-full bg-accent/10 border border-accent/30 text-accent">
                  <span className="w-1 h-1 rounded-full bg-accent motion-safe:animate-pulse" />
                  Multi-track · WebCodecs + WebGPU
                </span>
              </div>
              <h1 className="font-semibold tracking-tight text-2xl sm:text-3xl md:text-4xl text-ink-1">
                Full <span className="serif-accent text-grad">timeline</span> · keyframes · color · effects
              </h1>
            </div>
            <div className="flex items-center gap-2 text-xs flex-wrap">
              {fits && (
                <button
                  onClick={toggleFullscreen}
                  title="Fullscreen (F11)"
                  className="inline-flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-lg border border-line-strong bg-surface-1/60 hover:bg-surface-2 text-ink-1 transition-colors"
                >
                  <FullscreenOutlined /> Fullscreen
                </button>
              )}
              <button
                onClick={() => navigate("/ai/video/edit")}
                className="inline-flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-lg border border-line-strong bg-surface-1/60 hover:bg-surface-2 text-ink-1 transition-colors"
              >
                ← Simple editor
              </button>
              <button
                onClick={() => navigate("/ai/video/edit/library")}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-accent text-accent-ink hover:opacity-90 font-semibold transition-[opacity]"
              >
                <AppstoreOutlined /> My Library
              </button>
            </div>
          </header>
        )}

        {fits ? (
          <div
            ref={frameWrapRef}
            className={`relative overflow-hidden border border-line-strong bg-bg ${
              isFullscreen ? "rounded-none w-screen h-screen" : "rounded-2xl"
            }`}
            style={isFullscreen ? undefined : { height: "calc(100dvh - var(--ai-top, 90px) - 100px)", minHeight: "560px" }}
          >
            {/* A bar of its own: floating over the frame it hid the editor's Export button. */}
            {isFullscreen && (
              <div className="absolute inset-x-0 top-0 h-11 flex items-center justify-end px-2 border-b border-line">
                <button
                  onClick={toggleFullscreen}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[44px] text-ink-1 hover:text-accent text-xs font-semibold"
                >
                  <FullscreenExitOutlined /> Exit fullscreen
                </button>
              </div>
            )}
            <iframe
              src="/video-editor-advanced/index.html"
              title="OpenReel Editor"
              className={`absolute left-0 bottom-0 w-full border-0 ${isFullscreen ? "h-[calc(100%-2.75rem)]" : "h-full"}`}
              allow="clipboard-read; clipboard-write; web-share; camera; microphone; display-capture; encrypted-media; fullscreen"
            />
          </div>
        ) : (
          <div className="rounded-2xl border border-line-strong bg-surface-1 p-6 sm:p-10 text-center">
            <h2 className="text-lg font-semibold text-ink-1">The timeline editor needs a computer</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-2 max-w-md mx-auto">
              It runs in a wide browser window on a laptop or desktop. The simple
              editor trims, crops and adds music right here.
            </p>
            <Button variant="primary" size="large" className="mt-5 !min-h-[44px]" onClick={() => navigate("/ai/video/edit")}>
              Open the simple editor
            </Button>
          </div>
        )}

        {!isFullscreen && fits && (
          <p className="mt-3 text-[13px] leading-relaxed text-ink-2">
            <ExportOutlined className="text-accent" /> <strong className="font-semibold text-ink-1">Export</strong> in
            the editor saves the MP4 to your downloads. To keep it here, open My Library and choose Import from device.
          </p>
        )}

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
          </div>
        )}
      </div>
    </div>
  );
}

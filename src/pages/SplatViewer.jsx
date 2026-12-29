// /ai/3d/splat — In-browser Gaussian splat viewer + editor.
//
// Backed by PlayCanvas SuperSplat (https://superspl.at/editor) —
// a production-grade splat editor self-hosted at /supersplat/.
// The embedded editor opens directly into a sample scene if the
// iframe URL carries a `?load=<url>&filename=<name>` query (which
// SuperSplat reads on boot — see src/main.ts loadList handling).
// We use that hook to wire our three pre-cached samples (bonsai /
// truck / garden) into one-click chips.
//
// To re-build the embedded editor after upstream pulls:
//   npm install && npm run build
//   copy dist/* into portfolio/public/supersplat/

import { useEffect, useRef, useState } from "react";
import {
  ExperimentOutlined,
  ThunderboltOutlined,
  DesktopOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
} from "@ant-design/icons";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import SplitHeading from "../components/redesign/motion/SplitHeading";
import { Result } from "../components/redesign/motion";

const BE_URL = import.meta.env.VITE_BE_URL || "http://localhost:4001";

// Sample scenes pre-staged on the BE under data/splat-cache/.
// SuperSplat reads the absolute URL from its `load` query param
// and ingests it through its normal import pipeline (auto-detects
// the format from the filename extension).
const SAMPLES = [
  {
    slug: "bonsai",
    label: "Bonsai",
    note: "Mip-NeRF 360 · ~4 MB · fastest first-load",
  },
  {
    slug: "truck",
    label: "Truck",
    note: "TanksAndTemples · ~28 MB",
  },
  {
    slug: "garden",
    label: "Garden",
    note: "Mip-NeRF 360 benchmark scene · ~72 MB",
  },
];

const editorHref = (slug) => {
  if (!slug) return "/supersplat/index.html";
  const fileUrl = `${BE_URL}/api/splat-sample/${slug}.ksplat`;
  return `/supersplat/index.html?load=${encodeURIComponent(fileUrl)}&filename=${encodeURIComponent(`${slug}.ksplat`)}`;
};

export default function SplatViewer() {
  const boxRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeSlug,   setActiveSlug]   = useState(null);
  // Presentation-only: the SuperSplat iframe boots dark, which reads as an
  // empty first viewport. Show a title/loading overlay until the frame loads.
  const [frameReady,   setFrameReady]   = useState(false);

  // Re-mount the iframe by bumping the key whenever a chip is
  // clicked. Mutating `src` mid-life on an iframe also works, but
  // re-keying gives us a clean SuperSplat boot every time, which
  // is what its loadList handler expects (it runs once at startup).
  const [frameKey, setFrameKey] = useState(0);

  const openSample = (slug) => {
    setActiveSlug(slug);
    setFrameReady(false);
    setFrameKey((k) => k + 1);
  };

  // Real browser fullscreen: covers the navbar, Esc leaves it, and the
  // iframe keeps its scene (moving it in the DOM would reload it).
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else boxRef.current?.requestFullscreen?.().catch(() => {});
  };

  // F11 or Ctrl/Cmd+. toggle it from the keyboard.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "F11" || ((e.ctrlKey || e.metaKey) && e.key === ".")) {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6 overflow-hidden">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="mb-6 sm:mb-8">
          <SplitHeading
            as="h1"
            animateOnMount
            text="Walk through any *Gaussian splat*"
            className="text-4xl sm:text-5xl font-semibold tracking-tight text-ink-1"
          />
          <p className="mt-4 max-w-2xl text-ink-2 text-sm sm:text-base leading-relaxed">
            Drop a <code className="text-accent">.ply</code>,{" "}
            <code className="text-accent">.splat</code>,{" "}
            <code className="text-accent">.ksplat</code>, or{" "}
            <code className="text-accent">.spz</code> file into the editor
            — or click a sample below. Powered by{" "}
            <a
              href="https://superspl.at/editor"
              target="_blank"
              rel="noreferrer"
              className="text-accent hover:opacity-80 underline"
            >
              PlayCanvas SuperSplat
            </a>
            ; files decode 100% in your browser, nothing leaves the tab.
          </p>
        </header>

        {/* Editor frame */}
        <div
          ref={boxRef}
          className={`relative overflow-hidden bg-bg ${
            isFullscreen
              ? "h-full w-full"
              : "border border-line-strong rounded-3xl aspect-[16/10] sm:aspect-[16/9]"
          }`}
          style={isFullscreen ? {} : { minHeight: "clamp(420px, 72vh, 820px)" }}
        >
          <Result on={frameReady && frameKey + 1} how="iris">
          <iframe
            key={frameKey}
            src={editorHref(activeSlug)}
            title="SuperSplat Editor"
            className="absolute inset-0 w-full h-full border-0"
            allow="clipboard-read; clipboard-write; web-share; xr-spatial-tracking"
            onLoad={() => setFrameReady(true)}
          />
          </Result>

          {/* Boot overlay — keeps the first viewport legible while the
              editor's WebGL context spins up; removed once the frame loads. */}
          {!frameReady && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-[5] flex flex-col items-center justify-center gap-3 bg-surface-1 px-6 text-center"
            >
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
              <p className="text-sm font-semibold text-ink-1">Loading the SuperSplat editor…</p>
              <p className="max-w-sm text-xs leading-relaxed text-ink-3">
                Once it's up, drop a splat file anywhere in the frame or pick a
                sample scene below.
              </p>
            </div>
          )}

          {/* Fullscreen toggle — top-right glass pill (iPhones have no
              fullscreen for page elements, so no button there) */}
          {document.fullscreenEnabled && <button
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit fullscreen (F11)" : "Fullscreen (F11)"}
            className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-lg
                       glass-surface text-ink-1 hover:text-accent text-xs font-semibold"
          >
            {isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
            {isFullscreen ? "Exit" : "Fullscreen"}
          </button>}
        </div>

        {/* Sample chip row — clicking re-keys the iframe with a
            ?load= query so SuperSplat boots straight into the
            chosen scene. Active chip is highlighted. */}
        <div className="mt-6">
          <p className="text-[10px] font-mono uppercase tracking-[0.28em] text-ink-3 mb-3">
            Or open a sample directly in the editor
          </p>
          <div data-mo-tabs="frame" className="flex flex-wrap gap-2">
            {SAMPLES.map((s) => {
              const active = activeSlug === s.slug;
              return (
                <button
                  key={s.slug}
                  aria-pressed={active}
                  onClick={() => openSample(s.slug)}
                  className={`group rounded-xl px-4 py-3 border text-left transition-[border-color,background-color] min-w-[200px] min-h-[44px] ${
                    active
                      ? "border-accent/60 bg-accent/10"
                      : "border-line bg-surface-1/60 hover:bg-surface-2 hover:border-accent/30"
                  }`}
                >
                  <p
                    className={`text-sm font-semibold ${
                      active ? "text-accent" : "text-ink-1 group-hover:text-accent"
                    }`}
                  >
                    {s.label}
                    {active && (
                      <span key={frameReady ? "open" : "opening"} className="mo-pop inline-block ml-2 text-[10px] font-mono uppercase tracking-[0.2em] text-accent/80">
                        {frameReady ? "open" : "opening"}
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-ink-3 mt-0.5">{s.note}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Spec cards */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
          <SpecCard
            icon={<ThunderboltOutlined />}
            title="PlayCanvas engine"
            body="Production-grade WebGL2 + WebGPU splat renderer, used in real-world capture pipelines."
          />
          <SpecCard
            icon={<DesktopOutlined />}
            title="Full editor toolset"
            body="Selection, transform, crop, palette, rotation align, export. Not just a viewer."
          />
          <SpecCard
            icon={<ExperimentOutlined />}
            title="Every common format"
            body="PLY · SPLAT · KSPLAT · SPZ · COMPRESSED PLY — auto-detected from the file."
          />
        </div>
      </div>
    </div>
  );
}

function SpecCard({ icon, title, body }) {
  return (
    <div className="rounded-xl px-4 py-3 border border-line bg-surface-1/60">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-accent">{icon}</span>
        <p className="text-sm font-semibold text-ink-1">{title}</p>
      </div>
      <p className="text-[11px] text-ink-2 leading-relaxed">{body}</p>
    </div>
  );
}

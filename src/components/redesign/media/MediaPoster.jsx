// MediaPoster — poster + hover/in-view video loop for any captured surface.
//
//   <MediaPoster slug="chess" alt="Chess engine" className="aspect-[8/5]" />
//   <MediaPoster slug="codex-tetris" play="inView" />
//   <MediaPoster slug="play-chess" play={near} />      the card around it says when
//
// Reads public/media/manifest.json (written by scripts/capture-media.mjs).
// Theme-correct poster ({slug}.dark.webp / {slug}.light.webp — paths come
// straight from the manifest, so SVG covers like passionfruit.svg work too);
// light falls back to dark via manifest and again via onError if the file is
// missing on disk. The ~5s muted WebM loads lazily and only plays on hover
// (default) or while in view.
// `frame` ({ poster, clip }, each [left, top, width] in percent of the picture)
// brings one part close; give the box the picture's own proportions then.
// `small` takes the little file when the manifest has one (`thumb`).
// `now` draws it in the same frame: for one that takes the place of another.
// If the manifest or slug is missing it falls back to a typographic tile
// (or to `fallback`), so pages stay presentable before the capture script has
// ever run.
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useSiteTheme } from "../theme";

let manifestPromise = null;
let manifestCache = null;
export function loadMediaManifest() {
  if (manifestCache) return Promise.resolve(manifestCache);
  if (!manifestPromise) {
    manifestPromise = fetch("/media/manifest.json")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      .then((m) => {
        manifestCache = m;
        return m;
      });
  }
  return manifestPromise;
}

export function useMediaEntry(slug) {
  const [entry, setEntry] = useState(() => manifestCache?.[slug] ?? null);
  const [ready, setReady] = useState(!!manifestCache);
  useEffect(() => {
    let alive = true;
    loadMediaManifest().then((m) => {
      if (!alive) return;
      setEntry(m[slug] ?? null);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [slug]);
  return { entry, ready };
}

function FallbackTile({ title, className }) {
  return (
    <div className={`flex items-end overflow-hidden bg-surface-2 p-5 ${className}`}>
      <span aria-hidden className="select-none text-[clamp(1.4rem,4cqw,2.2rem)] font-extrabold leading-tight tracking-tight text-ink-3/60">
        {title}
      </span>
    </div>
  );
}

const closeUp = (f) => f && { left: `${(-100 * f[0]) / f[2]}%`, top: `${(-100 * f[1]) / f[2]}%`, width: `${1e4 / f[2]}%`, height: `${1e4 / f[2]}%`, maxWidth: "none" };

export default function MediaPoster({ slug, alt = "", title, className = "", play = "hover", frame, small = false, now = false, fallback }) {
  const theme = useSiteTheme();
  const reduce = useReducedMotion();
  const { entry, ready } = useMediaEntry(slug);
  const [seen, setActive] = useState(false);
  const active = typeof play === "boolean" ? play : seen;
  const rootRef = useRef(null);
  const videoRef = useRef(null);

  // Prefer the theme-matched poster, fall back to dark when the manifest has
  // no light capture. If the light file 404s anyway (manifest ahead of the
  // files on disk), onError swaps to dark — same box, no layout shift — and
  // then to the tile.
  const [broken, setBroken] = useState([]);
  const files = (small && entry?.thumb) || entry?.poster;
  const themed = files?.[theme] ?? files?.dark;
  const dark = files?.dark;
  const poster = [themed, dark].find((src) => src && !broken.includes(src));
  const video = entry?.video;
  const label = title ?? entry?.title ?? slug;

  // in-view activation
  useEffect(() => {
    if (play !== "inView" || !video || reduce) return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setActive(entries.at(-1).isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [play, video, reduce]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active) v.play().catch(() => {});
    else {
      v.pause();
      v.currentTime = 0;
    }
  }, [active]);

  if (ready && !poster) return fallback ?? <FallbackTile title={label} className={className} />;

  const hoverProps =
    play === "hover" && video && !reduce
      ? { onMouseEnter: () => setActive(true), onMouseLeave: () => setActive(false), onFocus: () => setActive(true), onBlur: () => setActive(false) }
      : {};

  return (
    <div ref={rootRef} className={`relative overflow-hidden bg-surface-2 ${className}`} {...hoverProps}>
      {poster && (
        <img
          src={poster}
          alt={alt || label}
          loading={now ? "eager" : "lazy"}
          decoding={now ? "sync" : "async"}
          onError={() => setBroken((b) => [...b, poster])}
          className="absolute inset-0 h-full w-full object-cover"
          style={closeUp(frame?.poster)}
        />
      )}
      {video && !reduce && active && (
        <video
          ref={videoRef}
          src={video}
          muted
          loop
          playsInline
          autoPlay
          preload="none"
          aria-hidden
          onPlaying={(e) => e.currentTarget.setAttribute("data-playing", "")}
          className="absolute inset-0 h-full w-full object-cover"
          style={closeUp(frame?.clip)}
        />
      )}
    </div>
  );
}

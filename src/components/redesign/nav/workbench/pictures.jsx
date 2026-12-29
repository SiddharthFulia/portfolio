// Pictures for the Workbench: the same captures the pages use (public/media,
// public/cards), cut to size. An entry names its picture itself: `card` is an id
// in cardPictures.js, `media` a poster slug, `glyph` a few characters to draw
// large when there is nothing to photograph (an algorithm's Big-O).
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { CARD_PICTURES } from "../../../../data/cardPictures";
import { mediaSlug } from "../../../../data/routes";
import { FOCUS } from "../../../../data/workbench";
import { loadMediaManifest } from "../../media/MediaPoster";
import { useSiteTheme } from "../../theme";
import "./pictures.css";

const isGame = (slug) => slug.startsWith("codex-");

// Whole pages start with the site's own menu bar: cut it off. Games sit right of a score column.
const wholeView = (slug) => {
  if (isGame(slug)) return [66, 30, 1.32];
  const [x, y, zoom] = FOCUS[slug] ?? [50, 100, 1];
  return [x, y, Math.max(1.1, zoom * 0.62)];
};
const cut = ([x, y, zoom]) => ({ objectPosition: `${x}% ${y}%`, transformOrigin: `${x}% ${y}%`, transform: `scale(${zoom})` });

/** Where the files of an entry are: { still, clip, style } or null while the list of posters loads. */
async function resolve(entry, theme, { small = false } = {}) {
  if (entry.glyph) return { glyph: entry.glyph };
  if (entry.card) {
    return { still: `/cards/${entry.card}-${small ? 400 : 800}.webp`, clip: CARD_PICTURES[entry.card] === "clip" ? `/cards/${entry.card}.webm` : null };
  }
  const slug = entry.path ? mediaSlug(entry) : entry.media;
  const found = (await loadMediaManifest())[slug];
  if (!found) return { glyph: entry.title ?? "" };
  return {
    still: found.poster?.[theme] ?? found.poster?.dark,
    // Clips are filmed in the dark theme; next to a light still they would flash.
    clip: theme === "light" && found.poster?.light ? null : found.video,
    style: cut(small ? FOCUS[slug] ?? (isGame(slug) ? [62, 38, 1.9] : [50, 45, 1.25]) : wholeView(slug)),
  };
}

export function usePicture(entry, options) {
  const theme = useSiteTheme();
  const [pic, setPic] = useState(null);
  const key = entry && (entry.card ?? entry.media ?? entry.path);
  useEffect(() => {
    let here = true;
    if (entry) resolve(entry, theme, options).then((p) => here && setPic({ ...p, key }));
    return () => { here = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, theme]);
  return pic;
}

/** A small crop that shows the interesting part of a picture. */
export function Crop({ entry, className = "" }) {
  const pic = usePicture(entry, { small: true });
  return (
    <span aria-hidden className={`relative block overflow-hidden bg-surface-2 ${className}`}>
      {pic?.still && <img src={pic.still} alt="" loading="lazy" decoding="async" draggable={false} style={pic.style} className="wb-img absolute inset-0 h-full w-full object-cover" />}
    </span>
  );
}

const clipsAllowed = () => !navigator.connection?.saveData;

/**
 * The large picture. A new entry pushes the old one out, from the side the
 * pointer (or the focus) came from; its clip starts once you stay on it.
 * `from` is left | right | up | down.
 */
export function Stage({ entry, from = "down", className = "" }) {
  const reduce = useReducedMotion();
  const pic = usePicture(entry);
  const [layers, setLayers] = useState([]);
  const [clip, setClip] = useState(null);
  const id = useRef(0);
  const side = useRef(from);
  side.current = from;

  // Wait until the still is decoded, so the frame never shows an empty slide.
  useEffect(() => {
    if (!pic) return undefined;
    let here = true;
    const show = () => here && setLayers((old) => [...old.slice(-1), { id: ++id.current, from: old.length ? side.current : "none", ...pic }]);
    if (pic.still) {
      const img = new Image();
      img.src = pic.still;
      img.decode().then(show, show);
    } else show();
    return () => { here = false; };
  }, [pic]);

  const top = layers.at(-1);
  useEffect(() => {
    setClip(null);
    if (!top?.clip || reduce || !clipsAllowed()) return undefined;
    const t = setTimeout(() => setClip(top.id), 420);
    return () => clearTimeout(t);
  }, [top?.id, top?.clip, reduce]);

  return (
    <div className={`wb-stage ${className}`}>
      {layers.map((l) => (
        <div
          key={l.id}
          className="wb-slide"
          data-from={reduce ? "none" : l.from}
          data-leaving={l !== top || undefined}
          onAnimationEnd={(e) => { if (e.target === e.currentTarget && l === top) setLayers((old) => old.filter((o) => o.id >= l.id)); }}
        >
          <div className="wb-slide-in">
            {l.still && <img src={l.still} alt="" style={l.style} className="absolute inset-0 h-full w-full object-cover" />}
            {l.glyph != null && <span className={`wb-glyph ${l.glyph.length > 11 ? "wb-glyph-long" : ""}`}>{l.glyph}</span>}
            {clip === l.id && <Loop src={l.clip} style={l.style} />}
          </div>
        </div>
      ))}
    </div>
  );
}

function Loop({ src, style }) {
  const [on, setOn] = useState(false);
  return (
    <video
      src={src} style={style} autoPlay muted loop playsInline tabIndex={-1} aria-hidden
      onPlaying={() => setOn(true)}
      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`}
    />
  );
}

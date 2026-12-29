// CardPicture: the 16:9 picture on top of a /lab, /science or /explore card.
//
//   <CardPicture id="lab/warp" hue="var(--cat-sim)" />
//   <CardPicture id="science/apod" live={url} />    a live image fades in over
//                                                   the still once it has loaded
//
// Which ids have a picture, and which also have a clip: src/data/cardPictures.js.
// A clip loads on the first hover of the card, with a mouse only, and never for
// people who asked for less motion or less data.
import { useEffect, useRef, useState } from "react";
import { CARD_PICTURES } from "../../../data/cardPictures";

const SIZES = "(min-width: 1280px) 380px, (min-width: 640px) 46vw, 92vw";

const canPlay = () => {
  try {
    return (
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !navigator.connection?.saveData
    );
  } catch {
    return false;
  }
};

export default function CardPicture({ id, live, liveClass = "object-cover", hue = "var(--accent)", className = "", sizes = SIZES, children }) {
  const kind = CARD_PICTURES[id];
  const rootRef = useRef(null);
  const videoRef = useRef(null);
  const [wanted, setWanted] = useState(false); // the clip was asked for once
  const [playing, setPlaying] = useState(false);
  const [liveReady, setLiveReady] = useState(null); // the live url that loaded

  // The whole card is the hover target, not just the picture.
  useEffect(() => {
    const card = rootRef.current?.closest(".group");
    if (kind !== "clip" || !card || !canPlay()) return undefined;
    let timer;
    const enter = () => {
      // Skip cards the pointer only crosses.
      timer = setTimeout(() => {
        setWanted(true);
        videoRef.current?.play().catch(() => {});
      }, 120);
    };
    const leave = () => {
      clearTimeout(timer);
      setPlaying(false);
      setWanted(false);
    };
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(timer);
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
    };
  }, [kind, id]);

  return (
    <div
      ref={rootRef}
      className={`relative aspect-video w-full shrink-0 overflow-hidden bg-surface-2 ${className}`}
      style={kind ? undefined : { backgroundImage: `radial-gradient(130% 100% at 85% -15%, color-mix(in srgb, ${hue} 24%, transparent), transparent 62%)` }}
    >
      {kind && (
        <img
          src={`/cards/${id}-800.webp`}
          srcSet={`/cards/${id}-400.webp 400w, /cards/${id}-800.webp 800w`}
          sizes={sizes}
          width={800}
          height={450}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {live && (
        <img
          key={live}
          src={live}
          alt=""
          width={800}
          height={450}
          loading="lazy"
          decoding="async"
          onLoad={() => setLiveReady(live)}
          className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${liveClass} ${liveReady === live ? "opacity-100" : "opacity-0"}`}
        />
      )}
      {wanted && (
        <video
          ref={videoRef}
          src={`/cards/${id}.webm`}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${playing ? "opacity-100" : "opacity-0"}`}
        />
      )}
      {children}
    </div>
  );
}

// Bento grid for /projects (and a 4-tile teaser on Home).
// Every blurb is shown in full (no line clamps, no inner scrolling).
// Replaces the uniform 3-column grid of stock photos with mismatched icons
// (a car icon on Chess and on LTTS). Big tiles = flagship work, small tiles = OSS.
//
// Media: use a short muted loop or a real screenshot of each project, NOT stock photos.
// Record 4–6s loops with OBS → ffmpeg -i in.mp4 -vf scale=960:-2 -an -c:v libx264 -crf 28 -preset veryfast out.mp4
//
// <BentoProjects projects={PROJECTS} />
import { motion, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { Link } from "react-router-dom";
import GlassCard from "../ui/GlassCard";
import Reveal from "../motion/Reveal";
import MediaPoster from "../media/MediaPoster";

// size: "xl" (2x2), "wide" (2x1), "tall" (1x2), "sm" (1x1)
export const PROJECTS = [
  { title: "Chess Platform", tag: "Live · Interactive", size: "xl", href: "/chess", media: "/media/chess.mp4", poster: "/media/chess.jpg",
    blurb: "Stockfish 17 in WASM, 10 variants, 3,700 openings, 100k puzzles with per-user Elo, online play with clocks.", stack: ["WASM", "Web Workers", "SQLite"] },
  { title: "Passionfruit", tag: "Production", size: "wide", href: "https://getpassionfruit.com", media: null, poster: "/media/passionfruit.jpg",
    blurb: "100+ APIs, GA4/GSC pipelines across 200+ sites, RabbitMQ at 10K jobs/day.", stack: ["Node", "RabbitMQ", "BigQuery"] },
  { title: "Cinema", tag: "AI · Local 5090", size: "tall", href: "/ai/video?tab=cinema", media: "/media/cinema.mp4", poster: "/media/cinema.jpg",
    blurb: "Prompt → shot list → render queue → stitched film.", stack: ["ComfyUI", "Wan", "FFmpeg"] },
  { title: "GrabPhisher", tag: "Research · Published", size: "sm", href: "https://github.com/", poster: null,
    blurb: "EvolveGCN + Node2vec phishing detection on Ethereum.", stack: ["PyTorch", "GNN"] },
  { title: "Hand Runner", tag: "Play", size: "wide", href: "/runner", media: "/media/runner.mp4", poster: "/media/runner.jpg",
    blurb: "Endless runner steered by MediaPipe hand tracking.", stack: ["MediaPipe", "Three.js"] },
  { title: "CrickSpeakAI", tag: "Research · Accepted", size: "sm", poster: null,
    blurb: "Shot classification CNN + LLM live commentary.", stack: ["YOLOv8", "LSTM"] },
];

const span = {
  xl: "md:col-span-2 md:row-span-2",
  wide: "md:col-span-2",
  tall: "md:row-span-2",
  sm: "",
};

function Media({ p }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  // Captured-surface slug → MediaPoster (theme-matched poster + hover loop
  // from public/media/manifest.json), same art source as /projects tiles.
  if (p.slug) {
    return (
      // MediaPoster is position:relative itself, so the wrapper does the filling.
      <div className="absolute inset-0 opacity-80 transition-opacity duration-700 group-hover:opacity-100">
        <MediaPoster
          slug={p.slug}
          title={p.title}
          alt={`${p.title} preview`}
          play="hover"
          className="h-full w-full"
        />
      </div>
    );
  }
  if (p.media && !reduce) {
    return (
      <video
        ref={ref}
        src={p.media}
        poster={p.poster ?? undefined}
        muted
        loop
        playsInline
        preload="none"
        onMouseEnter={() => ref.current?.play()}
        onMouseLeave={() => ref.current?.pause()}
        className="absolute inset-0 h-full w-full object-cover opacity-70 transition-[opacity,transform] duration-700 ease-out-expo group-hover:scale-[1.03] group-hover:opacity-100"
      />
    );
  }
  if (p.poster) return <img src={p.poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-60 transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]" />;
  // No media → typographic tile (looks intentional, unlike a random stock photo)
  return (
    <div aria-hidden className="absolute inset-0 grid place-items-center overflow-hidden">
      <span className="select-none font-serif text-[9rem] italic leading-none text-ink-1/[0.04]">{p.title.slice(0, 2)}</span>
    </div>
  );
}

export default function BentoProjects({ projects = PROJECTS }) {
  return (
    <div className="grid auto-rows-[minmax(260px,auto)] grid-flow-dense grid-cols-1 gap-4 md:grid-cols-4">
      {projects.map((p, i) => {
        const external = p.href?.startsWith("http");
        return (
          <Reveal key={p.title} delay={(i % 4) * 0.06} className={span[p.size]}>
            <GlassCard {...(external ? { as: "a", href: p.href, target: "_blank", rel: "noreferrer" } : { as: Link, to: p.href })} className="flex h-full flex-col justify-end p-6">
              <Media p={p} />
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg from-25% via-bg/85 via-65% to-transparent" />
              {/* pointer-events-none: hovering the text must reach the poster to play its loop */}
              {/* the shade follows the text, however tall it gets, so no words of the poster show behind it */}
              <div className="pointer-events-none relative isolate before:absolute before:-inset-x-6 before:-bottom-6 before:-top-8 before:-z-10 before:bg-gradient-to-t before:from-bg/90 before:from-80% before:to-transparent">
                <span className="eyebrow">{p.tag}</span>
                <h3 className={`mt-2 font-bold tracking-tight text-ink-1 ${p.size === "xl" ? "text-4xl" : "text-2xl"}`}>{p.title}</h3>
                <p className={`mt-2 text-ink-2 ${p.size === "sm" ? "text-[14px]" : "max-w-md text-[15px]"}`}>{p.blurb}</p>
                <motion.ul className="mt-4 flex flex-wrap gap-1.5">
                  {p.stack.map((s) => (
                    <li key={s} className="rounded-full border border-line bg-surface-1/60 px-2.5 py-1 font-mono text-[11px] text-ink-2 backdrop-blur">{s}</li>
                  ))}
                </motion.ul>
              </div>
              <span aria-hidden className="pointer-events-none absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-full border border-line bg-surface-1/60 text-ink-2 backdrop-blur transition-all duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:text-accent">↗</span>
            </GlassCard>
          </Reveal>
        );
      })}
    </div>
  );
}

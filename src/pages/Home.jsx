import { Link } from "react-router-dom";
import { LockOutlined } from "@ant-design/icons";
import ScrollCinematicHero from "../components/ScrollCinematicHero";

// Redesign kit — everything below the hero is composed from these.
import TechRow from "../components/redesign/ui/TechRow";
import CountUp from "../components/redesign/ui/CountUp";
import GlassCard from "../components/redesign/ui/GlassCard";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import Reveal, { RevealGroup } from "../components/redesign/motion/Reveal";
import SplitHeading from "../components/redesign/motion/SplitHeading";
import BentoProjects from "../components/redesign/sections/BentoProjects";
import FeaturedGrid from "../components/redesign/sections/FeaturedGrid";
import ExperienceTimeline from "../components/redesign/sections/ExperienceTimeline";
import WorkbenchIndex from "../components/redesign/sections/WorkbenchIndex";
import PhotoSpiral from "../components/effects/photo-spiral";
import { featuredRoutes, toolRoutes } from "../data/routes";

// Stack keywords for the marquee strip under the hero. All real — each one
// is load-bearing somewhere on this site or in production work.
const STACK = [
  "React",
  "Node",
  "Python",
  "Three.js",
  "WebAssembly",
  "MediaPipe",
  "ComfyUI",
  "FFmpeg",
  "RabbitMQ",
  "PyTorch",
  "Tailwind",
  "Docker",
];

// Real counts, matching what the destination pages actually show.
const STATS = [
  { to: 55, label: "hand-coded games in Codex" },
  { to: 31, label: "interactive lab demos" },
  { to: 30, label: "algorithm visualisers" },
  { to: 11, label: "live NASA modules" },
];

// Flagship work for the bento. `slug` points at the captured surface in
// public/media/manifest.json (same art source as /projects tiles) —
// theme-matched poster + hover-play loop, typographic fallback if a
// capture is ever missing.
const FLAGSHIPS = [
  {
    title: "Chess",
    tag: "Live · Interactive",
    size: "xl",
    href: "/chess",
    slug: "chess",
    blurb:
      "Play an engine that fits your level, ten variants, puzzles and live games with friends. Then watch your game turn into a shape.",
    stack: ["WASM", "Web Workers", "Three.js"],
  },
  {
    title: "AI Video Studio",
    tag: "AI · Local RTX 5090",
    size: "wide",
    href: "/ai/video",
    slug: "ai-video",
    blurb: "Text and image to video — LTX, Wan and Hunyuan lanes behind one render queue.",
    stack: ["ComfyUI", "FFmpeg", "RabbitMQ"],
  },
  {
    title: "Cinema",
    tag: "AI Director",
    size: "tall",
    href: "/ai/video?tab=cinema",
    slug: "ai-video-tab-cinema",
    blurb: "Multi-shot AI cinema: prompt → shot planner → render queue → stitched film.",
    stack: ["Wan", "ComfyUI", "FFmpeg"],
  },
  {
    title: "QR Compiler",
    tag: "Engineered",
    size: "sm",
    href: "/qr",
    slug: "qr",
    blurb: "Reed–Solomon ECC studio — artistic QRs with a live scan-test.",
    stack: ["Reed–Solomon", "Canvas"],
  },
  {
    title: "Codex",
    tag: "55 games",
    size: "wide",
    href: "/codex",
    slug: "codex",
    blurb: "55 hand-coded browser games with rulebooks, difficulty modes and real AI opponents.",
    stack: ["React", "Canvas", "Minimax"],
  },
  {
    title: "Room Designer",
    tag: "AI Pipeline",
    size: "sm",
    href: "/ai/3d/room",
    slug: "room",
    blurb: "Room video → analysis → furniture → rendered MP4.",
    stack: ["YOLO", "Groq"],
  },
];

// Vault-gated pages are deliberately excluded from routes.js, so they get a
// discreet strip of their own — keeps every old Home link reachable.
const VAULT = [
  { to: "/deepfake", label: "Persona Studio", desc: "Face-swap · voice-clone" },
  { to: "/settings", label: "Settings", desc: "Admin · monitoring · queues" },
];

const Home = () => {
  return (
    <>
      {/* 1 — WHO: cinematic scroll hero, untouched. data-theme="dark"
          pins its tokens dark in BOTH site themes (rule 2). The blend strip
          lives OUTSIDE the dark island so var(--bg) resolves to the active
          site theme and the hero's last pixels dissolve into the page. */}
      <div className="relative">
        <div data-theme="dark">
          <ScrollCinematicHero />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 md:h-48"
          style={{ background: "linear-gradient(to bottom, transparent, var(--bg))" }}
        />
      </div>

      {/* The hero's "More below" cue anchors to #below — keep it here. */}
      <div id="below" className="relative scroll-mt-24 overflow-x-clip bg-bg text-ink-1">
        <AmbientBackdrop hues={["var(--accent)", "var(--cat-sim)", "var(--cat-eng)"]} />
        {/* 2 — PROOF: full stack strip + positioning statement + real numbers */}
        <TechRow items={STACK} />

        <section className="cv-auto mx-auto max-w-container px-6 py-24 md:py-28">
          <Reveal>
            <p className="eyebrow">The short version</p>
          </Reveal>
          <SplitHeading
            as="h2"
            className="mt-4 max-w-[24ch] text-h1 font-extrabold tracking-tight"
            text="I ship production backends by day and *cinematic, hand-built* experiments by night."
          />
          <Reveal className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2">
            <a
              href="/resume.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-accent transition-colors hover:text-ink-1"
            >
              Resume <span aria-hidden>↗</span>
            </a>
            <Link
              to="/about"
              className="inline-flex min-h-[44px] items-center gap-2 text-[15px] text-ink-2 transition-colors hover:text-ink-1"
            >
              More about me <span aria-hidden>→</span>
            </Link>
          </Reveal>

          <RevealGroup className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-4">
            {STATS.map((s) => (
              <Reveal.Item key={s.label} className="min-w-0 bg-bg p-6 md:p-8">
                <CountUp
                  className="text-4xl font-extrabold tracking-tight md:text-5xl"
                  {...s}
                />
                <p className="mt-2 break-words text-[14px] text-ink-3">{s.label}</p>
              </Reveal.Item>
            ))}
          </RevealGroup>
        </section>

        <PhotoSpiral />

        {/* 3 — BEST WORK: bento of flagships */}
        <section className="cv-auto-lg mx-auto max-w-container px-6 pb-24 md:pb-28">
          <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-h1 font-extrabold">
                Selected <span className="serif-accent text-grad">work</span>
              </h2>
            </div>
            <Link
              to="/projects"
              className="inline-flex min-h-[44px] items-center text-[15px] text-ink-2 transition-colors hover:text-ink-1"
            >
              All projects →
            </Link>
          </Reveal>
          <BentoProjects projects={FLAGSHIPS} />
        </section>

        {/* 4 — RANGE: flagship grid, experience, full index */}
        <FeaturedGrid items={featuredRoutes} total={toolRoutes.length} />
        <ExperienceTimeline />
        <WorkbenchIndex />

        {/* Vault strip + locale line — small, deliberate, above the footer */}
        <section className="cv-auto mx-auto max-w-container px-6 pb-20">
          <Reveal>
            <GlassCard className="flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center md:p-8">
              <div className="min-w-0">
                <p className="eyebrow">Vault</p>
                <p className="mt-2 text-[15px] text-ink-2">
                  Two gated rooms — password required at the door.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {VAULT.map((v) => (
                  <Link
                    key={v.to}
                    to={v.to}
                    className="group inline-flex min-h-[44px] min-w-0 items-center gap-3 rounded-full border border-line px-5 py-2.5 transition-colors hover:border-line-strong"
                  >
                    <LockOutlined className="mo-unlock shrink-0 text-[12px] text-accent" />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-ink-1 transition-colors group-hover:text-accent">
                        {v.label}
                      </span>
                      <span className="block break-words text-[12px] text-ink-3">{v.desc}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </GlassCard>
            <p className="mt-6 flex items-center gap-2 text-[13px] text-ink-3">
              <span aria-hidden className="inline-block h-1 w-1 rounded-full bg-ink-3" />
              Indo connect · Remote-friendly
            </p>
          </Reveal>
        </section>
      </div>
    </>
  );
};

export default Home;

import { useState } from "react";
import { Link } from "react-router-dom";

import { projects } from "../constants";
import Reveal from "../components/redesign/motion/Reveal";
import SplitHeading from "../components/redesign/motion/SplitHeading";
import SpotlightCard from "../components/redesign/ui/SpotlightCard";
import CountUp from "../components/redesign/ui/CountUp";
import BigFooterCTA from "../components/redesign/sections/BigFooterCTA";

/* ── Data mapping (presentation only — source of truth stays constants/index.js) ──
   Flagships = the entries that ship with an iconUrl (the 7 headline projects).
   OSS repos = everything else, grouped by the first segment of their tag.
   Chess appears exactly once (the old page duplicated it as a second
   hand-written "live" card). The header count is derived from these two
   arrays, so it always equals what is actually rendered. */

const flagshipSource = projects.filter((p) => p.iconUrl);
const ossRepos = projects.filter((p) => !p.iconUrl);
const TOTAL = flagshipSource.length + ossRepos.length;

// Per-flagship layout metadata: bento span, stack chips, optional live route.
// Keys match `name` in constants/index.js — unknown names fall back to a 1x1 tile.
const FLAGSHIP_META = {
  "Chess Platform": {
    order: 0,
    size: "xl",
    route: "/chess",
    routeLabel: "Visualize Live",
    stack: ["Stockfish 17 WASM", "chess.js", "Web Workers", "SQLite", "React + Vite"],
    note: "Engine repo is private — request access via GitHub.",
  },
  "Passionfruit Platform": {
    order: 1,
    size: "wide",
    stack: ["Node", "RabbitMQ", "GA4", "Mailgun"],
  },
  GrabPhisher: {
    order: 2,
    size: "sm",
    stack: ["EvolveGCN", "Node2vec", "PyTorch"],
  },
  CrickSpeakAI: {
    order: 3,
    size: "sm",
    stack: ["CNN", "LSTM", "LLM commentary"],
  },
  "IoT Soil Testing & Crop Recommender": {
    order: 4,
    size: "wide",
    stack: ["Arduino", "ML", "IEEE Xplore"],
  },
  "Quantum-Resistant Cryptography": {
    order: 5,
    size: "sm",
    stack: ["Post-quantum", "100MB+ files"],
  },
  "LTTS Knowledge Graph": {
    order: 6,
    size: "sm",
    stack: ["NLP", "Knowledge graphs"],
  },
};

const flagships = flagshipSource
  .map((p) => ({ ...p, meta: FLAGSHIP_META[p.name] || { order: 99, size: "sm", stack: [] } }))
  .sort((a, b) => a.meta.order - b.meta.order);

const SPAN = {
  xl: "md:col-span-2 md:row-span-2",
  wide: "md:col-span-2",
  sm: "",
};

// OSS group labels, keyed by the first segment of the tag ("AI · OSS" → "AI").
const OSS_GROUP_LABELS = {
  AI: "AI tooling",
  Video: "Video tooling",
  "3D": "3D & splats",
  Frontend: "Frontend",
};

const ossGroups = (() => {
  const order = [];
  const byKey = new Map();
  for (const repo of ossRepos) {
    const key = String(repo.tag || "").split("·")[0].trim() || "Other";
    if (!byKey.has(key)) {
      byKey.set(key, []);
      order.push(key);
    }
    byKey.get(key).push(repo);
  }
  return order.map((key) => ({ key, label: OSS_GROUP_LABELS[key] || key, items: byKey.get(key) }));
})();

/* ── Share buttons (functionality unchanged — restyled to kit tokens, 44px targets) ── */
const ShareButtons = ({ url, className = "" }) => {
  const [copied, setCopied] = useState(false);
  const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

  const copyLink = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    // navigator.clipboard.writeText returns a promise that rejects when
    // clipboard permission is denied — headless browsers, iframes, and
    // insecure origins all reject. Swallow it so the smoke test (and
    // real users on those environments) don't see an unhandled rejection.
    // Fall back to a hidden textarea + execCommand for older / restricted
    // contexts.
    const doCopy = async () => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          const ta = document.createElement("textarea");
          ta.value = url;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch { /* noop */ }
          document.body.removeChild(ta);
        }
      } catch { /* clipboard blocked — nothing we can do, just skip */ }
    };
    doCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <a
        href={linkedinUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="grid h-11 w-11 place-items-center rounded-full text-ink-3 transition-colors hover:text-ink-1"
        title="Share on LinkedIn"
        aria-label="Share on LinkedIn"
      >
        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
      </a>
      <button
        type="button"
        onClick={copyLink}
        className={`grid h-11 w-11 place-items-center rounded-full transition-colors ${copied ? "text-accent" : "text-ink-3 hover:text-ink-1"}`}
        title="Copy link"
        aria-label="Copy link to clipboard"
      >
        {copied ? (
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
        ) : (
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.86-2.939a4.5 4.5 0 00-1.242-7.244l-4.5-4.5a4.5 4.5 0 00-6.364 6.364L4.757 8.25" /></svg>
        )}
      </button>
    </div>
  );
};

/* ── Action link styles (≥44px touch targets) ── */
const ACTION_PRIMARY =
  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-accent px-5 text-[15px] font-semibold text-accent-ink transition-opacity hover:opacity-90";
const ACTION_SECONDARY =
  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line-strong px-5 text-[15px] font-medium text-ink-1 transition-colors hover:bg-white/5";

/* ── Flagship bento tile — the kit BentoProjects pattern, inlined so each
     tile can carry multiple real links (route + repo) and the share buttons.
     No media files exist for these projects, so every tile uses the kit's
     typographic fallback (ghost serif glyph) instead of stock photos. ── */
const FlagshipTile = ({ project, index }) => {
  const { meta } = project;
  const isXl = meta.size === "xl";
  return (
    <Reveal delay={(index % 4) * 0.06} className={SPAN[meta.size] || ""}>
      <SpotlightCard className="flex h-full min-w-0 flex-col justify-end p-6 sm:p-7">
        {/* Typographic placeholder — intentional, unlike a mismatched stock photo */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className={`absolute -top-6 right-0 select-none font-serif italic leading-none text-white/[0.04] ${isXl ? "text-[11rem]" : "text-[7rem]"}`}>
            {project.name.slice(0, 2)}
          </span>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0e]/70 via-transparent to-transparent" />
        </div>

        <div className="relative min-w-0">
          <span className="eyebrow">{project.tag}</span>
          <h3 className={`mt-2 break-words font-bold tracking-tight text-ink-1 ${isXl ? "text-3xl sm:text-4xl" : "text-2xl"}`}>
            {project.name}
          </h3>
          <p className={`mt-3 text-[15px] leading-relaxed text-ink-2 ${isXl ? "max-w-xl" : "max-w-md"}`}>
            {project.description}
          </p>

          {meta.stack.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {meta.stack.map((s) => (
                <li key={s} className="rounded-full border border-line bg-black/30 px-2.5 py-1 font-mono text-[11px] text-ink-2 backdrop-blur">
                  {s}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {meta.route && (
              <Link to={meta.route} className={ACTION_PRIMARY}>
                {meta.routeLabel || "Open"}
              </Link>
            )}
            {project.link && (
              <a
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                className={ACTION_SECONDARY}
              >
                {project.linkLabel} <span aria-hidden>↗</span>
              </a>
            )}
            <ShareButtons url={project.link || window.location.href} />
          </div>

          {meta.note && (
            <p className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-3">
              <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0110 0v4" /></svg>
              {meta.note}
            </p>
          )}
        </div>
      </SpotlightCard>
    </Reveal>
  );
};

const Projects = () => (
  <section className="relative min-h-screen overflow-hidden bg-bg pt-28 text-ink-1">
    <div className="mx-auto w-full max-w-container px-5 sm:px-8">

      {/* ── Page header ── */}
      <Reveal>
        <p className="eyebrow">
          Work · <CountUp to={TOTAL} /> projects
        </p>
      </Reveal>
      <SplitHeading
        as="h1"
        className="mt-4 max-w-[16ch] text-h1 font-extrabold tracking-tight"
        text="Selected *projects*"
      />
      <Reveal delay={0.15}>
        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-2">
          {flagshipSource.length} flagship builds — production, research and a full chess
          platform — plus {ossRepos.length} open-source tools, grouped by what they do.
        </p>
      </Reveal>

      {/* ── Flagship work: bento grid ── */}
      <div className="mt-16">
        <Reveal>
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="eyebrow">Flagship work</h2>
            <span className="font-mono text-[12px] tabular-nums text-ink-3">{flagships.length}</span>
            <span aria-hidden className="h-px min-w-8 flex-1 bg-line" />
          </div>
        </Reveal>
        <div className="mt-6 grid grid-flow-dense grid-cols-1 gap-4 md:auto-rows-[minmax(250px,auto)] md:grid-cols-4">
          {flagships.map((p, i) => (
            <FlagshipTile key={p.name} project={p} index={i} />
          ))}
        </div>
      </div>

      {/* ── Open-source tooling: compact grouped list, everything visible ── */}
      <div className="mt-20">
        <Reveal>
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="eyebrow">Open source</h2>
            <span className="font-mono text-[12px] tabular-nums text-ink-3">{ossRepos.length} repos</span>
            <span aria-hidden className="h-px min-w-8 flex-1 bg-line" />
          </div>
        </Reveal>

        {ossGroups.map((group) => (
          <Reveal key={group.key} className="mt-10 first:mt-6">
            <h3 className="font-serif text-2xl italic text-ink-1">
              {group.label} <span className="font-mono not-italic text-[12px] tabular-nums text-ink-3">{group.items.length}</span>
            </h3>
            <ul className="mt-4 border-t border-line">
              {group.items.map((repo) => (
                <li
                  key={repo.name}
                  className="grid grid-cols-1 items-center gap-x-6 gap-y-1 border-b border-line py-4 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto]"
                >
                  <h4 className="min-w-0 break-words font-mono text-[15px] font-medium text-ink-1">
                    {repo.name}
                  </h4>
                  <p className="min-w-0 break-words text-[15px] leading-relaxed text-ink-2">
                    {repo.description}
                  </p>
                  <div className="flex min-w-0 flex-wrap items-center gap-1 md:justify-end">
                    {repo.link && (
                      <a
                        href={repo.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1 px-2 text-[15px] font-medium text-ink-2 transition-colors hover:text-accent"
                      >
                        {repo.linkLabel} <span aria-hidden>↗</span>
                      </a>
                    )}
                    <ShareButtons url={repo.link || window.location.href} />
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </div>

    {/* ── Big closing CTA ── */}
    <div className="mt-24">
      <BigFooterCTA />
    </div>
  </section>
);

export default Projects;

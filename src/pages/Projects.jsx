import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { projects, publications } from "../constants";
import Reveal from "../components/redesign/motion/Reveal";
import GlassCard from "../components/redesign/ui/GlassCard";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import CountUp from "../components/redesign/ui/CountUp";
import MediaPoster from "../components/redesign/media/MediaPoster";
import { PROJECT_COVERS } from "../components/redesign/covers";
import FlyThrough from "../components/effects/flythrough/FlyThrough";

/* ── Data mapping (presentation only — source of truth stays constants/index.js) ──
   Flagships = the entries that ship with an iconUrl (the 7 headline projects).
   OSS repos = everything else, grouped by the first segment of their tag.
   Chess appears exactly once. Header counts derive from these arrays, so they
   always equal what is actually rendered. */

const flagshipSource = projects.filter((p) => p.iconUrl);
const ossRepos = projects.filter((p) => !p.iconUrl);
const TOTAL = flagshipSource.length + ossRepos.length;

/* Per-flagship layout metadata — bento span, stack chips, category hue,
   optional in-app route and MediaPoster slug — now lives ON the entries in
   constants/index.js (order / size / route / routeLabel / slug / hue /
   stack / note). Art priority inside a tile: PROJECT_COVERS SVG (research
   work with no live UI) → MediaPoster slug (live site route: poster +
   hover-play loop; falls back to a typographic tile until media is
   captured). Entries missing the fields fall back to order 99 / sm / []. */
const flagships = flagshipSource
  .map((p) => ({
    ...p,
    meta: {
      order: p.order ?? 99,
      size: p.size ?? "sm",
      route: p.route,
      routeLabel: p.routeLabel,
      slug: p.slug,
      hue: p.hue,
      stack: p.stack ?? [],
      note: p.note,
    },
  }))
  .sort((a, b) => a.meta.order - b.meta.order);

const SPAN = {
  xl: "md:col-span-2 md:row-span-2",
  wide: "md:col-span-2",
  sm: "",
};

/* ── OSS groups: label + category hue keyed by the first tag segment ── */
const OSS_GROUP_LABELS = {
  AI: "AI tooling",
  Video: "Video tooling",
  "3D": "3D & splats",
  Frontend: "Frontend",
};
const OSS_GROUP_HUES = {
  AI: "var(--cat-ai)",
  Video: "var(--cat-sim)",
  "3D": "var(--cat-game)",
  Frontend: "var(--cat-tool)",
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
  return order.map((key) => ({
    key,
    label: OSS_GROUP_LABELS[key] || key,
    hue: OSS_GROUP_HUES[key] || "var(--accent)",
    items: byKey.get(key),
  }));
})();

/* ── Share buttons (functionality unchanged — kit tokens, 44px targets) ── */
const ShareButtons = ({ url, className = "" }) => {
  const [copied, setCopied] = useState(false);
  const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

  const copyLink = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    // navigator.clipboard.writeText rejects when clipboard permission is
    // denied (headless browsers, iframes, insecure origins). Swallow it and
    // fall back to a hidden textarea + execCommand for restricted contexts.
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
  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line-strong px-5 text-[15px] font-medium text-ink-1 transition-colors hover:bg-surface-2";

/* ── Stack chip ── */
const StackChips = ({ items }) =>
  items?.length ? (
    <ul className="mt-4 flex flex-wrap gap-1.5">
      {items.map((s) => (
        <li key={s} className="rounded-full border border-line bg-surface-1/80 px-2.5 py-1 font-mono text-[11px] text-ink-2">
          {s}
        </li>
      ))}
    </ul>
  ) : null;

/* ── Flagship bento tile — art band on top (cover SVG / MediaPoster with
     hover-play loop / typographic fallback), full blurb + stack + links
     below. Nothing is clamped or scrolled. ── */
const FlagshipTile = ({ project, index }) => {
  const { meta } = project;
  const isXl = meta.size === "xl";
  const Cover = PROJECT_COVERS[project.name];
  return (
    <div data-fly="tile" data-fly-label={project.name} data-fly-hue={meta.hue || "var(--accent)"} className={SPAN[meta.size] || ""}>
      <Reveal delay={(index % 4) * 0.06} className="fly-in h-full">
        <GlassCard hue={meta.hue || "var(--accent)"} className="flex h-full min-w-0 flex-col">
          {/* Art band */}
          <div
            className={`relative w-full shrink-0 overflow-hidden border-b border-line ${
              isXl ? "min-h-[220px] flex-1" : "h-[150px] sm:h-[170px]"
            }`}
          >
            <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
              {Cover ? (
                <Cover className="h-full w-full" />
              ) : (
                <MediaPoster
                  slug={meta.slug || project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
                  title={project.name}
                  alt={`${project.name} preview`}
                  play="hover"
                  className="h-full w-full"
                />
              )}
            </div>
          </div>

          {/* Content — always fully visible */}
          <div className="relative min-w-0 p-6 sm:p-7">
            <span className="eyebrow">{project.tag}</span>
            <h3 className={`mt-2 break-words font-bold tracking-tight text-ink-1 ${isXl ? "text-3xl sm:text-4xl" : "text-2xl"}`}>
              {project.name}
            </h3>
            <p className={`mt-3 text-[15px] leading-relaxed text-ink-2 ${isXl ? "max-w-xl" : "max-w-md"}`}>
              {project.description}
            </p>

            <StackChips items={meta.stack} />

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
        </GlassCard>
      </Reveal>
    </div>
  );
};

/* ── OSS repo card — typographic MediaPoster cover (its built-in fallback;
     upgrades automatically if media is ever captured for the slug), full
     description, stack chips from the repo entry, GitHub + share. ── */
const OssCard = ({ repo, hue, index }) => (
  <div data-fly="tile" data-fly-label={repo.name} data-fly-hue={hue} className="h-full">
    <Reveal delay={(index % 3) * 0.06} className="fly-in h-full">
      <GlassCard hue={hue} className="flex h-full min-w-0 flex-col">
        <MediaPoster
          slug={repo.name}
          title={repo.name}
          alt={`${repo.name} cover`}
          className="aspect-[16/7] w-full shrink-0 border-b border-line"
        />
        <div className="flex min-w-0 flex-1 flex-col p-5">
          <span className="eyebrow">{repo.tag}</span>
          <h4 className="mt-1.5 break-words font-mono text-[15px] font-medium text-ink-1">{repo.name}</h4>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{repo.description}</p>
          <StackChips items={repo.stack} />
          <div className="mt-auto flex flex-wrap items-center gap-1 pt-4">
            {repo.link && (
              <a
                href={repo.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 pr-2 text-[14px] font-medium text-ink-2 transition-colors hover:text-accent"
              >
                {repo.linkLabel} <span aria-hidden>↗</span>
              </a>
            )}
            <ShareButtons url={repo.link || window.location.href} className="ml-auto" />
          </div>
        </div>
      </GlassCard>
    </Reveal>
  </div>
);

/* ── Filter chip (≥44px touch target, pressed state, live count) ── */
const FilterChip = ({ active, onClick, label, count }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-[14px] font-medium transition-colors ${
      active
        ? "border-transparent bg-accent text-accent-ink"
        : "border-line-strong bg-surface-1/60 text-ink-2 hover:text-ink-1"
    }`}
  >
    {label}
    <span className={`font-mono text-[11px] tabular-nums ${active ? "text-accent-ink/80" : "text-ink-3"}`}>{count}</span>
  </button>
);

const FILTERS = [
  { key: "all", label: "All", count: TOTAL },
  { key: "flagship", label: "Flagship", count: flagships.length },
  ...ossGroups.map((g) => ({ key: g.key, label: g.label, count: g.items.length })),
];

const Projects = () => {
  const [filter, setFilter] = useState("all");
  const stageRef = useRef(null);

  const showFlagships = filter === "all" || filter === "flagship";
  const visibleGroups = useMemo(
    () => (filter === "all" ? ossGroups : ossGroups.filter((g) => g.key === filter)),
    [filter]
  );
  const visibleOssCount = visibleGroups.reduce((n, g) => n + g.items.length, 0);

  return (
    <section className="relative min-h-screen overflow-hidden bg-bg pt-28 text-ink-1">
      <AmbientBackdrop hues={["var(--accent)", "var(--cat-eng)", "var(--fuchsia)"]} className="fly-ambient" />
      <FlyThrough stageRef={stageRef} layoutKey={filter} />
      <div ref={stageRef} className="relative mx-auto w-full max-w-container px-5 sm:px-8">

        {/* ── Page header ── (data-fly marks what the 3D flight moves).
              Still from the first paint: the arriving tiles are the entrance. */}
        <div data-fly="sign">
          <h1 className="max-w-[18ch] text-h1 font-extrabold tracking-tight">
            Work that <span className="serif-accent text-grad pr-[0.06em]">shipped</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-2">
            {flagships.length} flagship builds — production systems, published research and a
            full chess platform — plus {ossRepos.length} open-source tools, grouped by what they do.
          </p>
          <p className="mt-3 font-mono text-[13px] tabular-nums text-ink-3">
            <CountUp to={TOTAL} /> projects · <CountUp to={publications.length} /> research papers
          </p>

          {/* ── Filter chips — live counts, show/hide only (everything in the
                active filter stays fully visible; no pagination) ── */}
          <div role="group" aria-label="Filter projects by category" className="mt-8 flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <FilterChip
                key={f.key}
                active={filter === f.key}
                onClick={() => setFilter(f.key)}
                label={f.label}
                count={f.count}
              />
            ))}
          </div>
        </div>

        {/* ── Flagship work: bento grid ── */}
        {showFlagships && (
          <div className="cv-auto-lg mt-14">
            <div data-fly="sign" className="flex flex-wrap items-baseline gap-3">
              <h2 className="eyebrow">Flagship work</h2>
              <span className="font-mono text-[12px] tabular-nums text-ink-3">{flagships.length}</span>
              <span aria-hidden className="h-px min-w-8 flex-1 bg-line" />
            </div>
            <div className="mt-6 grid grid-flow-dense grid-cols-1 gap-4 md:auto-rows-[minmax(250px,auto)] md:grid-cols-4">
              {flagships.map((p, i) => (
                <FlagshipTile key={p.name} project={p} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* ── Open-source tooling: grouped cards, everything visible ── */}
        {visibleGroups.length > 0 && (
          <div className={`cv-auto-lg ${showFlagships ? "mt-20" : "mt-14"}`}>
            <div data-fly="sign">
              <Reveal className="fly-in">
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="eyebrow">Open source</h2>
                  <span className="font-mono text-[12px] tabular-nums text-ink-3">{visibleOssCount} repos</span>
                  <span aria-hidden className="h-px min-w-8 flex-1 bg-line" />
                </div>
              </Reveal>
            </div>

            {visibleGroups.map((group) => (
              <div key={group.key} className="mt-10 first-of-type:mt-6">
                <div data-fly="sign">
                  <Reveal className="fly-in">
                    <h3 className="font-serif text-2xl italic text-ink-1">
                      {group.label}{" "}
                      <span className="font-mono not-italic text-[12px] tabular-nums text-ink-3">{group.items.length}</span>
                    </h3>
                  </Reveal>
                </div>
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {group.items.map((repo, i) => (
                    <OssCard key={repo.name} repo={repo} hue={group.hue} index={i} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default Projects;

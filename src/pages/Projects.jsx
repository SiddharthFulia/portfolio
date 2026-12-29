import { useCallback, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";

import { projects, publications } from "../constants";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import CountUp from "../components/redesign/ui/CountUp";
import FlyThrough from "../components/effects/flythrough/FlyThrough";
import FlagshipTile from "../components/projects/FlagshipTile";
import OssGroup from "../components/projects/OpenSource";
import ProjectFilter from "../components/projects/ProjectFilter";
import { useTravel } from "../components/projects/useTravel";
import "../components/projects/projects.css";

/* ── Data mapping (presentation only — source of truth stays constants/index.js) ──
   Flagships = the entries that ship with an iconUrl, in their `order`.
   Open source = everything else, grouped by the first segment of the tag.
   Every count and every sentence on the page derives from these arrays. */

const flagships = projects.filter((p) => p.iconUrl).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
const ossRepos = projects.filter((p) => !p.iconUrl);
const TOTAL = flagships.length + ossRepos.length;

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const inWords = (n) => WORDS[n] ?? String(n);

/* type = its name in the address, about = the sentence next to the heading,
   lead = the repo on the feature card, layout = which side its picture is on. */
const OSS_GROUPS = {
  AI: { type: "ai", label: "AI tooling", hue: "var(--cat-ai)", about: "for prompts, retrieval, model choice and GPU queues.", layout: "left", lead: "comfy-workflow-builder" },
  Video: { type: "video", label: "Video tooling", hue: "var(--cat-sim)", about: "for cutting, stitching, film grain, titles and smooth motion.", layout: "right", lead: "scene-cut-detector" },
  "3D": { type: "3d", label: "3D & splats", hue: "var(--cat-game)", about: "for hand tracking and Gaussian splats.", layout: "left", lead: "handflow-3d" },
  Frontend: { type: "frontend", label: "Frontend", hue: "var(--cat-tool)", about: "for scroll stories and keeping secrets in the browser.", layout: "row" },
};

const ossGroups = (() => {
  const byKey = new Map();
  for (const repo of ossRepos) {
    const key = String(repo.tag || "").split("·")[0].trim() || "Other";
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(repo);
  }
  return [...byKey].map(([key, repos]) => {
    const known = OSS_GROUPS[key] || { type: key.toLowerCase(), label: key, hue: "var(--accent)", about: "on GitHub.", layout: "row" };
    const items = [...repos].sort((a, b) => (b.name === known.lead) - (a.name === known.lead));
    return { ...known, key: known.type, items, about: `${inWords(items.length)} ${items.length === 1 ? "tool" : "tools"} ${known.about}` };
  });
})();

const FLAGSHIP_HUE = "var(--cat-eng)";
const marks = (key, hue, n) => Array.from({ length: n }, () => ({ key, hue }));
const FILTERS = (() => {
  const kinds = [
    { key: "flagship", label: "Flagship", hue: FLAGSHIP_HUE, marks: marks("flagship", FLAGSHIP_HUE, flagships.length) },
    ...ossGroups.map((g) => ({ key: g.key, label: g.label, hue: g.hue, marks: marks(g.key, g.hue, g.items.length) })),
  ];
  return [{ key: "all", label: "All", hue: "var(--pj-all)", marks: kinds.flatMap((k) => k.marks) }, ...kinds];
})();

/* The first flagship is the full-width feature. The rest stand three to a
   row, and the last rows take halves, so the grid always closes. */
const flagshipSpan = (i, count) => {
  const rest = count - 1;
  const halves = rest % 3 === 2 ? 2 : rest % 3 === 1 ? 4 : 0;
  if (i === 0 || rest === 1) return "md:col-span-6";
  const pair = rest % 2 && i === 1 ? "md:col-span-6" : "md:col-span-3"; // two to a row on tablets
  return `${pair} ${i > rest - halves ? "lg:col-span-3" : "lg:col-span-2"}`;
};

const Projects = () => {
  const [params, setParams] = useSearchParams();
  const stageRef = useRef(null);
  const ghostsRef = useRef(null);
  const asked = params.get("type")?.toLowerCase();
  const filter = FILTERS.some((f) => f.key === asked) ? asked : "all";
  const beforeChange = useTravel({ stageRef, ghostsRef, layoutKey: filter });

  const choose = useCallback((next) => {
    if (next === filter) return;
    const at = (key) => FILTERS.findIndex((f) => f.key === key);
    beforeChange(at(next) > at(filter) ? 1 : -1);
    setParams((now) => {
      const p = new URLSearchParams(now);
      if (next === "all") p.delete("type");
      else p.set("type", next);
      return p;
    }, { replace: true, preventScrollReset: true });
  }, [filter, beforeChange, setParams]);

  const showFlagships = filter === "all" || filter === "flagship";
  const visibleGroups = useMemo(() => (filter === "all" ? ossGroups : ossGroups.filter((g) => g.key === filter)), [filter]);
  const shown = FILTERS.find((f) => f.key === filter);

  return (
    <section className="relative min-h-screen overflow-hidden bg-bg pb-10 pt-28 text-ink-1">
      <AmbientBackdrop hues={["var(--accent)", "var(--cat-eng)", "var(--fuchsia)"]} className="fly-ambient" />
      <FlyThrough stageRef={stageRef} layoutKey={filter} />
      <div ref={ghostsRef} aria-hidden className="pointer-events-none absolute inset-0" />
      <div ref={stageRef} className="relative mx-auto w-full max-w-container px-5 sm:px-8">

        {/* ── Page header ── (data-fly marks what the 3D flight moves).
              Still from the first paint: the arriving tiles are the entrance. */}
        <div data-fly="sign">
          <h1 className="max-w-[18ch] text-h1 font-extrabold tracking-tight">
            Work that <span className="serif-accent text-grad pr-[0.06em]">shipped</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-2">
            {flagships.length} flagship builds — published research and a full chess
            platform — plus {ossRepos.length} <span className="whitespace-nowrap">open-source</span> tools, grouped by what they do.
          </p>
          <p className="mt-3 text-[15px] tabular-nums text-ink-2">
            <CountUp to={TOTAL} /> projects · <CountUp to={publications.length} /> research papers
          </p>
          <ProjectFilter options={FILTERS} value={filter} onChange={choose} />
          <p role="status" className="sr-only">{filter === "all" ? "Showing all projects" : `Showing ${shown.marks.length} projects: ${shown.label}`}</p>
        </div>

        {/* ── Flagship work ── */}
        {showFlagships && (
          <div className="cv-auto-lg pt-14">
            <div data-fly="sign" data-travel="sign flagship">
              <h2 className="text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-[2rem]">
                Flagship <span className="serif-accent">work</span>
              </h2>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-6">
              {flagships.map((p, i) => (
                <FlagshipTile key={p.name} project={p} feature={i === 0} className={flagshipSpan(i, flagships.length)} />
              ))}
            </div>
          </div>
        )}

        {/* ── Open source: a block per category, everything visible ── */}
        {visibleGroups.length > 0 && (
          <div className={`cv-auto-lg ${showFlagships ? "pt-24 sm:pt-28" : "pt-14"}`}>
            <div data-fly="sign" data-travel="sign open source">
              <h2 className="text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-[2rem]">
                Open <span className="serif-accent">source</span>
              </h2>
            </div>
            {visibleGroups.map((group) => <OssGroup key={group.key} group={group} />)}
          </div>
        )}
      </div>
    </section>
  );
};

export default Projects;

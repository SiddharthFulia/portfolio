// A flagship card. The first one is the feature: picture beside the text over
// the full width. The others carry the picture on top.
import { Link } from "react-router-dom";
import GlassCard from "../redesign/ui/GlassCard";
import MediaPoster from "../redesign/media/MediaPoster";
import { PROJECT_COVERS } from "../redesign/covers";
import ChessCover from "./ChessCover";
import ShareButtons from "./ShareButtons";
import Stack from "./Stack";

const ACTION_PRIMARY =
  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-accent px-5 text-[15px] font-semibold text-accent-ink transition-opacity hover:opacity-90";
const ACTION_SECONDARY =
  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line-strong px-5 text-[15px] font-medium text-ink-1 transition-colors hover:bg-surface-2";

function Picture({ project, className }) {
  const Cover = project.slug === "chess" ? ChessCover : PROJECT_COVERS[project.name];
  return (
    <div className={`relative overflow-hidden bg-surface-2 ${className}`}>
      <div className="absolute inset-0 transition-transform duration-700 ease-out-expo group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        {Cover ? (
          <Cover className="h-full w-full" />
        ) : (
          <MediaPoster slug={project.slug || project.name} title={project.name} alt={`${project.name} preview`} className="h-full w-full" />
        )}
      </div>
    </div>
  );
}

export default function FlagshipTile({ project, feature = false, className = "" }) {
  const hue = project.hue || "var(--accent)";
  return (
    <div data-fly="tile" data-fly-label={project.name} data-fly-hue={hue} data-travel={project.name} className={className}>
      <GlassCard hue={hue} className={`flex h-full min-w-0 flex-col ${feature ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.22fr)]" : ""}`}>
        <Picture
          project={project}
          className={feature ? "aspect-[16/10] w-full shrink-0 border-b border-line lg:order-2 lg:aspect-auto lg:min-h-[440px] lg:border-b-0 lg:border-l" : "aspect-[16/9] w-full shrink-0 border-b border-line"}
        />
        <div className={`relative flex min-w-0 flex-1 flex-col p-6 sm:p-7 ${feature ? "lg:justify-center lg:p-10" : ""}`}>
          <span className="eyebrow">{project.tag}</span>
          <h3 className={`mt-2.5 text-balance break-words font-bold tracking-tight text-ink-1 ${feature ? "text-3xl sm:text-[2.6rem] sm:leading-[1.05]" : "text-[1.4rem] leading-snug"}`}>
            {project.name}
          </h3>
          <p className={`mt-3 text-[15px] leading-relaxed text-ink-2 ${feature ? "max-w-xl sm:text-[16px]" : ""}`}>{project.description}</p>
          <Stack items={project.stack} className="mt-3 text-[14px]" />

          <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 pt-5 ${feature ? "" : "mt-auto"}`}>
            {project.route && (
              <Link to={project.route} className={ACTION_PRIMARY}>
                {project.routeLabel || "Open"}
              </Link>
            )}
            {project.link && (
              <a href={project.link} target="_blank" rel="noopener noreferrer" className={ACTION_SECONDARY}>
                {project.linkLabel} <span aria-hidden>↗</span>
              </a>
            )}
            <ShareButtons url={project.link || window.location.href} name={project.name} className={project.route || project.link ? "" : "-ml-3"} />
          </div>

          {project.note && (
            <p className="mt-4 flex items-center gap-2 text-[14px] text-ink-2">
              <svg aria-hidden className="shrink-0" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0110 0v4" /></svg>
              {project.note}
            </p>
          )}
        </div>
      </GlassCard>
    </div>
  );
}

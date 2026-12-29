// "Selected work" on Home: a bento grid of flagships.
// Every tile keeps its picture and its words apart, so no word of a screenshot
// shows through behind the text. Every blurb is shown in full.
//
// <BentoProjects projects={FLAGSHIPS} />
// project: { title, tag, size, href, slug, blurb, stack }. `slug` names the
// captured surface in public/media/manifest.json, the same art as on /projects.
import { Link } from "react-router-dom";
import GlassCard from "../ui/GlassCard";
import Reveal from "../motion/Reveal";
import MediaPoster from "../media/MediaPoster";

// Nothing can hover on a phone, so there the loop plays while its picture is on screen.
const TOUCH = typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

// xl: 2x2. wide: 2x1, with the picture beside the words where there is room. sm: 1x1.
const SIZES = {
  xl: { tile: "md:col-span-2 md:row-span-2", card: "", picture: "" },
  wide: {
    tile: "md:col-span-2",
    card: "lg:flex-row-reverse",
    picture: "lg:aspect-auto lg:w-[56%] lg:flex-none lg:border-b-0 lg:border-l",
  },
  sm: { tile: "", card: "", picture: "" },
};

export default function BentoProjects({ projects }) {
  return (
    <div className="grid auto-rows-[minmax(300px,auto)] grid-flow-dense grid-cols-1 gap-4 md:grid-cols-4">
      {projects.map((p, i) => {
        const size = SIZES[p.size] ?? SIZES.sm;
        return (
          <Reveal key={p.title} delay={(i % 4) * 0.06} className={size.tile}>
            <GlassCard as={Link} to={p.href} className={`flex h-full flex-col ${size.card}`}>
              <div className={`relative aspect-[16/10] min-h-[150px] overflow-hidden border-b border-line md:aspect-auto md:flex-1 ${size.picture}`}>
                <div className="absolute inset-0 transition-transform duration-700 ease-out-expo motion-safe:group-hover:scale-[1.03]">
                  <MediaPoster
                    slug={p.slug}
                    title={p.title}
                    alt={`${p.title} preview`}
                    play={TOUCH ? "inView" : "hover"}
                    className="h-full w-full [&_img]:object-left-top [&_video]:object-left-top"
                  />
                </div>
                <span aria-hidden className="pointer-events-none absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-line bg-surface-1/90 text-ink-1 transition-all duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:text-accent">↗</span>
              </div>
              <div className={`flex flex-col p-5 lg:p-6 ${p.size === "wide" ? "lg:min-w-0 lg:flex-1 lg:justify-end" : ""}`}>
                <span className="eyebrow">{p.tag}</span>
                <h3 className={`mt-2 font-bold tracking-tight text-ink-1 ${p.size === "xl" ? "text-4xl" : "text-2xl"}`}>{p.title}</h3>
                <p className={`mt-2 text-ink-2 ${p.size === "xl" ? "max-w-md text-[15px]" : "text-[14px]"}`}>{p.blurb}</p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {p.stack.map((s) => (
                    <li key={s} className="rounded-full border border-line bg-surface-1/60 px-2.5 py-1 font-mono text-[11px] text-ink-2">{s}</li>
                  ))}
                </ul>
              </div>
            </GlassCard>
          </Reveal>
        );
      })}
    </div>
  );
}

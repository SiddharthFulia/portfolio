// The heading of one category: its marks, its name and its count in one line
// of type, and a sentence beside it. Goes with CategoryRail.
//
//   <CategoryHead title="Arcade" count={5} unit={["game", "games"]} hue="var(--cat-ai)" about="…" />
//   total={5} count={2}   while a search leaves only some
import CountRoll from "./CountRoll";
import "./category-rail.css";

const MOST_MARKS = 24;

export default function CategoryHead({ as: As = "h2", title, count, total = count, unit: [one, many], hue = "var(--accent)", about, aside, titleClass = "text-[1.4rem] sm:text-[1.6rem]", className = "" }) {
  return (
    <div className={`cat-head ${className}`}>
      <div className="min-w-0">
        {total <= MOST_MARKS && (
          <span aria-hidden className="rail-marks cat-head-marks" style={{ "--hue": hue, "--pitch": "8px" }}>
            {Array.from({ length: total }, (_, i) => <i key={i} data-off={i >= count || undefined} />)}
          </span>
        )}
        <As className={`cat-head-title ${titleClass}`}>
          {title}
          <span aria-hidden className="cat-head-count"><CountRoll value={count} /></span>
          <span className="sr-only">, {count === total ? "" : `${count} of `}{total} {total === 1 ? one : many}</span>
        </As>
      </div>
      {about && <p className="cat-head-about">{about}</p>}
      {aside}
    </div>
  );
}

// The open source section: one block per category. A block opens with a wide
// feature card, and the blocks take turns in which side its picture is on.
import CardPicture from "../redesign/ui/CardPicture";
import GlassCard from "../redesign/ui/GlassCard";
import SourceCode from "../effects/source-code/SourceCode";
import Marks from "./Marks";
import ShareButtons from "./ShareButtons";
import Stack from "./Stack";

// How wide the picture gets, so the browser fetches the right file.
const sizesFor = (look) => {
  const lead = look.includes("oss-lead");
  const wide = lead ? "760px" : look.includes("oss-half") ? "560px" : "380px";
  return `(min-width: 1280px) ${wide}, (min-width: 640px) ${lead ? "92vw" : "46vw"}, ${look.includes("oss-small") ? "136px" : "92vw"}`;
};

function OssCard({ repo, hue, look }) {
  const cut = repo.name.lastIndexOf("-") + 1;
  return (
    <div data-fly="tile" data-fly-label={repo.name} data-fly-hue={hue} data-travel={repo.name} className={`oss ${look}`}>
      <GlassCard hue={hue} className="oss-card">
        <CardPicture id={`repos/${repo.name}`} hue={hue} className="oss-picture" sizes={sizesFor(look)}>
          <SourceCode hue={hue} />
        </CardPicture>
        <div className="oss-text">
          <h4 className="oss-name">
            {repo.link ? (
              <a href={repo.link} target="_blank" rel="noopener noreferrer" className="oss-link">
                {/* The arrow stays with the last word when a long name wraps. */}
                {repo.name.slice(0, cut)}
                <span className="whitespace-nowrap">
                  {repo.name.slice(cut)}
                  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M8.5 7H17v8.5" /></svg>
                </span>
                <span className="sr-only"> on {repo.linkLabel}</span>
              </a>
            ) : repo.name}
          </h4>
          <p className="oss-about">{repo.description}</p>
          <div className="oss-foot">
            <Stack items={repo.stack} />
            <ShareButtons url={repo.link || window.location.href} name={repo.name} className="oss-share" />
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

// Which spot each card takes: first the feature (picture beside the text, over
// the full width), then two halves or four, then rows of three. Whatever the
// number, the last row closes.
function looks(count, layout) {
  const lead = layout !== "row" && count > 1 ? 1 : 0;
  const rest = count - lead;
  const halves = rest === 1 ? 0 : rest % 3 === 2 ? 2 : rest % 3 === 1 ? 4 : 0;
  return Array.from({ length: count }, (_, i) => {
    const n = i - lead;
    const spot = n < 0 ? `oss-lead ${layout === "right" ? "oss-lead-right" : ""}` : rest === 1 ? "oss-full" : n < halves ? "oss-half" : "oss-third";
    // Two columns on tablets; on phones every third card is large.
    const pair = n < 0 || (n === 0 && rest % 2) ? "oss-pair" : "";
    return `${spot} ${pair} ${i % 3 ? "oss-small" : ""}`;
  });
}

export default function OssGroup({ group }) {
  const spots = looks(group.items.length, group.layout);
  return (
    <section aria-labelledby={`oss-${group.key}`} className="oss-group">
      <div data-fly="sign" data-travel={`sign ${group.key}`} className="oss-head">
        <div className="min-w-0">
          <Marks hues={group.items.map(() => ({ key: group.key, hue: group.hue }))} className="pj-marks-on" />
          <h3 id={`oss-${group.key}`} className="mt-3 text-[1.4rem] font-bold leading-tight tracking-tight text-ink-1 sm:text-[1.6rem]">{group.label}</h3>
        </div>
        <p className="text-[15px] leading-relaxed text-ink-2 sm:text-[16px]">{group.about}</p>
      </div>
      <div className="oss-grid">
        {group.items.map((repo, i) => <OssCard key={repo.name} repo={repo} hue={group.hue} look={spots[i]} />)}
      </div>
    </section>
  );
}

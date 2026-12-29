// One role as a full panel: the words on the left, its picture on the right.
// data-* hooks: [data-plate] the picture, [data-line] text that settles in
// after the edge has passed, [data-art] the drawing that eases back to size.
import ChapterArt from "./chapterArt";

export default function Chapter({ item, index, className = "" }) {
  let line = 0;
  const settle = () => ({ "data-line": "", style: { "--i": line++ } });

  return (
    <article data-chapter className={`cr-chapter ${className}`} style={{ "--hue": item.hue }}>
      <div className="cr-words">
        <div>
          <p {...settle()} className="cr-period">{item.period}</p>
          <h3 {...settle()} className="cr-org">{item.org}</h3>
          <p {...settle()} className="cr-role">{item.role}</p>
        </div>
        <ul className="cr-points">
          {item.points.map((p) => (
            <li key={p} {...settle()}>{p}</li>
          ))}
        </ul>
      </div>
      <div data-plate className="cr-plate">
        <div aria-hidden data-art className="cr-art"><ChapterArt name={item.art} index={index} /></div>
        <p {...settle()} className="cr-metric">
          <span className="cr-metric-value">{item.metric.value}</span>
          <span className="cr-metric-label">{item.metric.label}</span>
        </p>
      </div>
    </article>
  );
}

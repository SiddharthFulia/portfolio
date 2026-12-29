// A picture before and after, with a handle between them. Dragged with mouse or
// finger, moved with the arrow keys.
import { useState } from "react";
import useUrl from "./useUrl";

export default function Compare({ before, after, stale }) {
  const a = useUrl(before), b = useUrl(after);
  const [at, setAt] = useState(50);
  const [box, setBox] = useState([4, 3]);
  return (
    <div className="tl-compare" data-stale={stale || undefined} style={{ "--at": `${at}%`, aspectRatio: `${box[0]} / ${box[1]}` }}>
      <img src={b} alt="After" onLoad={(e) => setBox([e.target.naturalWidth || 4, e.target.naturalHeight || 3])} />
      <img src={a} alt="Before" className="tl-compare-old" />
      <i aria-hidden className="tl-compare-line" />
      <span aria-hidden className="tl-compare-tag">Before</span><span aria-hidden className="tl-compare-tag" data-right>After</span>
      <input type="range" min="0" max="100" value={at} aria-label="Before and after" onChange={(e) => setAt(Number(e.target.value))} />
    </div>
  );
}

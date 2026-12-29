// The filter on /projects: one connected control, one choice at a time. Every
// project is a small bar in its category's colour; choosing a category lights
// its bars and slides the marker over to it.
//
// A radio group: Tab reaches it once, the arrow keys move the choice.
import { useRef } from "react";
import { Button } from "../ui";
import Marks from "./Marks";

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export default function ProjectFilter({ options, value, onChange }) {
  const box = useRef(null);
  const at = Math.max(0, options.findIndex((o) => o.key === value));

  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    let next = null;
    if (STEP[e.key]) next = (at + STEP[e.key] + options.length) % options.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    if (next === null) return;
    e.preventDefault(); // also keeps the 3D view from hopping rows
    onChange(options[next].key);
    box.current.querySelectorAll('[role="radio"]')[next]?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={box}
      role="radiogroup"
      aria-label="Show projects"
      className="pj-filter"
      data-value={value}
      onKeyDown={onKeyDown}
      style={{ "--n": options.length, "--at": at, "--col": at % 3, "--row": Math.floor(at / 3), "--rows": Math.ceil(options.length / 3), "--pick": options[at].hue }}
    >
      <span aria-hidden className="pj-marker" />
      {options.map((o, i) => (
        <Button
          key={o.key}
          variant="subtle"
          role="radio"
          aria-checked={i === at}
          aria-label={`${o.label}, ${o.marks.length} projects`}
          tabIndex={i === at ? 0 : -1}
          onClick={() => onChange(o.key)}
          className="pj-option"
        >
          {/* One line, one size: the figure shares the label's centre. */}
          <span className="pj-label">
            {o.label}
            <span className="pj-count">{o.marks.length}</span>
          </span>
          <Marks hues={o.marks} className={o.key === "all" ? "pj-marks-fine" : ""} />
        </Button>
      ))}
    </div>
  );
}

// The switch of a page with many shelves, of which it shows one at a time. All
// of them stand there at once, as tiles in even rows: nothing is swiped and
// nothing waits behind an arrow. Further down the page the tiles turn into one
// slim row under the header, or, where that has no room for every name, into a
// button that opens the tiles again.
//
//   <ShelfRail
//     label="Kinds of tools" unit={["tool", "tools"]}
//     value={shelf} onChange={setShelf}
//     shown={shownShelf}      what the panel holds, if that comes a moment after the choice
//     panelId="tools-panel"   its scroll-margin-top says where a new shelf starts
//     options={[
//       { key: "all", label: "All", count: 660, icon: <LayoutGrid /> },
//       { key: "media", label: "Video and sound", short: "Media", count: 54, hue: "…", icon: <Clapperboard /> },
//     ]}                      short: the name for a narrow tile
//   />
//
// A press never moves the page: the shelf changes below the tiles. Only from
// further down, where the slim row is, the new shelf starts right under that row.
//
// Put it right before the panel, in the same parent: the slim row sticks inside that.
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import useMedia from "../../../hooks/useMedia";
import { afterPaint } from "../../effects/afterPaint";
import { Button } from "../../ui";
import { play } from "../motion/play";
import { useLenis } from "../motion/SmoothScroll";
import CategoryRail from "./CategoryRail";
import { jumpTo, stuckAt, underHeader } from "./underHeader";
import "./shelf-rail.css";

const LEAST = 76; // px, the narrowest tile

/** The slim row where all names don't fit: the chosen one, and the tiles on request. */
function Pocket({ options, now, unit, tiles }) {
  const id = useId();
  const box = useRef(null);
  const sheet = useRef(null);
  const [open, setOpen] = useState(false);

  const close = useCallback((back) => {
    if (back) box.current.querySelector(".shelf-now").focus({ preventScroll: true });
    const run = play(sheet.current, [{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: "0 -8px" }], { duration: 140, easing: "ease-in", fill: "forwards" });
    if (run) run.addEventListener("finish", () => setOpen(false)); else setOpen(false);
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const el = sheet.current;
    play(el, [{ opacity: 0, translate: "0 -10px", clipPath: "inset(0 0 62% 0 round 28px)" }, { opacity: 1, translate: "0 0", clipPath: "inset(-40px -40px -60px -40px round 28px)" }], { duration: 320 });
    el.querySelector('[tabindex="0"]').focus({ preventScroll: true });
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(true); } };
    const onAway = (e) => { if (!box.current.contains(e.target)) close(); };
    document.addEventListener("keydown", onKey, true);
    ["pointerdown", "wheel", "touchmove"].forEach((t) => window.addEventListener(t, onAway, { passive: true }));
    return () => {
      document.removeEventListener("keydown", onKey, true);
      ["pointerdown", "wheel", "touchmove"].forEach((t) => window.removeEventListener(t, onAway));
    };
  }, [open, close]);

  return (
    <div ref={box} className="shelf-pocket" data-open={open || undefined}>
      <Button variant="bare" className="shelf-now" aria-expanded={open} aria-controls={id} aria-label={`${now.label}, ${now.count} ${unit[1]}. Change`} onClick={() => (open ? close() : setOpen(true))} style={{ "--hue": now.hue ?? "var(--accent)" }}>
        <span aria-hidden className="slab-rim" />
        <span className="rail-icon">{now.icon}</span>
        <span className="shelf-name">{now.label}<span className="rail-count">{now.count}</span></span>
        <span className="shelf-change">Change<ChevronDown size={18} aria-hidden /></span>
      </Button>
      {/* arrows only try a shelf, a press or Enter also closes */}
      {open && <div ref={sheet} id={id} className="shelf-sheet" onClick={(e) => { if (e.target.closest(".rail-option")) close(true); }}>{tiles}</div>}
    </div>
  );
}

export default memo(function ShelfRail({ options, value, shown = value, onChange, label, unit, panelId, className = "" }) {
  const full = useRef(null);
  const dock = useRef(null);
  const lenis = useLenis();
  const wide = useMedia("(min-width: 1024px)");
  const phone = useMedia("(max-width: 639px)"); // names without numbers: four to a line instead of three
  const [ready, setReady] = useState(false); // the slim row isn't needed for the first picture
  useEffect(() => afterPaint(() => setReady(true)), []);

  // --switch, on the parent: from the top of the tiles to the shelf. A link to a shelf stops that far above it,
  // so the tiles are there as well (usePlace.js reads scroll-margin-top).
  useLayoutEffect(() => {
    const note = () => full.current.parentElement.style.setProperty("--switch", `${Math.round(document.getElementById(panelId).getBoundingClientRect().top - full.current.getBoundingClientRect().top)}px`);
    note();
    const sizes = new ResizeObserver(note);
    sizes.observe(full.current);
    return () => sizes.disconnect();
  }, [panelId]);

  // The slim row takes over when the last line of tiles goes under it.
  useEffect(() => {
    const bar = dock.current;
    const look = () => {
      const { bottom, height } = full.current.getBoundingClientRect();
      const past = height > 0 && bottom < parseFloat(getComputedStyle(bar).top) + 60;
      if (past === bar.hasAttribute("data-past")) return;
      bar.toggleAttribute("data-past", past);
      full.current.toggleAttribute("data-past", past);
    };
    const sizes = new ResizeObserver(look);
    sizes.observe(full.current);
    const stop = underHeader(bar, look);
    return () => { sizes.disconnect(); stop(); };
  }, []);

  // Chosen from further down: the new shelf starts right under the slim row, which stays where it is.
  const was = useRef(shown);
  useLayoutEffect(() => {
    if (was.current === shown) return;
    was.current = shown;
    if (!dock.current.hasAttribute("data-past")) return;
    const panel = document.getElementById(panelId);
    const gap = parseFloat(getComputedStyle(panel).marginTop);
    const over = panel.getBoundingClientRect().top - stuckAt(dock.current) - dock.current.firstChild.offsetHeight - gap;
    if (over < 0) jumpTo(Math.ceil(window.scrollY + over), lenis);
  }, [shown, panelId, lenis]);

  const tight = useMemo(() => options.map((o) => ({ ...o, label: o.short ?? o.label, name: o.label })), [options]);
  const names = useMemo(() => options.map(({ key, label: name, count, hue }) => ({ key, label: name, hue, name: `${name}, ${count} ${unit[1]}` })), [options, unit]);
  const shared = { label, unit, value, onChange, panelId, kind: "tabs" };
  const tiles = <CategoryRail {...shared} tiles bare={phone} cell={LEAST} options={wide ? options : tight} />;
  return (
    <>
      {/* above the tiles: a sticky row never rises higher than its own place */}
      <div ref={dock} className="rail-dock shelf-dock" data-below-nav="">
        <div className="shelf-slim">
          {ready && (wide ? <CategoryRail {...shared} small cell={36} options={names} /> : <Pocket options={options} now={options.find((o) => o.key === value)} unit={unit} tiles={tiles} />)}
        </div>
      </div>
      <div ref={full} className={`shelf-tiles ${className}`}>{tiles}</div>
    </>
  );
});

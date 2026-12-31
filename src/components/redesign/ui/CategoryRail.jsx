// The site's switch, in the glass of the header: the same slab, the same capsule
// on the choice and the same lens under the pointer (glass/rail.js). Label and
// count are the same size in the same face on one line; the colour of a category
// lives in the small marks below them, one mark per item.
//
//   <CategoryRail
//     label="Filter feeds"                       what the row is, for screen readers
//     unit={["feed", "feeds"]}                   "Imagery, 4 feeds"
//     value={cat} onChange={setCat}
//     options={[
//       { key: "all", label: "All", count: 11, whole: true },   whole: the sum of the others,
//                                                                 or of the keys in a list
//       { key: "imagery", label: "Imagery", count: 4, hue: "var(--cat-ai)" },
//     ]}
//   />
//
// kind     "filter" (default)  radio group: Tab reaches it once, arrows choose
//          "tabs"              the same as tabs; give panelId
//          "links"             each option has an href; arrows move the focus
//          "toggle"            one option that is on or off
// count    leave it out for a row without numbers
// total    when a search lowers the count: the marks that fall away stay as shadows
// cell     equal cells in as many columns as the longest label leaves room for,
//          never under that many px, for narrow panels; wide: true gives an
//          option a line of its own
// marks    false: numbers only
// bare     names only, in small type and close together, where numbers would cost a line
// tiles    options as tiles with an icon ({ icon: <Image /> }), in even rows; on a
//          phone the icon stands above the name. Goes with cell.
// small    keeps the type at 14 px on wide screens too
// tight    for a panel full of controls, such as the video editor's: low options
//          in small type; a finger still gets 44 px
// upright  one under the other, the numbers in a column on the right
//
// An option may also have name (what a picture as label is called), title and
// disabled.
//
// A row that doesn't fit breaks into even lines, so all of it stays in sight. Only
// where a phone would need more than two is it swiped, with a cut-off edge, and
// always brings the choice into view.
import { useCallback, useLayoutEffect, useRef } from "react";
import { Button } from "../../ui";
import { Capsule } from "../../glass/GlassLens";
import { attachRail } from "../../glass/rail";
import CountRoll from "./CountRoll";
import "./category-rail.css";

const ROLES = {
  filter: { box: "radiogroup", option: "radio", state: "aria-checked" },
  tabs: { box: "tablist", option: "tab", state: "aria-selected" },
  links: { state: "aria-current" },
  toggle: { box: "group", state: "aria-pressed" },
};
const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
const MOST_MARKS = 16; // above that a bar says more than a comb
const MOST_FINE = 36;  // the same for the thin marks of "All"
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// How many columns: all in one line if they fit, else lines as full as they can
// be without making it much taller. What is left for the last line shares it.
const ROOM = 10; // least px on each side of a label
const EDGE = 5;  // px between the options and the bar, as in category-rail.css
function columns(widths, least, room, pad) {
  if (room <= 0) return "none";
  const n = widths.length;
  const cell = Math.max(least, ...widths.map((w) => w + 2 * pad));
  if (n * cell <= room) return `repeat(${n}, minmax(0, 1fr))`;
  if (widths.every((w) => w + 2 * pad >= Math.min(least, 44)) && widths.reduce((sum, w) => sum + w + 2 * pad, 0) <= room) return `repeat(${n}, auto)`;
  let best = 1;
  let lowest = Infinity;
  for (let c = Math.max(1, Math.min(n, Math.floor(room / cell))); c > 0; c--) {
    const rows = Math.ceil(n / c);
    const cost = rows + ((rows * c - n) / c) * 1.5;
    if (cost < lowest) { best = c; lowest = cost; }
  }
  return `repeat(${best}, minmax(0, 1fr))`;
}
function lay(s, els, cols) {
  const across = +/^repeat\((\d+), minmax/.exec(cols)?.[1] || els.length;
  const rest = across < els.length ? els.length % across : 0;
  s.style.gridTemplateColumns = rest ? `repeat(${across * rest}, minmax(0, 1fr))` : cols;
  // all in one line, but only just: then an option really has no more room beside its label than was reckoned with
  if (cols.endsWith("auto)")) s.style.setProperty("--pad", `${ROOM}px`); else s.style.removeProperty("--pad");
  els.forEach((el, i) => { el.style.gridColumn = rest ? `span ${i < els.length - rest ? rest : across}` : ""; });
}
const plural = (n, [one, many]) => (n === 1 ? one : many);

const spoken = ({ label, name, count, total = count }, unit) =>
  count == null ? name : `${name ?? label}, ${total !== count ? `${count} of ` : ""}${total} ${plural(total, unit)}`;

function Marks({ option, parts, most }) {
  const { count, total = count, whole } = option;
  if (whole) {
    const of = parts.filter((p) => whole === true || whole.includes(p.key));
    if (total > MOST_FINE)
      return (
        <span aria-hidden className="rail-marks rail-parts">
          {of.map((p) => <i key={p.key} style={{ "--hue": p.hue, flexGrow: p.count }} hidden={!p.count} />)}
        </span>
      );
    return (
      <span aria-hidden className={`rail-marks ${total > 12 ? "rail-fine" : ""}`}>
        {of.map((p) => Array.from({ length: p.total ?? p.count }, (_, i) => <i key={`${p.key}${i}`} style={{ "--hue": p.hue }} data-off={i >= p.count || undefined} />))}
      </span>
    );
  }
  if (most > MOST_MARKS)
    return (
      <span aria-hidden className="rail-marks rail-bar">
        <i style={{ "--part": total / most }} data-off={count < total || undefined} />
        <i style={{ "--part": count / most }} />
      </span>
    );
  return (
    <span aria-hidden className="rail-marks">
      {Array.from({ length: total }, (_, i) => <i key={i} data-off={i >= count || undefined} />)}
    </span>
  );
}

export default function CategoryRail({
  label, options, value, onChange, kind = "filter", unit = ["item", "items"], cell, marks = true, tiles = false, small = false, tight = false, upright = false, bare = false, panelId, className = "",
}) {
  const box = useRef(null);
  const strip = useRef(null);
  const glass = useRef(null);
  const at = options.findIndex((o) => o.key === value);
  const role = ROLES[kind];
  const counted = !bare && options.some((o) => o.count != null);
  const parts = options.filter((o) => !o.whole);
  const most = Math.max(1, ...parts.map((o) => o.total ?? o.count ?? 0));
  const withMarks = counted && marks && !tiles;

  const items = () => [...strip.current.querySelectorAll(".rail-option")];

  useLayoutEffect(() => {
    glass.current = attachRail(box.current, strip.current);
    return () => glass.current.stop();
  }, []);
  const place = useCallback((glide) => glass.current.place(at < 0 ? null : items()[at], glide), [at]);

  const bring = useCallback((behavior) => {
    const s = strip.current;
    const el = at < 0 ? null : items()[at];
    if (el && s.scrollWidth > s.clientWidth) s.scrollTo({ left: el.offsetLeft - (s.clientWidth - el.offsetWidth) / 2, behavior: still() ? "auto" : behavior });
  }, [at]);

  // Before the marker is placed: it needs the final cells.
  const fit = useCallback(() => {
    const s = strip.current;
    const els = items().filter((el) => !el.dataset.wide);
    const natural = () => els.map((el) => Math.ceil(el.getBoundingClientRect().width));
    if (!cell) {
      if (upright || tight) return;
      box.current.removeAttribute("data-wrap");
      lay(s, els, "");
      const room = s.clientWidth;
      if (s.scrollWidth <= room + 1 || !room) return;
      const cols = columns(natural(), 44, room - 2 * EDGE, 0);
      const across = +/^repeat\((\d+)/.exec(cols)?.[1];
      if (across < 2 || (room < 600 && els.length > 2 * across)) return;
      box.current.setAttribute("data-wrap", "");
      lay(s, els, cols);
      return;
    }
    const room = s.clientWidth - (tight ? 6 : 2 * EDGE);
    if (tiles) {
      els.forEach((el) => { el.style.gridColumn = ""; });
      s.style.gridTemplateColumns = `repeat(${els.length}, max-content)`;
      lay(s, els, columns(natural(), cell, room, 0));
      return;
    }
    const range = document.createRange();
    // the label, or its marks where they are wider: "All" has one for each item
    const widths = els.map((el) => Math.max(...[...el.querySelectorAll(".rail-line, .rail-marks")].map((part) => {
      range.selectNodeContents(part);
      return Math.ceil(range.getBoundingClientRect().width);
    })));
    lay(s, els, columns(widths, cell, room, tight ? 5 : bare ? 3 : ROOM));
  }, [cell, tight, tiles, upright, bare]);

  const labels = options.map((o) => (typeof o.label === "string" ? o.label : o.key)).join("|");
  const first = useRef(true);
  useLayoutEffect(fit, [fit, labels]);
  useLayoutEffect(() => {
    let there = true;
    document.fonts?.ready.then(() => { if (there) { fit(); place(false); } });
    return () => { there = false; };
  }, [fit]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    place(!first.current);
    bring(first.current ? "auto" : "smooth");
    if (!first.current) box.current.dataset.live = "";
    first.current = false;
  }, [place, bring]);

  // Which ends have more, and the marker's place when sizes change. A layout
  // effect: it also stops while the next page loads and React lets go of refs.
  useLayoutEffect(() => {
    const s = strip.current;
    const ends = () => {
      const more = s.scrollWidth - s.clientWidth;
      box.current.toggleAttribute("data-more-left", s.scrollLeft > 4);
      box.current.toggleAttribute("data-more-right", s.scrollLeft < more - 4);
    };
    let width = s.clientWidth;
    const sizes = new ResizeObserver(() => {
      if (s.clientWidth !== width) fit();
      place(false);
      if (s.clientWidth !== width) bring("auto");
      width = s.clientWidth;
      ends();
    });
    sizes.observe(s);
    items().forEach((el) => sizes.observe(el));
    s.addEventListener("scroll", ends, { passive: true });
    ends();
    return () => { sizes.disconnect(); s.removeEventListener("scroll", ends); };
  }, [at, place, bring, fit, options.length]);

  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || kind === "toggle") return;
    const links = kind === "links";
    const all = items();
    const list = all.filter((el) => !el.disabled && el.getAttribute("aria-disabled") !== "true");
    const now = list.indexOf(document.activeElement);
    if (now < 0 || (links && !/Left|Right/.test(e.key))) return;
    let next = null;
    const row = tiles && /Up|Down/.test(e.key) ? list.filter((el) => el.offsetTop === list[0].offsetTop).length : 1;
    if (STEP[e.key]) next = (now + row * STEP[e.key] + list.length) % list.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = list.length - 1;
    if (next === null) return;
    e.preventDefault();
    list[next].focus({ preventScroll: !links });
    if (!links) onChange(options[all.indexOf(list[next])].key);
  };

  const more = (way) => strip.current.scrollBy({ left: way * strip.current.clientWidth * 0.7, behavior: still() ? "auto" : "smooth" });
  const Box = kind === "links" ? "nav" : "div";

  return (
    <Box
      ref={box}
      role={role.box}
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`rail ${className}`}
      data-counted={counted || undefined}
      data-marks={withMarks || undefined}
      data-few={options.length < 5 || undefined}
      data-small={small || tight || undefined}
      data-tight={tight || undefined}
      data-upright={upright || undefined}
      data-bare={bare || undefined}
      data-tiles={tiles || undefined}
      data-grid={cell ? "" : undefined}
      data-whole={(at >= 0 && options[at].whole) || undefined}
      style={{ "--n": options.length, "--cell": cell && `${cell}px`, "--pad": options.length > 10 ? "12px" : "14px", "--pitch": most <= 8 ? "8px" : most <= 12 ? "7px" : "6px" }}
    >
      <span aria-hidden className="rail-glass">
        <i data-follow />
        <span className="slab-rim"><i data-follow /><b data-against /></span>
      </span>
      <div ref={strip} className={cell ? "rail-grid" : "rail-strip"}>
        <span aria-hidden className="rail-lenses">
          <span className="rail-hover"><Capsule /></span>
          <span className="rail-marker"><Capsule /></span>
        </span>
        {options.map((o, i) => {
          const chosen = i === at;
          const empty = o.count === 0;
          const gone = kind === "links" && empty;
          return (
            <Button
              key={o.key}
              variant="subtle"
              role={role.option}
              {...{ [role.state]: kind === "links" ? (chosen ? "true" : undefined) : chosen }}
              aria-label={spoken(o, unit)}
              aria-controls={kind === "tabs" ? panelId : undefined}
              tabIndex={kind === "links" || kind === "toggle" ? undefined : i === Math.max(0, at) ? 0 : -1}
              title={o.title}
              href={kind === "links" ? o.href : undefined}
              disabled={gone || o.disabled}
              onClick={onChange ? () => onChange(o.key) : undefined}
              data-chosen={chosen || undefined}
              data-empty={empty || undefined}
              data-wide={o.wide || undefined}
              className="rail-option"
              style={{ "--hue": o.hue || "var(--accent)" }}
            >
              {tiles && <span aria-hidden className="rail-icon">{o.icon}</span>}
              <span className="rail-line">
                <span>{o.label}</span>
                {o.count != null && !bare && <CountRoll value={o.count} digits={(o.total ?? o.count).toLocaleString("en-US").length} className="rail-count" />}
              </span>
              {withMarks && <Marks option={o} parts={parts} most={most} />}
            </Button>
          );
        })}
      </div>
      {!cell && !upright && [-1, 1].map((way) => (
        <Button key={way} variant="subtle" tabIndex={-1} aria-hidden className="rail-more" data-way={way < 0 ? "left" : "right"} onClick={() => more(way)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={way < 0 ? "m14 6-6 6 6 6" : "m10 6 6 6-6 6"} /></svg>
        </Button>
      ))}
    </Box>
  );
}

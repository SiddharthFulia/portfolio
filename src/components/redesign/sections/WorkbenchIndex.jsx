// "Everything on this site": every tool by its own name, set large, on the same
// shelves as the Workbench menu (data/workbench.js).
//
// • sticky category rail with live counts + filter input. A press shows that
//   category from its start, the rail stays put; /?cat=ai#workbench names it
// • point at a name and the others step back, while a card with that page's own
//   picture (and its clip) follows the cursor
// • on phones there is nothing to point with, so each name brings its picture
// • the big serif tally animates when you filter
//
// <WorkbenchIndex />
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { countOf } from "../../../data/collections";
import { CATEGORIES, search, toolRoutes } from "../../../data/routes";
import { DRAWERS, SHELVES, hueFor } from "../../../data/workbench";
import { Crop, Stage } from "../nav/workbench/pictures";
import Reveal from "../motion/Reveal";
import CategoryRail from "../ui/CategoryRail";
import KindRail, { useListUnderRow } from "../ui/KindRail";
import NewTag from "../ui/NewTag";
import useMedia from "../../../hooks/useMedia";

const DRAWER_SHELF = {
  id: "drawers", label: "Whole collections", hue: "var(--accent)",
  items: DRAWERS.map((d) => ({ ...d.page, what: `${countOf(d.id)} ${d.noun}` })),
};
const ALL = [...SHELVES, DRAWER_SHELF];

function Tally({ value }) {
  const [n, setN] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const c = animate(prev.current, value, { duration: 0.6, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) });
    prev.current = value;
    return () => c.stop();
  }, [value]);
  return <span className="tabular-nums">{n}</span>;
}

// A phone has no room for the long names, and a window as low as a phone held
// sideways none for a list that stands beside the tools.
const SHORT = { ai: "AI", sim: "Science", game: "Gestures" };
const ROOMY = "(min-width: 768px) and (min-height: 600px)";

/** The tools with their filter beside them, which stays while they go by. */
function Beside({ shown, filter, children }) {
  const home = useRef(null), dock = useRef(null);
  useListUnderRow({ home, dock, shown });
  return (
    <div ref={home} className="grid min-h-[calc(100vh-7rem)] grid-cols-[210px_minmax(0,1fr)] items-start gap-10 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-14">
      <aside ref={dock} className="sticky top-28 min-w-0">{filter}</aside>
      {children}
    </div>
  );
}

const CARD = { w: 368, h: 292 };

function Peek({ item, x, y }) {
  const visible = !!item;
  const reduce = useReducedMotion();
  // The card keeps the last page while it fades out.
  const last = useRef(item);
  if (item) last.current = item;
  const shown = last.current;
  const sx = useSpring(x, { stiffness: 180, damping: 22, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 180, damping: 22, mass: 0.5 });
  const rotate = useTransform([x, sx], ([a, b]) => Math.max(-6, Math.min(6, (a - b) * 0.08)));
  // Open where the name is, instead of flying in from the last place (or the corner).
  useLayoutEffect(() => {
    if (visible) { sx.jump(x.get()); sy.jump(y.get()); }
  }, [visible, sx, sy, x, y]);
  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
      style={{ x: reduce ? x : sx, y: reduce ? y : sy, rotate: reduce ? 0 : rotate, width: CARD.w, height: CARD.h, "--h": shown ? hueFor(shown) : undefined }}
      animate={{ opacity: visible ? 1 : 0, scale: visible || reduce ? 1 : 0.8 }}
      transition={{ opacity: { duration: 0.18 }, scale: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }}
      className="pointer-events-none fixed left-0 top-0 z-[45] flex flex-col overflow-hidden rounded-[22px] border border-line-strong bg-surface-1 p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)]"
    >
      {shown && (
        <>
          <div className="relative flex-1"><Stage entry={shown} /></div>
          <p className="truncate px-2 pb-1 pt-2.5 text-[14px] text-ink-2">{shown.blurb}</p>
        </>
      )}
    </motion.div>
  );
}

export default function WorkbenchIndex() {
  const [params] = useSearchParams();
  const go = useNavigate();
  const wanted = params.get("cat");
  const cat = CATEGORIES.some((c) => c.id === wanted) ? wanted : "all";
  const setCat = (id) => go(id === "all" ? "/" : `/?cat=${id}#workbench`, { replace: true, preventScrollReset: true });
  const roomy = useMedia(ROOMY);
  const [q, setQ] = useState("");
  const [hovered, setHovered] = useState(null);
  const [fine, setFine] = useState(false);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  useEffect(() => setFine(window.matchMedia("(hover: hover) and (pointer: fine)").matches && window.innerWidth >= 768), []);

  const shelves = useMemo(() => {
    const own = (r) => cat === "all" || r.cat === cat;
    if (q.trim()) {
      const items = search(q, toolRoutes.filter(own));
      return items.length ? [{ id: "found", label: "Matches", hue: "var(--accent)", items }] : [];
    }
    return ALL.map((s) => ({ ...s, items: s.items.filter(own) })).filter((s) => s.items.length);
  }, [cat, q]);
  const count = shelves.reduce((n, s) => n + s.items.length, 0);

  const filter = {
    label: "Categories", unit: ["tool", "tools"], value: cat, onChange: setCat,
    options: [{ key: "all", label: "All", count: toolRoutes.length, whole: true }, ...CATEGORIES.map((c) => ({ key: c.id, label: c.label, short: SHORT[c.id], hue: c.hue, count: toolRoutes.filter((r) => r.cat === c.id).length }))],
  };
  const activeLabel = cat === "all" ? "tools, each with its own page" : `in ${CATEGORIES.find((c) => c.id === cat)?.label}`;

  // Below and beside the pointer, but never off the screen and never over the name.
  const place = (cx, top, bottom) => {
    mx.set(Math.max(12, Math.min(cx + 28, window.innerWidth - CARD.w - 24)));
    my.set(bottom + 14 + CARD.h > window.innerHeight ? top - CARD.h - 14 : bottom + 14);
  };
  const show = (r, el, cx) => {
    const b = el.getBoundingClientRect();
    place(cx ?? b.left, b.top, b.bottom);
    setHovered(r);
  };

  const field = (
    <input
      value={q}
      onChange={(e) => setQ(e.target.value)}
      placeholder="Filter tools…"
      aria-label="Filter tools"
      className="mb-3.5 w-full rounded-2xl border border-line bg-surface-1 px-4 py-3 text-[16px] outline-none transition-colors placeholder:text-ink-3 focus:border-line-strong"
    />
  );
  // Nothing is hidden behind a hover or a "show more".
  const tools = (
    <div className="group/idx border-t border-line" onPointerLeave={() => setHovered(null)}>
      {shelves.map((s) => (
        <section key={s.id} aria-label={s.label} style={{ "--h": s.hue }} className="grid gap-x-8 border-b border-line py-5 lg:grid-cols-[124px_minmax(0,1fr)] lg:py-6">
          <p className="flex items-center gap-2 pb-2 text-[14px] text-ink-2 lg:h-[34px] lg:pb-0">
            <span aria-hidden className="h-[7px] w-[7px] shrink-0 rounded-full bg-[var(--h)]" />{s.label}
          </p>
          <ul className="grid gap-x-9 gap-y-1 sm:flex sm:flex-wrap sm:gap-y-4">
            {s.items.map((r) => (
              <li key={r.path}>
                <Link
                  to={r.path}
                  onPointerEnter={fine ? (e) => show(r, e.currentTarget, e.clientX) : undefined}
                  onPointerMove={fine ? (e) => show(r, e.currentTarget, e.clientX) : undefined}
                  onFocus={fine ? (e) => { if (e.currentTarget.matches(":focus-visible")) show(r, e.currentTarget); } : undefined}
                  onBlur={fine ? () => setHovered(null) : undefined}
                  className="group/row flex min-h-[60px] items-center gap-4 rounded-xl sm:min-h-0"
                >
                  <Crop entry={r} className="h-[52px] w-[83px] shrink-0 rounded-[10px] border border-line-strong sm:hidden" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-[21px] font-extrabold leading-tight tracking-[-0.035em] transition-opacity duration-300 sm:text-[clamp(25px,2.7vw,36px)] sm:leading-[1.05] [@media(hover:hover)]:group-hover/idx:opacity-40 group-hover/row:!opacity-100 group-focus-visible/row:!opacity-100">
                      <span className="bg-[linear-gradient(var(--h),var(--h))] bg-[length:0%_3px] bg-[0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-500 ease-out-expo group-hover/row:bg-[length:100%_3px] group-focus-visible/row:bg-[length:100%_3px]">{r.title}</span>
                      <NewTag of={r} />
                    </span>
                    <span className="mt-0.5 block text-[14px] text-ink-2">{r.what}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!shelves.length && <p className="py-16 text-center text-ink-2">Nothing matches that. Try “video” or “chess”.</p>}
    </div>
  );

  return (
    <section id="workbench" className="mx-auto max-w-container scroll-mt-28 px-6 py-28 [@media(max-height:480px)]:scroll-mt-0 [@media(max-height:480px)]:pt-20">
      <Reveal className="mb-14 grid items-end gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <h2 className="text-h1">
            Everything on <span className="serif-accent text-grad">this site</span>
          </h2>
          <p className="mt-4 max-w-[46ch] text-ink-2">Every tool, game and experiment by name, free and without an account. The Workbench button at the top opens the same shelves from any page.</p>
        </div>
        <div className="md:text-right">
          <span className="text-grad block font-serif text-[clamp(90px,12vw,180px)] italic leading-[0.8]"><Tally value={count} /></span>
          <span className="text-[14px] text-ink-3">{activeLabel}</span>
        </div>
      </Reveal>

      {roomy ? (
        <Beside shown={cat} filter={<>
          {field}
          <CategoryRail upright marks={false} {...filter} />
          <p className="mt-4 pl-1 text-[13px] text-ink-3">Tip: ⌘K jumps straight to any page.</p>
        </>}>{tools}</Beside>
      ) : (
        <div>
          {field}
          <KindRail kind="filter" {...filter} panelId="workbench-list" />
          <div id="workbench-list" className="kind-panel">{tools}</div>
        </div>
      )}

      {fine && <Peek item={hovered} x={mx} y={my} />}
    </section>
  );
}

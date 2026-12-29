// "Everything on this site": every tool by its own name, set large, on the same
// shelves as the Workbench menu (data/workbench.js).
//
// • sticky category rail with live counts + filter input
// • point at a name and the others step back, while a card with that page's own
//   picture (and its clip) follows the cursor
// • on phones there is nothing to point with, so each name brings its picture
// • the big serif tally animates when you filter
//
// <WorkbenchIndex />
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { countOf } from "../../../data/collections";
import { CATEGORIES, isNew, search, toolRoutes } from "../../../data/routes";
import { DRAWERS, SHELVES, hueFor } from "../../../data/workbench";
import { Crop, Stage } from "../nav/workbench/pictures";
import Reveal from "../motion/Reveal";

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
  const [cat, setCat] = useState("all");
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

  const tabs = [{ id: "all", label: "All", hue: "var(--accent)", count: toolRoutes.length }, ...CATEGORIES.map((c) => ({ ...c, count: toolRoutes.filter((r) => r.cat === c.id).length }))];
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

  return (
    <section id="workbench" className="mx-auto max-w-container scroll-mt-28 px-6 py-28">
      <Reveal className="mb-14 grid items-end gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <h2 className="text-h1 font-extrabold">
            Everything on <span className="serif-accent text-grad">this site</span>
          </h2>
          <p className="mt-4 max-w-[46ch] text-ink-2">Every tool, engine and experiment by name. The Workbench button at the top opens the same shelves from any page.</p>
        </div>
        <div className="md:text-right">
          <span className="text-grad block font-serif text-[clamp(90px,12vw,180px)] italic leading-[0.8]"><Tally value={count} /></span>
          <span className="text-[14px] text-ink-3">{activeLabel}</span>
        </div>
      </Reveal>

      <div className="grid items-start gap-7 md:grid-cols-[210px_minmax(0,1fr)] md:gap-10 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-14">
        {/* rail */}
        <aside className="md:sticky md:top-28">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter tools…"
            aria-label="Filter tools"
            className="mb-3.5 w-full rounded-2xl border border-line bg-surface-1 px-4 py-3 text-[16px] outline-none transition-colors placeholder:text-ink-3 focus:border-line-strong"
          />
          <div role="group" aria-label="Categories" className="flex flex-wrap gap-1.5 md:grid md:gap-1">
            {tabs.map((t) => {
              const on = cat === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCat(t.id)}
                  className={`relative flex min-h-[44px] items-center justify-between gap-2.5 rounded-2xl border border-line px-4 text-left text-[16px] leading-none transition-colors md:min-h-[50px] md:border-transparent md:pl-5 ${on ? "bg-surface-1 text-ink-1" : "text-ink-2 hover:text-ink-1"}`}
                >
                  <motion.span
                    aria-hidden
                    className="absolute bottom-[13px] left-0 top-[13px] hidden w-[3px] origin-center rounded md:block"
                    style={{ background: t.hue }}
                    initial={false}
                    animate={{ scaleY: on ? 1 : 0 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <span>{t.label}</span>
                  {/* same face, size and line as the label, only quieter; right-aligned digits line up down the rail */}
                  <span className={`tabular-nums transition-colors md:min-w-[2ch] md:text-right ${on ? "text-ink-2" : "text-ink-3"}`}>{t.count}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 hidden pl-1 text-[13px] text-ink-3 md:block">Tip: ⌘K jumps straight to any page.</p>
        </aside>

        {/* the shelves: nothing is hidden behind a hover or a "show more" */}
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
                          {isNew(r) && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold tracking-normal text-accent-ink">New</span>}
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
      </div>

      {fine && <Peek item={hovered} x={mx} y={my} />}
    </section>
  );
}

// "Everything on this site" — a big typographic index of every tool.
// All rows are always visible (no inner scroll box, no carousel, no "show more").
//
// • sticky category rail with live counts + filter input
// • huge rows; hover sweeps the category colour in from the left and dims the others
// • a preview card follows the cursor (fine pointers only)
// • the big serif tally animates when you filter
//
// <WorkbenchIndex />
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, searchText, toolRoutes } from "../../../data/routes";
import Reveal from "../motion/Reveal";

const hueOf = (cat) => CATEGORIES.find((c) => c.id === cat)?.hue ?? "var(--accent)";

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

function Peek({ item, visible, x, y }) {
  const sx = useSpring(x, { stiffness: 180, damping: 22, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 180, damping: 22, mass: 0.5 });
  const rotate = useTransform([x, sx], ([a, b]) => Math.max(-8, Math.min(8, (a - b) * 0.12)));
  const hue = item ? hueOf(item.cat) : "var(--accent)";
  // Open where the row is, instead of flying in from the last place (or the corner).
  useLayoutEffect(() => {
    if (visible) { sx.jump(x.get()); sy.jump(y.get()); }
  }, [visible, sx, sy, x, y]);
  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0, scale: 0.6 }}
      style={{ x: sx, y: sy, rotate, "--h": hue }}
      animate={{ opacity: visible ? 1 : 0, scale: visible ? 1 : 0.6 }}
      transition={{ opacity: { duration: 0.25 }, scale: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
      className="pointer-events-none fixed left-0 top-0 z-[60] h-[210px] w-[320px] overflow-hidden rounded-[20px] border border-line-strong bg-surface-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]"
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(90% 90% at 100% 0%, color-mix(in srgb, ${hue} 55%, transparent), transparent 65%), radial-gradient(60% 70% at 0% 100%, color-mix(in srgb, ${hue} 25%, transparent), transparent 70%)`,
        }}
      />
      <svg viewBox="0 0 100 100" className="absolute -right-10 -top-10 h-[220px] w-[220px] opacity-50">
        <g fill="none" stroke="white" strokeOpacity=".5">
          {[14, 24, 34, 44].map((r) => <circle key={r} cx="50" cy="50" r={r} />)}
        </g>
      </svg>
      {/* swap this for a real poster image per route if you have one: item.poster */}
      <span className="absolute bottom-11 left-5 font-serif text-[84px] italic leading-none text-ink-1/90">{item?.title}</span>
      <span className="absolute inset-x-5 bottom-4 flex justify-between font-mono text-[12px] text-ink-1/75">
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />live</span>
        <span>{item ? CATEGORIES.find((c) => c.id === item.cat)?.label : ""}</span>
      </span>
    </motion.div>
  );
}

export default function WorkbenchIndex() {
  const reduce = useReducedMotion();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [hovered, setHovered] = useState(null);
  const [fine, setFine] = useState(false);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  useEffect(() => setFine(window.matchMedia("(pointer: fine)").matches && !reduce), [reduce]);

  const items = useMemo(
    () =>
      toolRoutes
        .filter((r) => cat === "all" || r.cat === cat)
        .filter((r) => !q || searchText(r).includes(q.trim().toLowerCase())),
    [cat, q]
  );

  const tabs = [{ id: "all", label: "All", hue: "var(--accent)", count: toolRoutes.length }, ...CATEGORIES.map((c) => ({ ...c, count: toolRoutes.filter((r) => r.cat === c.id).length }))];
  const activeLabel = cat === "all" ? "tools across 5 worlds" : `in ${CATEGORIES.find((c) => c.id === cat)?.label}`;

  const place = (x, y) => {
    mx.set(x + 40);
    my.set(y - 105);
  };
  const onMove = (e) => place(e.clientX, e.clientY);

  return (
    <section id="workbench" className="mx-auto max-w-container scroll-mt-28 px-6 py-28">
      <Reveal className="mb-14 grid items-end gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <h2 className="text-h1 font-extrabold">
            Everything on <span className="serif-accent text-grad">this site</span>
          </h2>
          <p className="mt-4 max-w-[46ch] text-ink-2">Every studio, engine and experiment, in one index. Hover a row to preview it, or press ⌘K from anywhere.</p>
        </div>
        <div className="md:text-right">
          <span className="text-grad block font-serif text-[clamp(90px,12vw,180px)] italic leading-[0.8]"><Tally value={items.length} /></span>
          <span className="text-[14px] text-ink-3">{activeLabel}</span>
        </div>
      </Reveal>

      <div className="grid items-start gap-7 md:grid-cols-[250px_minmax(0,1fr)] md:gap-14">
        {/* rail */}
        <aside className="md:sticky md:top-28">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter tools…"
            aria-label="Filter tools"
            className="mb-3.5 w-full rounded-2xl border border-line bg-surface-1 px-4 py-3 text-[16px] outline-none transition-colors placeholder:text-ink-3 focus:border-line-strong"
          />
          <div role="tablist" aria-label="Categories" className="flex flex-wrap gap-1.5 md:grid md:gap-1">
            {tabs.map((t) => {
              const on = cat === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setCat(t.id)}
                  className={`relative flex min-h-[44px] items-center justify-between gap-3 rounded-2xl border border-line px-4 text-left text-[16px] transition-colors md:min-h-[50px] md:border-transparent md:pl-5 ${on ? "bg-surface-1 text-ink-1" : "text-ink-2 hover:text-ink-1"}`}
                >
                  <motion.span
                    aria-hidden
                    className="absolute bottom-[13px] left-0 top-[13px] hidden w-[3px] origin-center rounded md:block"
                    style={{ background: t.hue }}
                    animate={{ scaleY: on ? 1 : 0 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <span>{t.label}</span>
                  <span className="font-mono text-[13px] text-ink-3">{String(t.count).padStart(2, "0")}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 hidden pl-1 text-[13px] text-ink-3 md:block">Tip: ⌘K jumps straight to any page.</p>
        </aside>

        {/* index — every row visible */}
        <ol className="group/idx border-t border-line" onPointerMove={fine ? onMove : undefined} onPointerLeave={() => setHovered(null)}>
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map((r, i) => {
              const hue = hueOf(r.cat);
              return (
                <motion.li
                  key={r.path}
                  layout={!reduce}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 10) * 0.035, duration: 0.6, ease: [0.16, 1, 0.3, 1] } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                >
                  <Link
                    to={r.path}
                    onPointerEnter={(e) => { onMove(e); setHovered(r); }}
                    onFocus={(e) => {
                      // Keyboard focus has no pointer: put the card at the end of the row.
                      if (!e.currentTarget.matches(":hover")) { const b = e.currentTarget.getBoundingClientRect(); place(b.right - 420, b.top + b.height / 2); }
                      setHovered(r);
                    }}
                    style={{ "--h": hue }}
                    className="group/row relative isolate grid grid-cols-[36px_minmax(0,1fr)_28px] items-center gap-x-3.5 gap-y-1 overflow-hidden border-b border-line px-1 py-5 md:grid-cols-[44px_minmax(0,1.15fr)_minmax(0,1fr)_28px] md:gap-6 md:px-2.5 md:py-6"
                  >
                    <span aria-hidden className="absolute inset-0 -z-10 origin-left scale-x-0 transition-transform duration-700 ease-out-expo group-hover/row:scale-x-100 group-focus-visible/row:scale-x-100" style={{ background: `linear-gradient(90deg, color-mix(in srgb, ${hue} 18%, transparent), transparent 85%)` }} />
                    <span className="font-mono text-[13px] text-ink-3 transition-colors group-hover/row:text-[var(--h)]">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-[clamp(26px,3.3vw,48px)] font-extrabold leading-[1.02] tracking-[-0.045em] transition-[transform,color] duration-700 ease-out-expo group-hover/idx:text-ink-1/35 group-hover/row:translate-x-4 group-hover/row:!text-[var(--h)]">
                      {r.title}
                    </span>
                    <span className="col-start-2 row-start-2 text-[15px] leading-snug text-ink-2 transition-colors group-hover/row:text-ink-1 md:col-start-auto md:row-start-auto">{r.blurb}</span>
                    <span aria-hidden className="justify-self-end text-[18px] text-ink-3 transition-[transform,color] duration-500 group-hover/row:rotate-45 group-hover/row:text-[var(--h)]">↗</span>
                  </Link>
                </motion.li>
              );
            })}
          </AnimatePresence>
          {items.length === 0 && <li className="py-16 text-center text-ink-3">Nothing matches that. Try “video” or “chess”.</li>}
        </ol>
      </div>

      {fine && <Peek item={hovered} visible={!!hovered} x={mx} y={my} />}
    </section>
  );
}

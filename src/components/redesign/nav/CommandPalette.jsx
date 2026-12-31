// ⌘K / Ctrl+K: jump to any page, tool, game, demo or topic by typing its name.
// Names, descriptions and the ranking come from src/data; the long lists (games,
// demos, topics, modules) load the first time it opens.
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CATEGORIES, ROUTES, VAULT_PAGES, mediaSlug, search } from "../../../data/routes";
import { LIGHTS_OUT, hueFor } from "../../../data/workbench";
import { canDarken, lightsOut } from "../../effects/flashlight/lights";
import MediaPoster from "../media/MediaPoster";
import Drawn from "../ui/Drawn";
import NewTag from "../ui/NewTag";

const EVT = "open-command-palette";
export const openPalette = () => window.dispatchEvent(new Event(EVT));

const PAGES = [...ROUTES, ...VAULT_PAGES];
const labelOf = (r) => r.kind ?? (r.vault ? "Vault" : CATEGORIES.find((c) => c.id === r.cat)?.label ?? "Page");

function Thumb({ r }) {
  const box = "hidden h-10 w-16 shrink-0 rounded-lg border border-line sm:block";
  if (r.card) return <img src={`/cards/${r.card}-400.webp`} alt="" loading="lazy" className={`${box} object-cover`} />;
  return <MediaPoster small slug={mediaSlug(r)} title={r.title} className={box} fallback={<span className={`${box} bg-surface-2`}><Drawn kind={r.kind} hue={r.hue ?? hueFor(r)} className="h-full" /></span>} />;
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [more, setMore] = useState([]);
  const inputRef = useRef(null);
  const activeRef = useRef(null);
  const navigate = useNavigate();
  const darkens = canDarken(useLocation());

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(EVT, onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener(EVT, onOpen); };
  }, []);

  useEffect(() => { if (open) { setQ(""); setActive(0); setTimeout(() => inputRef.current?.focus(), 10); } }, [open]);

  useEffect(() => {
    if (open) import("../../../data/collections").then((m) => m.withWords()).then(setMore, () => {});
  }, [open]);

  const results = useMemo(() => {
    const [home, ...rest] = PAGES;
    const all = darkens ? [home, LIGHTS_OUT, ...rest] : PAGES;
    return q.trim() ? search(q, [...all, ...more]).slice(0, 60) : all;
  }, [q, more, darkens]);

  // Keep the highlighted row in view while moving with the arrow keys.
  useEffect(() => { activeRef.current?.scrollIntoView({ block: "nearest" }); }, [active]);

  const go = (r) => { setOpen(false); if (r === LIGHTS_OUT) lightsOut(); else navigate(r.path); };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === "Enter" && results[active]) go(results[active]);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-start justify-center bg-bg/70 px-4 pt-[14vh] backdrop-blur-sm [@media(max-height:480px)]:pt-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search pages"
            onClick={(e) => e.stopPropagation()}
            initial={{ y: -12, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -8, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="glass-surface w-full max-w-xl overflow-hidden rounded-2xl !bg-surface-1/90"
            data-lenis-prevent
          >
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => { setQ(e.target.value); setActive(0); }}
              onKeyDown={onKeyDown}
              placeholder="Jump to… chess, video editor, tetris, NASA"
              className="w-full border-b border-line bg-transparent px-5 py-4 text-[16px] text-ink-1 !outline-none placeholder:text-ink-3"
            />
            <ul className="max-h-[50vh] overflow-y-auto p-2 [@media(max-height:480px)]:max-h-[calc(100dvh-130px)]">
              {results.length === 0 && <li className="px-4 py-8 text-center text-ink-3">Nothing matches “{q}”.</li>}
              {results.map((r, i) => (
                <li key={`${r.path}-${r.title}`} ref={i === active ? activeRef : null}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(r)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${i === active ? "bg-ink-1/[0.06]" : ""}`}
                  >
                    <Thumb r={r} />
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.kind ? "var(--text-3)" : hueFor(r) }} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[15px] font-medium text-ink-1"><span className="min-w-0 [overflow-wrap:anywhere]">{r.title}</span><NewTag of={r} /></span>
                      <span className="line-clamp-2 text-[13px] text-ink-3">{r.blurb}</span>
                    </span>
                    <span className="hidden shrink-0 text-[13px] text-ink-3 sm:block">{labelOf(r)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-4 border-t border-line px-5 py-2.5 font-mono text-[11px] text-ink-3">
              <span>↑↓ move</span><span>↵ open</span><span>esc close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

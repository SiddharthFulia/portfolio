// ⌘K / Ctrl+K command palette over every route — the clean answer to having
// 25+ pages. No dependency needed (cmdk works too if you prefer).
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ROUTES, CATEGORIES } from "../../../data/routes";
import MediaPoster from "../media/MediaPoster";

const EVT = "open-command-palette";
export const openPalette = () => window.dispatchEvent(new Event(EVT));

// Route path → media manifest slug ("/" → "home", "/ai-video?tab=cinema" → "ai-video-cinema")
const slugFor = (path) => {
  if (path === "/") return "home";
  return path
    .replace(/^\//, "")
    .replace(/[?&][^=&?]+=/g, "-") // drop query-param names: "?tab=cinema" → "-cinema"
    .replace(/[?=&/]+/g, "-");
};

const score = (q, r) => {
  const hay = `${r.title} ${r.blurb} ${r.path}`.toLowerCase();
  if (!q) return 1;
  if (r.title.toLowerCase().startsWith(q)) return 3;
  if (hay.includes(q)) return 2;
  // loose subsequence match: "aiv" -> "AI Video"
  let i = 0;
  for (const ch of hay) if (ch === q[i]) i++;
  return i === q.length ? 1 : 0;
};

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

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

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    return ROUTES.map((r) => ({ r, s: score(query, r) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.r);
  }, [q]);

  const go = (r) => { setOpen(false); navigate(r.path); };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === "Enter" && results[active]) go(results[active]);
  };

  const hue = (r) => CATEGORIES.find((c) => c.id === r.cat)?.hue ?? "var(--text-3)";

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-start justify-center bg-bg/70 px-4 pt-[14vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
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
              placeholder="Jump to… chess, video, NASA, QR"
              className="w-full border-b border-line bg-transparent px-5 py-4 text-[16px] text-ink-1 outline-none placeholder:text-ink-3"
            />
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {results.length === 0 && <li className="px-4 py-8 text-center text-ink-3">Nothing matches “{q}”.</li>}
              {results.map((r, i) => (
                <li key={r.path}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(r)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${i === active ? "bg-ink-1/[0.06]" : ""}`}
                  >
                    <MediaPoster
                      slug={slugFor(r.path)}
                      title={r.title}
                      className="hidden h-10 w-16 shrink-0 rounded-lg border border-line sm:block"
                    />
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: hue(r) }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium text-ink-1">{r.title}</span>
                      <span className="block truncate text-[13px] text-ink-3">{r.blurb}</span>
                    </span>
                    <span className="hidden font-mono text-[12px] text-ink-3 sm:block">{r.path}</span>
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

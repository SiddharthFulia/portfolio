// What the wide panel and the phone sheet have in common: the search, the open
// drawer, stepping back with Escape, and walking between tools with the arrows.
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { COLLECTION_ITEMS, withWords } from "../../../../data/collections";
import { ROUTES, VAULT_PAGES, search } from "../../../../data/routes";
import { DRAWERS, LIGHTS_OUT } from "../../../../data/workbench";
import { canDarken, lightsOut } from "../../../effects/flashlight/lights";

const MOST = 40;

export function useBench({ onClose, field }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [pulled, setPulled] = useState(null);
  const darkens = canDarken(useLocation());
  const [whole, setWhole] = useState(false);
  useEffect(() => { withWords().then(() => setWhole(true), () => {}); }, []);
  // `whole`: the words of the tools and the problems have arrived in COLLECTION_ITEMS, so the same question can find more
  const everything = useMemo(() => [...ROUTES, ...VAULT_PAGES, ...COLLECTION_ITEMS, ...(darkens ? [LIGHTS_OUT] : [])], [darkens, whole]); // eslint-disable-line react-hooks/exhaustive-deps
  const results = useMemo(() => (query.trim() ? search(query, everything).slice(0, MOST) : null), [query, everything]);

  const open = (entry) => { onClose(); if (entry === LIGHTS_OUT) lightsOut(); else navigate(entry.path); };
  const back = () => { setQuery(""); setPulled(null); };
  const type = (text) => { setQuery(text); setPulled(null); };
  const pull = (id) => { setQuery(""); setPulled((now) => (now === id ? null : id)); };

  // Escape first steps back out of a drawer or a search; with neither open it
  // reaches the header, which closes the menu. On window: ahead of the header.
  const inside = !!(query || pulled);
  useEffect(() => {
    if (!inside) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setQuery("");
      setPulled(null);
      field.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [inside, field]);

  return { query, type, results, pulled: DRAWERS.find((d) => d.id === pulled) ?? null, pull, back, open };
}

const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const between = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** onKeyDown for the panel: an arrow moves to the nearest thing on that side. */
export function walk(e, field) {
  const step = STEP[e.key];
  if (!step || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const typing = e.target === field.current;
  if (typing && e.key !== "ArrowDown") return;
  const here = e.target.getBoundingClientRect();
  const from = [here.left + (typing ? 24 : here.width / 2), here.top + here.height / 2];
  let best = null;
  let least = Infinity;
  for (const el of e.currentTarget.querySelectorAll("[data-wb-item]")) {
    if (el === e.target || el.closest("[inert]") || !el.getClientRects().length) continue;
    const r = el.getBoundingClientRect();
    // Along the arrow: middle to middle. Across it: how far it is out of line.
    const d = [step[0] ? r.left + r.width / 2 - from[0] : between(from[0], r.left, r.right) - from[0],
      step[1] ? r.top + r.height / 2 - from[1] : between(from[1], r.top, r.bottom) - from[1]];
    const ahead = d[0] * step[0] + d[1] * step[1];
    if (ahead < 6) continue;
    const cost = ahead + 2.5 * Math.abs(d[0] * step[1]) + 6 * Math.abs(d[1] * step[0]);
    if (cost < least) { least = cost; best = el; }
  }
  if (!best) return;
  e.preventDefault();
  best.focus({ preventScroll: true });
  best.scrollIntoView({ block: "nearest" });
}

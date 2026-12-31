// The row of kinds above a long list. A press shows that kind and nothing else,
// and the row stays exactly where it is on the screen. Further down it stands
// under the header; a kind chosen there begins right below it.
//
//   <KindRail label="Kinds of games" unit={["game", "games"]} panelId="games"
//     options={[{ key: "all", label: "All", count: 55, whole: true }, …]}      short: the name on a phone
//     value={kind} onChange={setKind}
//     shown={shown} />        what the list holds, if that comes a moment after the choice
//   <div id="games" role="tabpanel" className="kind-panel">…</div>      kind-page.css
//   fly                     on a page that can take off (/projects): a part of the runway
//
// Both stand in the same parent: the row sticks inside that. All kinds are in
// sight at once, in as many lines as they need. On a phone the names stand alone
// if the numbers would cost a line. useKind.js keeps the choice in the address.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import useMedia from "../../../hooks/useMedia";
import { useLenis } from "../motion/SmoothScroll";
import CategoryRail from "./CategoryRail";
import { jumpTo, stuckAt, underHeader } from "./underHeader";
import "./kind-page.css";

/** Puts the page where `home`, the place the sticky row comes from, meets the row. */
export function useListUnderRow({ home, dock, shown }) {
  const lenis = useLenis();
  const was = useRef(shown);
  useLayoutEffect(() => {
    if (was.current === shown) return;
    was.current = shown;
    if (getComputedStyle(dock.current).position !== "sticky") return; // in the air, see fly
    const over = home.current.getBoundingClientRect().top - stuckAt(dock.current);
    if (over < -0.5) jumpTo(Math.ceil(window.scrollY + over), lenis);
  }, [shown, home, dock, lenis]);
}

export default function KindRail({ value, shown = value, options, panelId, cell = 60, fly = false, className = "", ...rail }) {
  const home = useRef(null);
  const dock = useRef(null);
  const phone = useMedia("(max-width: 639px), (max-height: 480px)");

  const names = useMemo(() => (phone ? options.map((o) => (o.short ? { ...o, label: o.short, name: o.label } : o)) : options), [phone, options]);

  useEffect(() => {
    const el = dock.current;
    // It may still be asked once when the page has been left.
    return underHeader(el, () => home.current && el.toggleAttribute("data-stuck", home.current.getBoundingClientRect().top < el.getBoundingClientRect().top - 0.5));
  }, []);
  useListUnderRow({ home, dock, shown });

  // --row, on the parent: how tall it is, for .kind-panel
  useLayoutEffect(() => {
    const el = dock.current;
    const note = () => el.parentElement.style.setProperty("--row", `${el.offsetHeight}px`);
    note();
    const sizes = new ResizeObserver(note);
    sizes.observe(el);
    return () => sizes.disconnect();
  }, []);

  return (
    <>
      <div ref={home} aria-hidden className={className} />
      <div ref={dock} className="rail-dock" data-below-nav="" data-fly={fly ? "sign" : undefined}>
        <CategoryRail kind="tabs" {...rail} panelId={panelId} value={value} options={names} cell={cell} bare={phone} />
      </div>
    </>
  );
}

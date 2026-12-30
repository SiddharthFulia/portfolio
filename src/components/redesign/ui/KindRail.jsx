// The row of kinds above a long list. A press shows that kind and nothing else,
// and the row stays exactly where it is on the screen. Further down it stands
// under the header; a kind chosen there begins right below it.
//
//   <KindRail label="Kinds of games" unit={["game", "games"]} panelId="games"
//     options={[{ key: "all", label: "All", count: 55, whole: true }, …]}
//     value={kind} onChange={setKind}
//     shown={shown} />        what the list holds, if that comes a moment after the choice
//   <div id="games" role="tabpanel" className="kind-panel">…</div>
//
// Both stand in the same parent: the row sticks inside that. All kinds are in
// sight at once, in as many lines as they need. On a phone the names stand alone
// if the numbers would cost a line. useKind.js keeps the choice in the address.
import { useEffect, useLayoutEffect, useRef } from "react";
import useMedia from "../../../hooks/useMedia";
import { useLenis } from "../motion/SmoothScroll";
import CategoryRail from "./CategoryRail";
import { jumpTo, underHeader } from "./underHeader";

/** Puts the page where `home`, the place the sticky row comes from, meets the row. */
export function useListUnderRow({ home, dock, shown }) {
  const lenis = useLenis();
  const was = useRef(shown);
  useLayoutEffect(() => {
    if (was.current === shown) return;
    was.current = shown;
    const over = home.current.getBoundingClientRect().top - dock.current.getBoundingClientRect().top;
    if (over < -0.5) jumpTo(Math.ceil(window.scrollY + over), lenis);
  }, [shown, home, dock, lenis]);
}

export default function KindRail({ value, shown = value, options, panelId, cell = 64, className = "", ...rail }) {
  const home = useRef(null);
  const dock = useRef(null);
  const phone = useMedia("(max-width: 639px), (max-height: 480px)");

  useEffect(() => {
    const el = dock.current;
    return underHeader(el, () => el.toggleAttribute("data-stuck", home.current.getBoundingClientRect().top < el.getBoundingClientRect().top - 0.5));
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
      <div ref={dock} className="rail-dock" data-below-nav="">
        <CategoryRail kind="tabs" {...rail} panelId={panelId} value={value} options={options} cell={cell} bare={phone} />
      </div>
    </>
  );
}

// How much there is in the Workbench, shown at the button that opens it, for
// people who have never opened it. Goes right beside that button:
//
//   <Known open={moreOpen} />          the wide header: cards in the pocket behind the button
//   <Known phone open={menuOpen} />    the header of a phone: pictures pass through the menu button
//
// This is in the first download, so it only decides. What is shown is in
// Cards.jsx and comes once the page is ready and has nothing better to do.
// How often, and when it is over for good: lib/workbench.js.
import { useEffect, useRef, useState } from "react";
import { knowsWorkbench } from "../../../../lib/workbench";

export default function Known({ phone = false, open }) {
  const spot = useRef(null);
  const [cards, setCards] = useState(null); // { Cards, toggle }
  const [over, setOver] = useState(knowsWorkbench);

  useEffect(() => { if (open) setOver(true); }, [open]);

  // Opened while the cards are out: they need a moment to get back in.
  useEffect(() => {
    if (!over || !cards) return undefined;
    const t = setTimeout(() => setCards(null), 400);
    return () => clearTimeout(t);
  }, [over, cards]);

  useEffect(() => {
    if (over || navigator.connection?.saveData) return undefined;
    // Only one of the two headers is on the screen; turning a tablet changes which.
    const mine = window.matchMedia(`(${phone ? "max-width: 1023.98px" : "min-width: 1024px"})`);
    let here = true, timer = 0;
    const fetchIt = () => import("./Cards").then(({ default: Cards }) => {
      // On the way to a page without a header, React takes the element away before it runs the clean-up below.
      const header = spot.current?.parentElement;
      if (here && header && mine.matches && !knowsWorkbench()) setCards({ Cards, toggle: header.querySelector("[aria-expanded]") });
    }, () => {});
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(fetchIt, { timeout: 4000 }) : fetchIt());
    const start = () => { clearTimeout(timer); if (mine.matches) timer = setTimeout(idle, 1200); else setCards(null); };
    if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });
    mine.addEventListener("change", start);
    return () => { here = false; clearTimeout(timer); window.removeEventListener("load", start); mine.removeEventListener("change", start); };
  }, [over, phone]);

  return <span ref={spot} className="contents">{cards && <cards.Cards phone={phone} toggle={cards.toggle} over={over} />}</span>;
}

// The way in that comes along: a small piece of glass at the lower edge of
// /tools, there while no other way in is on the screen. On the way down it is
// only its mark; it opens on the way up and when the page rests.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "../../components/ui";
import { warm } from "./loadForm";
import { Blank } from "./parts";
import "./pill.css";

const AWAY = "sid-wish-away";
const REST = 750; // ms without scrolling
const FROM = 400; // px, as in BackToTop.jsx: the two stand side by side on a phone
const isAway = () => { try { return !!sessionStorage.getItem(AWAY); } catch { return false; } };

/** `open`: the window is open. `list`: which list is on the page, so that the other ways in are looked up again. */
export default function WishPill({ open, list, onAsk }) {
  const [away, setAway] = useState(isAway);
  const [clear, setClear] = useState(false); // no other way in and no footer in sight
  const [far, setFar] = useState(false);
  const [small, setSmall] = useState(true);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (away) return undefined;
    const seen = new Set();
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target);
      setClear(!seen.size);
    }, { rootMargin: "-72px 0px 0px" }); // what is under the header is out of sight
    document.querySelectorAll("[data-wish-way], body footer").forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [away, list]);

  useEffect(() => {
    if (away) return undefined;
    let last = window.scrollY, rest = 0;
    const onScroll = () => {
      const y = window.scrollY;
      clearTimeout(rest);
      rest = setTimeout(setSmall, REST, false);
      if (Math.abs(y - last) < 6) return;
      setSmall(y > last);
      setFar(y > FROM);
      last = y;
    };
    // The keyboard of a phone leaves little of the screen.
    const onFocus = (e) => setTyping(e.type === "focusin" && e.target.matches("input, textarea") && window.matchMedia("(max-width: 699px), (pointer: coarse)").matches);
    setFar(last > FROM);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onFocus);
    return () => { clearTimeout(rest); window.removeEventListener("scroll", onScroll); document.removeEventListener("focusin", onFocus); document.removeEventListener("focusout", onFocus); };
  }, [away]);

  const putAway = () => {
    setAway(true);
    try { sessionStorage.setItem(AWAY, "1"); } catch { /* then only until the page is left */ }
  };
  return createPortal(
    <div className="wp" data-on={(!away && clear && far && !open && !typing) || undefined} data-small={small || undefined}>
      <span aria-hidden className="wp-part" data-end="left"><i><b className="slab-rim" /></i></span>
      <span aria-hidden className="wp-part" data-end="right"><i><b className="slab-rim" /></i></span>
      <Button variant="bare" className="wp-ask wi-mark" onClick={() => onAsk()} {...warm}><Blank /><span>Missing a tool?</span></Button>
      <Button variant="bare" className="wp-away" aria-label="Put this button away" onClick={putAway}><X size={16} aria-hidden /></Button>
    </div>, document.body);
}

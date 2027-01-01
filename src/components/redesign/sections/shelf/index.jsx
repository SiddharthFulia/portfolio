// The end of a page for somebody who has never had the Workbench open: the page
// they are on as one of everything there is. Its room is there from the start,
// what stands in it (Shelf.jsx) is fetched when it is a screen away. `data-stay`: after
// Back or a reload down here it is held in place, while the page above still grows.
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import "./room.css";

// Could it not be fetched, the page must not keep an empty room: it says so, and MegaFooter ends the page as usual.
function Missing({ onMissing }) { useEffect(onMissing, [onMissing]); return null; }
const Shelf = lazy(() => import("./Shelf").catch(() => ({ default: Missing })));

export default function OneOfAll({ pathname, search, onMissing }) {
  const room = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    // On a slow device "not yet" and "now" come in one bundle, and nothing after them.
    const io = new IntersectionObserver((news) => { if (news.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "100% 0px" });
    io.observe(room.current);
    return () => io.disconnect();
  }, []);
  return <div ref={room} data-stay="one-of-all" className="one-room mx-auto max-w-container px-6">{near && <Suspense fallback={null}><Shelf pathname={pathname} search={search} onMissing={onMissing} /></Suspense>}</div>;
}

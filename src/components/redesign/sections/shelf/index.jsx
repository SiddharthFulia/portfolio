// The end of a page for somebody who has never had the Workbench open: the page
// they are on as one of everything there is. Its room is there from the start,
// what stands in it (Shelf.jsx) is fetched when it is a screen away.
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import "./room.css";

const Shelf = lazy(() => import("./Shelf").catch(() => ({ default: () => null })));

export default function OneOfAll({ pathname, search }) {
  const room = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "100% 0px" });
    io.observe(room.current);
    return () => io.disconnect();
  }, []);
  return <div ref={room} className="one-room mx-auto max-w-container px-6">{near && <Suspense fallback={null}><Shelf pathname={pathname} search={search} /></Suspense>}</div>;
}

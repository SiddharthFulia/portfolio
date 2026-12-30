// The end of /tools: ask for a tool that is missing. The form with its drawing
// is loaded when it comes near the screen; its room is kept free from the start.
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Cup, KOFI_URL } from "../../components/Kofi";
import SplitHeading from "../../components/redesign/motion/SplitHeading";
import { still } from "../../components/redesign/motion";
import { Bone } from "../../components/ui";

const WishForm = lazy(() => import("./WishForm"));
const Waiting = () => <Bone className="h-[var(--room)] w-full !rounded-[28px]" />;

/** `call` counts how often the search sent somebody here with their words. */
export default function Wish({ call }) {
  const section = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near) return undefined;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "700px 0px" });
    watch.observe(section.current);
    return () => watch.disconnect();
  }, [near]);
  useEffect(() => {
    if (!call) return;
    setNear(true);
    section.current.scrollIntoView({ behavior: still() ? "auto" : "smooth" });
  }, [call]);
  return (
    <section id="wish" ref={section} className="tl-wish" aria-labelledby="wish-title">
      <div id="wish-title"><SplitHeading as="h2" className="text-h2" text="Missing a *tool?*" /></div>
      <p className="mt-3 max-w-[46ch] text-pretty text-body text-ink-2">Tell me what it should do. It comes straight to my inbox.</p>
      <div className="tl-wish-room">{near ? <Suspense fallback={<Waiting />}><WishForm call={call} /></Suspense> : <Waiting />}</div>
      <p className="tl-coffee"><Cup /><span>Everything here is free. If it saved you some time, you can <a href={KOFI_URL} target="_blank" rel="noreferrer">buy me a coffee</a>.</span></p>
    </section>
  );
}

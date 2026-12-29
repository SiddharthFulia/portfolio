// Scroll entrance for one block.
//
// <Reveal>…</Reveal>                     comes up when it is reached
// <Reveal delay={0.1} y={40}>…</Reveal>
// <RevealGroup stagger={0.06}> <Reveal.Item>…</Reveal.Item> … </RevealGroup>
//
// Wrap each CARD in its own <Reveal>, never one wrapper around a tall grid.
// A list that changes (filters, search, paging) belongs in <Arrive> instead.
//
// Nothing is hidden while it waits (see play.js): on screen at the start it
// rises into place; further down it comes up from under the edge as it is
// reached, and a picture inside settles into its frame a little slower than
// the card around it. Under 600 ms, delay included.
import { createContext, createElement, useContext, useLayoutEffect, useRef } from "react";
import { onScreen, play } from "./play";

const MAX_DELAY = 180;

export function rise(el, { now, delay = 0, y = 24 }) {
  play(
    el,
    now
      ? [{ opacity: 0, translate: `0 ${y * 0.75}px` }, { opacity: 1, translate: "0 0" }]
      : [{ translate: `0 ${y * 1.8}px` }, { translate: "0 0" }],
    { duration: now ? 400 : 420, delay }
  );
  const pic = el.querySelector("img, video");
  if (pic && pic.offsetHeight > 80) play(pic, [{ scale: 1.14 }, { scale: 1 }], { duration: 600, delay, id: "settle" });
}

export default function Reveal({ children, delay = 0, y = 24, className = "", as = "div" }) {
  const ref = useRef(null);
  useLayoutEffect(
    () => onScreen(ref.current, (n, now) => rise(ref.current, { now, y, delay: Math.min(MAX_DELAY, delay * 1000 + (now ? 0 : n * 30)) })),
    // once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  return createElement(as, { ref, className }, children);
}

const Group = createContext(null);

export function RevealGroup({ children, stagger = 0.07, className = "" }) {
  const count = useRef(0);
  count.current = 0;
  return (
    <Group.Provider value={{ stagger, count }}>
      <div className={className}>{children}</div>
    </Group.Provider>
  );
}

function Item({ children, className = "" }) {
  const group = useContext(Group);
  const ref = useRef(null);
  useLayoutEffect(() => {
    const i = group ? group.count.current++ : 0;
    const step = (group?.stagger ?? 0.07) * 1000;
    return onScreen(ref.current, (n, now) => rise(ref.current, { now, delay: Math.min(MAX_DELAY, (now ? i : n) * step) }));
    // once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}
Reveal.Item = Item;

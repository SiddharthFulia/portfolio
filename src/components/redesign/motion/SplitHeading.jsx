// Masked word-by-word headline reveal — the signature "premium site" move.
//
// <SplitHeading className="text-display font-extrabold">
//   Siddharth Fulia
// </SplitHeading>
//
// Words wrapped in *asterisks* render in the italic serif accent — the
// span may cover several words: "*cinematic, hand-built*" accents both.
// <SplitHeading text="I build *cinematic* AI systems" />
//
// The words stand still unless their entrance runs (see play.js), so a heading
// is never missing. All words are up within 600 ms, however long the line.
import { useLayoutEffect, useRef } from "react";
import { onScreen, play } from "./play";

// "a *b c* d" → [{word:"a",accent:false},{word:"b",accent:true},…]
function tokenize(source) {
  return source.split("*").flatMap((segment, i) =>
    segment
      .split(" ")
      .filter(Boolean)
      .map((word) => ({ word, accent: i % 2 === 1 }))
  );
}

// animateOnMount is what happens to every heading on screen; the prop stays for its callers.
// eslint-disable-next-line no-unused-vars
export default function SplitHeading({ text, children, as = "h1", className = "", delay = 0, stagger = 0.06, animateOnMount = false }) {
  const ref = useRef(null);
  const source = text ?? (typeof children === "string" ? children : "");
  const words = tokenize(source);
  const Tag = as;

  useLayoutEffect(
    () =>
      onScreen(ref.current, () => {
        const parts = [...ref.current.querySelectorAll("[data-word]")];
        const step = Math.min(stagger * 1000, 170 / Math.max(1, parts.length - 1));
        parts.forEach((el, i) =>
          play(el, [{ translate: "0 110%", rotate: "4deg" }, { translate: "0 0", rotate: "0deg" }], { duration: 430, delay: Math.min(delay * 1000, 60) + i * step })
        );
      }),
    // a new title is a new entrance
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source]
  );

  return (
    <Tag className={className} aria-label={source.replaceAll("*", "")}>
      <span ref={ref} aria-hidden className="inline">
        {words.map(({ word, accent }, i) => (
          <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em]">
            <span data-word className={`inline-block ${accent ? "serif-accent text-grad pr-[0.06em]" : ""}`}>{word}</span>
            {i < words.length - 1 && "\u00a0"}
          </span>
        ))}
      </span>
    </Tag>
  );
}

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
//
// The tails of g, p and y hang out of a tight line. The mask reaches past its
// box for them, and so does each word, since a gradient only paints inside its
// own box. The negative margins keep the layout as if none of it were there.
//
// Lines are balanced, so an accent is not torn apart where the line breaks.
//
// Once they are up, the letters turn to the pointer (effects/follow-text). With
// `quiet` they don't, for a heading that belongs to another effect.
import { useLayoutEffect, useRef } from "react";
import { followText } from "../../effects/follow-text";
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

export default function SplitHeading({ text, children, as = "h1", className = "", quiet = false }) {
  const ref = useRef(null);
  const source = text ?? (typeof children === "string" ? children : "");
  const words = tokenize(source);
  const Tag = as;

  useLayoutEffect(
    () =>
      onScreen(ref.current, () => {
        const parts = [...ref.current.querySelectorAll("[data-word]")];
        const step = Math.min(60, 170 / Math.max(1, parts.length - 1));
        parts.forEach((el, i) =>
          play(el, [{ translate: "0 110%", rotate: "4deg" }, { translate: "0 0", rotate: "0deg" }], { duration: 430, delay: i * step })
        );
      }),
    // a new title is a new entrance
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source]
  );

  return (
    <Tag ref={quiet ? undefined : followText} className={`[text-wrap:balance] ${className}`} aria-label={source.replaceAll("*", "")}>
      <span ref={ref} aria-hidden className="inline">
        {words.map(({ word, accent }, i) => (
          <span key={i} className="inline-block align-bottom [clip-path:inset(-0.1em_-0.14em_-0.2em)]">
            <span data-word className={`-mb-[0.2em] inline-block pb-[0.2em] ${accent ? "serif-accent text-grad -mx-[0.14em] pl-[0.14em] pr-[0.2em]" : ""}`}>{word}</span>
            {i < words.length - 1 && "\u00a0"}
          </span>
        ))}
      </span>
    </Tag>
  );
}

// The headline of a page or section, with some words in the italic accent.
//
// <SplitHeading text="I build *cinematic* AI systems" className="text-h1" />
// <SplitHeading>Plain words as children</SplitHeading>
//
// *Asterisks* may span several words: "*cinematic, hand-built*" accents both.
//
// It stands in its place from the first paint and has no entrance of its own:
// words on their way in end up on the text and buttons below them.
//
// The tails of g, p and y hang out of a tight line, and a gradient only paints
// inside its own box, so each word reaches further down. The negative margin
// keeps the layout as if it did not.
//
// Lines are balanced, so an accent is not torn apart where the line breaks.
//
// The letters turn to the pointer (effects/follow-text). With `quiet` they
// don't, for a heading that belongs to another effect.
import { followText } from "../../effects/follow-text";

// "a *b c* d" → [{word:"a",accent:false},{word:"b",accent:true},…]
function tokenize(source) {
  return source.split("*").flatMap((segment, i) =>
    segment
      .split(" ")
      .filter(Boolean)
      .map((word) => ({ word, accent: i % 2 === 1 }))
  );
}

export default function SplitHeading({ text, children, as: Tag = "h1", className = "", quiet = false }) {
  const source = text ?? (typeof children === "string" ? children : "");
  const words = tokenize(source);

  return (
    <Tag ref={quiet ? undefined : followText} className={`[text-wrap:balance] ${className}`} aria-label={source.replaceAll("*", "")}>
      <span aria-hidden className="inline">
        {words.map(({ word, accent }, i) => (
          <span key={i} className="inline-block align-bottom">
            <span data-word className={`-mb-[0.2em] inline-block pb-[0.2em] ${accent ? "serif-accent text-grad -mx-[0.14em] pl-[0.14em] pr-[0.2em]" : ""}`}>{word}</span>
            {i < words.length - 1 && "\u00a0"}
          </span>
        ))}
      </span>
    </Tag>
  );
}

// Masked word-by-word headline reveal — the signature "premium site" move.
//
// <SplitHeading className="text-display font-extrabold">
//   Siddharth Fulia
// </SplitHeading>
//
// Words wrapped in *asterisks* render in the italic serif accent — the
// span may cover several words: "*cinematic, hand-built*" accents both.
// <SplitHeading text="I build *cinematic* AI systems" />
import { motion, useReducedMotion } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1];

// "a *b c* d" → [{word:"a",accent:false},{word:"b",accent:true},…]
function tokenize(source) {
  return source.split("*").flatMap((segment, i) =>
    segment
      .split(" ")
      .filter(Boolean)
      .map((word) => ({ word, accent: i % 2 === 1 }))
  );
}

export default function SplitHeading({ text, children, as = "h1", className = "", delay = 0, stagger = 0.06, animateOnMount = false }) {
  const reduce = useReducedMotion();
  const source = text ?? (typeof children === "string" ? children : "");
  const words = tokenize(source);
  const Tag = as;

  const trigger = animateOnMount
    ? { animate: "show" }
    : { whileInView: "show", viewport: { once: true, amount: 0.4 } };

  return (
    <Tag className={className} aria-label={source.replaceAll("*", "")}>
      <motion.span
        aria-hidden
        className="inline"
        initial={reduce ? false : "hidden"}
        {...trigger}
        variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
      >
        {words.map(({ word, accent }, i) => {
          return (
            <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em]">
              <motion.span
                className={`inline-block will-change-transform ${accent ? "serif-accent text-grad pr-[0.06em]" : ""}`}
                variants={{
                  hidden: { y: "110%", rotate: 4 },
                  show: { y: "0%", rotate: 0, transition: { duration: 1, ease: EASE } },
                }}
              >
                {word}
              </motion.span>
              {i < words.length - 1 && " "}
            </span>
          );
        })}
      </motion.span>
    </Tag>
  );
}

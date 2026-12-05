// Scroll-reveal wrapper. Replaces the current fade-ins that leave cards stuck
// at low opacity (seen on /about "Frameworks" and "Tools" cards).
//
// <Reveal>…</Reveal>                     fade + rise
// <Reveal delay={0.1} y={40}>…</Reveal>
// <RevealGroup stagger={0.06}> <Reveal.Item>…</Reveal.Item> … </RevealGroup>
//
// IMPORTANT (pass 2): wrap each CARD in its own <Reveal>, never one
// wrapper around a tall grid — a tall grid may never hit the trigger
// threshold and renders empty (the Codex/Lab bug). amount: 0 means ANY
// visible pixel triggers; elements already in view on mount animate in
// immediately.
import { motion, useReducedMotion } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1];
const VIEWPORT = { amount: 0, margin: "0px 0px -80px 0px" };

// blur defaults OFF (2026-12): animating CSS filter repaints the card
// every frame — with several cards entering at once it visibly janks
// scroll. opacity+transform composite on the GPU; pass blur explicitly
// only for a hero element that animates alone.
export default function Reveal({ children, delay = 0, y = 28, blur = false, className = "", as = "div", once = true }) {
  const reduce = useReducedMotion();
  const Tag = motion[as] ?? motion.div;
  if (reduce) return <div className={className}>{children}</div>;

  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y, ...(blur ? { filter: "blur(8px)" } : {}) }}
      whileInView={{ opacity: 1, y: 0, ...(blur ? { filter: "blur(0px)" } : {}) }}
      viewport={{ once, ...VIEWPORT }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </Tag>
  );
}

export function RevealGroup({ children, stagger = 0.07, className = "" }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, ...VIEWPORT }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger } } }}
    >
      {children}
    </motion.div>
  );
}

function Item({ children, className = "" }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 24 },
        show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}
Reveal.Item = Item;

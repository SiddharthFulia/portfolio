// Scroll-reveal wrapper. Replaces the current fade-ins that leave cards stuck
// at low opacity (seen on /about "Frameworks" and "Tools" cards).
//
// <Reveal>…</Reveal>                     fade + rise
// <Reveal delay={0.1} y={40}>…</Reveal>
// <RevealGroup stagger={0.06}> <Reveal.Item>…</Reveal.Item> … </RevealGroup>
import { motion, useReducedMotion } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1];

export default function Reveal({ children, delay = 0, y = 28, blur = true, className = "", as = "div", once = true }) {
  const reduce = useReducedMotion();
  const Tag = motion[as] ?? motion.div;
  if (reduce) return <div className={className}>{children}</div>;

  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y, filter: blur ? "blur(8px)" : "blur(0px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      // amount 0.15 + negative bottom margin = triggers reliably even for tall cards
      viewport={{ once, amount: 0.15, margin: "0px 0px -10% 0px" }}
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
      viewport={{ once: true, amount: 0.1 }}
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
        hidden: { opacity: 0, y: 24, filter: "blur(6px)" },
        show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}
Reveal.Item = Item;

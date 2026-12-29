// A line of large words that the page scroll pushes along. It stands still when
// the page does, so it never moves next to something being read.
//
// <Marquee items={["React", "Three.js", "Stockfish WASM", "RabbitMQ", "ComfyUI"]} />
// <Marquee items={logos} renderItem={(l) => <img src={l.src} alt={l.alt} className="h-6" />} />
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from "framer-motion";
import { useRef } from "react";

export default function Marquee({ items, renderItem, baseVelocity = -2, className = "", separator = "✦" }) {
  const reduce = useReducedMotion();
  const root = useRef(null);
  const { scrollYProgress } = useScroll({ target: root, offset: ["start end", "end start"] });
  const eased = useSpring(scrollYProgress, { stiffness: 90, damping: 24, restDelta: 0.0005 });
  const reach = Math.min(45, Math.abs(baseVelocity) * 26);
  const x = useTransform(eased, [0, 1], baseVelocity < 0 ? ["0%", `-${reach}%`] : [`-${reach}%`, "0%"]);

  const row = (
    <>
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-10 pr-10">
          {renderItem ? renderItem(it) : <span>{it}</span>}
          <span aria-hidden className="text-accent/70 text-[0.5em]">{separator}</span>
        </span>
      ))}
    </>
  );

  return (
    <div ref={root} className={`relative overflow-hidden whitespace-nowrap [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] ${className}`}>
      <motion.div className="flex w-max" style={reduce ? undefined : { x }}>
        <div className="flex">{row}</div>
        <div className="flex" aria-hidden>{row}</div>
      </motion.div>
    </div>
  );
}

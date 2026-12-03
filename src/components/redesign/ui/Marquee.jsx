// Infinite marquee whose speed + direction react to scroll velocity.
//
// <Marquee items={["React", "Three.js", "Stockfish WASM", "RabbitMQ", "ComfyUI"]} />
// <Marquee items={logos} renderItem={(l) => <img src={l.src} alt={l.alt} className="h-6" />} />
import { motion, useScroll, useVelocity, useSpring, useTransform, useMotionValue, useAnimationFrame, useReducedMotion } from "framer-motion";
import { useRef } from "react";

const wrap = (min, max, v) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

export default function Marquee({ items, renderItem, baseVelocity = -2, className = "", separator = "✦" }) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [0, 1000], [0, 5], { clamp: false });
  const direction = useRef(1);
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let move = direction.current * baseVelocity * (delta / 1000);
    if (factor.get() < 0) direction.current = -1;
    else if (factor.get() > 0) direction.current = 1;
    move += direction.current * move * factor.get();
    baseX.set(baseX.get() + move);
  });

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
    <div className={`relative overflow-hidden whitespace-nowrap [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] ${className}`}>
      <motion.div className="flex w-max" style={{ x }}>
        <div className="flex">{row}</div>
        <div className="flex" aria-hidden>{row}</div>
      </motion.div>
    </div>
  );
}

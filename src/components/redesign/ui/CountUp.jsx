// Number that counts up the first time it scrolls into view.
// <CountUp to={10000} suffix="+" format="compact" />  ->  10K+
import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const fmt = (n, format) => {
  if (format === "compact") return new Intl.NumberFormat("en", { notation: "compact" }).format(Math.round(n));
  return Math.round(n).toLocaleString("en-IN");
};

export default function CountUp({ to, from = 0, duration = 1.8, prefix = "", suffix = "", format, className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const [val, setVal] = useState(reduce ? to : from);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(from, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: setVal });
    return () => controls.stop();
  }, [inView, reduce, from, to, duration]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}{fmt(val, format)}{suffix}
    </span>
  );
}

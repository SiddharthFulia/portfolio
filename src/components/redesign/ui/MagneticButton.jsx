// Button that leans toward the cursor. Use for the 1–2 primary CTAs only.
//
// <MagneticButton as={Link} to="/projects">View work</MagneticButton>
// <MagneticButton variant="ghost" href="/resume.pdf">Resume</MagneticButton>
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import { useRef } from "react";

const variants = {
  primary: "bg-accent text-accent-ink hover:shadow-[0_0_40px_-6px_var(--accent)]",
  ghost: "border border-line-strong text-ink-1 hover:bg-white/5",
};

export default function MagneticButton({ as: As = "a", variant = "primary", strength = 0.35, className = "", children, ...props }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.4 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.4 });

  const onMove = (e) => {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => { x.set(0); y.set(0); };

  return (
    <motion.span ref={ref} onMouseMove={onMove} onMouseLeave={reset} style={{ x, y }} className="inline-block">
      <As
        {...props}
        className={`group relative inline-flex items-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold transition-[box-shadow,background-color] duration-300 ${variants[variant]} ${className}`}
      >
        <span className="relative overflow-hidden">
          <span className="block transition-transform duration-500 ease-out-expo group-hover:-translate-y-full">{children}</span>
          <span aria-hidden className="absolute inset-0 translate-y-full transition-transform duration-500 ease-out-expo group-hover:translate-y-0">{children}</span>
        </span>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
          <path d="M3 11L11 3M11 3H5M11 3V9" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      </As>
    </motion.span>
  );
}

// Card with a cursor-following glow on its border and surface.
// Replaces the three heavy neon-filled About/Projects/Contact cards on the home page
// and every tile in the Workbench directory.
//
// <SpotlightCard as={Link} to="/chess" hue="var(--cat-eng)">…</SpotlightCard>
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";

export default function SpotlightCard({ as: As = "div", hue = "var(--accent)", className = "", children, ...props }) {
  const mx = useMotionValue(-300);
  const my = useMotionValue(-300);
  const glow = useMotionTemplate`radial-gradient(420px circle at ${mx}px ${my}px, color-mix(in srgb, ${hue} 18%, transparent), transparent 60%)`;
  const ring = useMotionTemplate`radial-gradient(260px circle at ${mx}px ${my}px, color-mix(in srgb, ${hue} 70%, transparent), transparent 70%)`;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
  };

  return (
    <As
      {...props}
      onMouseMove={onMove}
      onMouseLeave={() => { mx.set(-300); my.set(-300); }}
      className={`group relative isolate overflow-hidden rounded-card border border-line bg-surface-1 transition-colors duration-300 hover:border-transparent ${className}`}
    >
      {/* border light */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] p-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: ring, WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude" }}
      />
      {/* surface glow */}
      <motion.span aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: glow }} />
      {children}
    </As>
  );
}

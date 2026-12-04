// GlassCard — the pass-2 house card. Drop-in replacement for SpotlightCard
// (same props: as / hue / className / children) with the full glass chrome:
//   - translucent surface + blur (via .glass-surface in tokens.css)
//   - cursor-following light + border that brightens to the card's hue
//   - one diagonal sheen sweep per hover entry (.glass-sheen)
//   - 3D tilt (max 6°, reuses useTilt) + -4px lift
// Tilt, sheen and lift are disabled on touch devices and for
// prefers-reduced-motion users; the glow never fires there either
// (no mousemove on touch).
//
// <GlassCard as={Link} to="/chess" hue="var(--cat-eng)">…</GlassCard>
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";
import { useMemo } from "react";
import { useTilt } from "../../useTilt";

const staticEnv = () => {
  try {
    return (
      window.matchMedia("(hover: none)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch {
    return false;
  }
};

export default function GlassCard({ as: As = "div", hue = "var(--accent)", className = "", children, ...props }) {
  const isStatic = useMemo(staticEnv, []);
  const tilt = useTilt(6);
  const mx = useMotionValue(-300);
  const my = useMotionValue(-300);
  const glow = useMotionTemplate`radial-gradient(420px circle at ${mx}px ${my}px, color-mix(in srgb, ${hue} 16%, transparent), transparent 60%)`;
  const ring = useMotionTemplate`radial-gradient(260px circle at ${mx}px ${my}px, color-mix(in srgb, ${hue} 70%, transparent), transparent 70%)`;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
    tilt.onMouseMove(e);
  };
  const onLeave = (e) => {
    mx.set(-300);
    my.set(-300);
    tilt.onMouseLeave();
    e.currentTarget.style.setProperty("--lift", "0px");
  };
  const onEnter = (e) => e.currentTarget.style.setProperty("--lift", "-4px");

  return (
    <As
      {...props}
      ref={tilt.ref}
      onMouseMove={isStatic ? undefined : onMove}
      onMouseEnter={isStatic ? undefined : onEnter}
      onMouseLeave={isStatic ? undefined : onLeave}
      className={`group relative isolate overflow-hidden rounded-card glass-surface transition-[border-color,box-shadow] duration-300 ${className}`}
      style={
        isStatic
          ? undefined
          : {
              transform:
                "perspective(900px) rotateX(var(--tx, 0deg)) rotateY(var(--ty, 0deg)) translateY(var(--lift, 0px))",
              transition: "transform 140ms ease-out, border-color 200ms, box-shadow 200ms",
            }
      }
    >
      {/* hue border light */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] p-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: ring, WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude" }}
      />
      {/* cursor-following surface light */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: glow }}
      />
      {/* one diagonal sheen sweep per hover entry */}
      {!isStatic && <span aria-hidden className="glass-sheen pointer-events-none absolute inset-0 -z-10 rounded-[inherit]" />}
      {children}
    </As>
  );
}

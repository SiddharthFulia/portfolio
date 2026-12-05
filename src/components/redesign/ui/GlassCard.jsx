// GlassCard — the pass-2 house card. Drop-in replacement for SpotlightCard
// (same props: as / hue / className / children) with the full glass chrome:
//   - translucent surface (.glass-card — blur folded into the fill, the
//     ambient field behind it is already gaussian-smooth so live
//     backdrop-filter was a visual no-op)
//   - cursor-following light + border that brightens to the card's hue
//   - one diagonal sheen sweep per hover entry (.glass-sheen)
//   - 3D tilt (max 6°) + -4px lift
// Pointer tracking is handled by ONE document-level listener
// (lib/cardPointer.js) that writes --mx/--my/--tx/--ty/--lift on the
// card under the pointer; the gradients below read those vars in plain
// CSS. Tilt, sheen, lift and glow are disabled on touch devices and for
// prefers-reduced-motion users.
//
// <GlassCard as={Link} to="/chess" hue="var(--cat-eng)">…</GlassCard>
import { useEffect, useMemo } from "react";
import { installCardPointer } from "../../../lib/cardPointer";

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
  useEffect(() => { if (!isStatic) installCardPointer(); }, [isStatic]);

  const interactive = isStatic ? {} : { "data-pointer-card": "", "data-tilt": "6", "data-lift": "-4px" };

  return (
    <As
      {...props}
      {...interactive}
      className={`group relative isolate overflow-hidden rounded-card glass-card transition-[border-color,box-shadow] duration-300 ${className}`}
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
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] p-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(260px circle at var(--mx, -300px) var(--my, -300px), color-mix(in srgb, ${hue} 70%, transparent), transparent 70%)`,
          WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
        }}
      />
      {/* cursor-following surface light */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(420px circle at var(--mx, -300px) var(--my, -300px), color-mix(in srgb, ${hue} 16%, transparent), transparent 60%)`,
        }}
      />
      {/* one diagonal sheen sweep per hover entry */}
      {!isStatic && <span aria-hidden className="glass-sheen pointer-events-none absolute inset-0 -z-10 rounded-[inherit]" />}
      {children}
    </As>
  );
}

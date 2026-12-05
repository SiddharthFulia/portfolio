// Card with a cursor-following glow on its border and surface.
// Replaces the three heavy neon-filled About/Projects/Contact cards on the home page
// and every tile in the Workbench directory.
// Pointer tracking comes from the shared document-level listener in
// lib/cardPointer.js (writes --mx/--my on the hovered card); the
// gradients read those vars in plain CSS — no per-card mousemove.
//
// <SpotlightCard as={Link} to="/chess" hue="var(--cat-eng)">…</SpotlightCard>
import { useEffect } from "react";
import { installCardPointer } from "../../../lib/cardPointer";

export default function SpotlightCard({ as: As = "div", hue = "var(--accent)", className = "", children, ...props }) {
  useEffect(() => { installCardPointer(); }, []);

  return (
    <As
      {...props}
      data-pointer-card=""
      className={`group relative isolate overflow-hidden rounded-card border border-line bg-surface-1 transition-colors duration-300 hover:border-transparent ${className}`}
    >
      {/* border light */}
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
      {/* surface glow */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(420px circle at var(--mx, -300px) var(--my, -300px), color-mix(in srgb, ${hue} 18%, transparent), transparent 60%)`,
        }}
      />
      {children}
    </As>
  );
}

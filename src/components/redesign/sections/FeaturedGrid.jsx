// "Things I built after hours" — the 6 flagship tools in one fully visible grid
// (3 × 2 on desktop, 2 × 3 on tablet, stacked on phones). Nothing scrolls sideways.
// Scrolling pours each card out of a narrow neck at the screen's edge and back
// into it (effects/genie); calm devices keep the plain fade-in.
//
// <FeaturedGrid items={featuredRoutes} />
import { Link } from "react-router-dom";
import { CATEGORIES } from "../../../data/routes";
import GlassCard from "../ui/GlassCard";
import Reveal from "../motion/Reveal";
import useGenie from "../../effects/genie/useGenie";

const hueOf = (cat) => CATEGORIES.find((c) => c.id === cat)?.hue ?? "var(--accent)";

export default function FeaturedGrid({ items, total }) {
  const { live, sectionRef } = useGenie();
  return (
    <section ref={sectionRef} className="relative mx-auto max-w-container px-6 pb-28">
      <Reveal className="mb-9 flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <h2 className="text-h1 font-extrabold">
            Things I built <span className="serif-accent text-grad">after hours</span>
          </h2>
        </div>
        {total && (
          <a
            href="#workbench"
            className="inline-flex min-h-[44px] items-center text-[14px] text-ink-3 transition-colors hover:text-ink-1"
          >
            See all {total} →
          </a>
        )}
      </Reveal>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((r, i) => {
          const hue = hueOf(r.cat);
          const Slot = live ? "div" : Reveal;
          const slotProps = live ? { "data-genie-slot": "", "data-hue": hue, className: "print:!opacity-100" } : { delay: (i % 3) * 0.07 };
          return (
            <Slot key={r.path} {...slotProps}>
              <GlassCard as={Link} to={r.path} hue={hue} className="flex min-h-[340px] flex-col justify-between rounded-[26px] p-7">
                <span aria-hidden className="absolute inset-0 -z-20 opacity-55 transition-opacity duration-700 group-hover:opacity-100" style={{ background: `radial-gradient(80% 60% at 85% 0%, color-mix(in srgb, ${hue} 32%, transparent), transparent 70%)` }} />
                {r.poster && <img src={r.poster} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-25 mix-blend-luminosity transition-all duration-700 group-hover:scale-105 group-hover:opacity-45 group-hover:mix-blend-normal" />}
                <span className="font-mono text-[14px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="mt-14 text-[clamp(34px,3.4vw,52px)] font-black leading-[0.95] tracking-[-0.045em] transition-transform duration-700 ease-out-expo group-hover:-translate-y-1.5">{r.title}</h3>
                  <p className="mt-3 max-w-[36ch] text-ink-2">{r.blurb}</p>
                  <span className="mt-5 inline-flex items-center gap-2 font-semibold" style={{ color: hue }}>
                    Open <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                  </span>
                </div>
              </GlassCard>
            </Slot>
          );
        })}
      </div>
    </section>
  );
}

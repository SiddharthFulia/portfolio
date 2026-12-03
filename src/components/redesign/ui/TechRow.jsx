// Tech stack strip under the hero. Every item visible, wraps onto a second
// line on narrow screens instead of scrolling or ticking past.
//
// <TechRow items={["React", "Node", ...]} />
import { RevealGroup } from "../motion/Reveal";
import Reveal from "../motion/Reveal";

export default function TechRow({ items }) {
  return (
    <div className="border-y border-line py-6">
      <RevealGroup stagger={0.03} className="mx-auto flex max-w-container flex-wrap justify-center gap-y-2.5 px-6 font-mono text-[15px] text-ink-2">
        {items.map((t, i) => (
          <Reveal.Item key={t} className="flex items-center">
            {i > 0 && <span aria-hidden className="mx-[22px] text-[9px] text-accent">✦</span>}
            {t}
          </Reveal.Item>
        ))}
      </RevealGroup>
    </div>
  );
}

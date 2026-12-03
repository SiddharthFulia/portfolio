// "Where I've shipped" for /about (and Home). Sticky title on the left, every
// role fully visible on the right along a glowing gradient line.
// Nothing overlaps or hides another card.
//
// <ExperienceTimeline items={EXPERIENCE} />
import Reveal from "../motion/Reveal";

export const EXPERIENCE = [
  {
    org: "Passionfruit", role: "Founding Engineer · Full-stack (AI/ML + data)", period: "Jul 2024 to now", hue: "var(--cat-ai)",
    points: ["100+ REST APIs behind analytics, reporting and AI insights", "GSC + GA4 pipelines across 200+ sites", "RabbitMQ + cron at 10K+ jobs a day, with retries and dead-letter queues", "40% lower API latency via indexing, pagination, caching"],
    metric: { value: "10K+", label: "jobs a day" },
  },
  {
    org: "IIT Patna", role: "ML Research Intern", period: "Dec 2023 to Aug 2024", hue: "var(--cat-sim)",
    points: ["GrabPhisher: EvolveGCN + Node2vec for Ethereum phishing", "TNG and TTNG temporal graph features", "Published at an international conference"],
    metric: { value: "92%", label: "F1-score" }, // make this match the rest of the site (one place says 96.7%)
  },
  {
    org: "DJS College", role: "B.Tech Computer Engineering", period: "Graduated 2024", hue: "var(--cat-eng)",
    points: ["CGPA 9.1", "3 research publications, incl. IEEE Xplore", "Top 3 of 30,000+ at LTTS TECHgium 2022"],
    metric: { value: "9.1", label: "CGPA" },
  },
];

export default function ExperienceTimeline({ items = EXPERIENCE, title = "Where I've", accent = "shipped", intro = "Production backends, published research, and a degree with a 9.1." }) {
  return (
    <section className="mx-auto grid max-w-container items-start gap-7 px-6 py-28 md:grid-cols-[minmax(0,.8fr)_minmax(0,2fr)] md:gap-14">
      <Reveal className="md:sticky md:top-28">
        <h2 className="text-h1 font-extrabold">
          {title} <span className="serif-accent text-grad">{accent}</span>
        </h2>
        <p className="mt-3.5 max-w-[30ch] text-ink-2">{intro}</p>
      </Reveal>

      <div className="relative grid gap-4 pl-7">
        <span aria-hidden className="absolute bottom-2.5 left-[5px] top-2.5 w-px" style={{ background: "linear-gradient(var(--accent), var(--rose), var(--cat-eng))" }} />
        {items.map((it, i) => (
          <Reveal key={it.org} delay={i * 0.08}>
            <article className="relative grid gap-8 rounded-3xl border border-line bg-surface-1 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:p-9">
              <span aria-hidden className="absolute -left-7 top-9 h-[11px] w-[11px] rounded-full border-2 bg-bg" style={{ borderColor: it.hue, boxShadow: `0 0 18px ${it.hue}` }} />
              <div>
                <p className="text-[14px] text-ink-3">{it.period}</p>
                <h3 className="mt-1.5 text-[clamp(28px,3vw,40px)] font-bold leading-[1.05] tracking-[-0.035em]">{it.org}</h3>
                <p className="mt-1" style={{ color: it.hue }}>{it.role}</p>
                <ul className="mt-4 grid gap-2 text-ink-2">
                  {it.points.map((p) => (
                    <li key={p} className="flex gap-3">
                      <span className="mt-[11px] h-[5px] w-[5px] shrink-0 rounded-full" style={{ background: it.hue }} />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col justify-end md:items-end md:text-right">
                <span className="whitespace-nowrap font-serif text-[clamp(56px,6vw,96px)] italic leading-none" style={{ color: it.hue }}>{it.metric.value}</span>
                <span className="text-[14px] text-ink-3">{it.metric.label}</span>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// "Where I've shipped" for Home. Each role is a chapter: a small window opens
// over its picture, then grows until it has wiped over the role before it.
// Phones and reduced motion get the same chapters stacked in normal flow.
// The motion lives in components/effects/clip-reveal.
//
// <ExperienceTimeline items={EXPERIENCE} />
import Reveal from "../motion/Reveal";
import ChapterTimeline from "../../effects/clip-reveal";

// `art` picks the drawing inside the chapter: "jobs" | "graph" | "field".
export const EXPERIENCE = [
  {
    org: "Passionfruit", role: "Founding Engineer · Full-stack (AI/ML + data)", period: "Jul 2024 to now", hue: "var(--cat-ai)", art: "jobs",
    points: ["100+ REST APIs behind analytics, reporting and AI insights", "GSC + GA4 pipelines across 200+ sites", "RabbitMQ + cron at 10K+ jobs a day, with retries and dead-letter queues", "40% lower API latency via indexing, pagination, caching"],
    metric: { value: "10K+", label: "jobs a day" },
  },
  {
    org: "IIT Patna", role: "ML Research Intern", period: "Dec 2023 to Aug 2024", hue: "var(--cat-sim)", art: "graph",
    points: ["GrabPhisher: EvolveGCN + Node2vec for Ethereum phishing", "TNG and TTNG temporal graph features", "Published at an international conference"],
    metric: { value: "92%", label: "F1-score" }, // make this match the rest of the site (one place says 96.7%)
  },
  {
    org: "DJS College", role: "B.Tech Computer Engineering", period: "Graduated 2024", hue: "var(--cat-eng)", art: "field",
    points: ["CGPA 9.1", "3 research publications, incl. IEEE Xplore", "Top 3 of 30,000+ at LTTS TECHgium 2022"],
    metric: { value: "9.1", label: "CGPA" },
  },
];

export default function ExperienceTimeline({ items = EXPERIENCE, title = "Where I've", accent = "shipped", intro = "Production backends, published research, and a degree with a 9.1." }) {
  const header = (
    <Reveal className="mb-5 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
      <h2 className="text-h1 font-extrabold">
        {title} <span className="serif-accent text-grad">{accent}</span>
      </h2>
      <p className="text-ink-2">{intro}</p>
    </Reveal>
  );

  return (
    <section className="mx-auto max-w-container px-6 py-24 md:py-28">
      <ChapterTimeline items={items} header={header} />
    </section>
  );
}

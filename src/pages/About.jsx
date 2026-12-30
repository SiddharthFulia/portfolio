import { ArrowUpOutlined, DatabaseFilled, OpenAIFilled } from "@ant-design/icons";
import { experiences, skills, publications, achievements, competitiveProgramming } from "../constants";
import GitHubHeatmap from "../components/GitHubHeatmap";
import TypingTerminal from "../components/TypingTerminal";
import Reveal from "../components/redesign/motion/Reveal";
import GlassCard from "../components/redesign/ui/GlassCard";
import CountUp from "../components/redesign/ui/CountUp";
import { Roll } from "../components/redesign/motion";
import { Button } from "../components/ui";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import RatingArc from "../components/redesign/sections/RatingArc";
import { PROJECT_COVERS } from "../components/redesign/covers";
import LiquidReveal, { BlueprintButton } from "../components/effects/liquid-reveal/LiquidReveal";
import HeroMark from "../components/effects/liquid-reveal/HeroMark";
import WayIn from "../components/effects/lodge/WayIn";
import { COUNTS } from "../data/counts";
import "../styles/bench.css";
import { followText } from "../components/effects/follow-text";

// Publications → theme-aware SVG cover art (PROJECT_COVERS is keyed by the
// project names in src/constants; map each paper title to its cover key).
const PUB_COVER_KEY = {
  "Quantum-Resistant Cryptography: Proprietary Algorithm Outperforming AES":
    "Quantum-Resistant Cryptography",
  "Innovative Model For Soil Testing With Intelligent Crop Recommendation System":
    "IoT Soil Testing & Crop Recommender",
  "CrickSpeakAI: Revolutionizing Cricket Analytics and Commentary": "CrickSpeakAI",
};

const EXPERTISE = [
  {
    id: 'backend',
    title: 'Backend Architecture',
    tags: ['Node.js', 'Express.js', 'REST APIs', 'RabbitMQ', 'Redis', 'PM2'],
    summary: 'Built 100+ production REST APIs powering analytics, reporting, and AI-driven insights at scale.',
    details: [
      'Designed scalable microservice architecture with Express.js handling 10K+ requests/day',
      'Engineered RabbitMQ job queues with retry logic, dead-letter exchanges, and fail-safe execution for 10K+ daily jobs',
      'Implemented Redis caching layer — reduced API latency by 40% across critical endpoints',
      'Built automated email reporting pipeline via Mailgun delivering scheduled digests to 30+ stakeholders',
      'Set up PM2 process management with zero-downtime deployments and health monitoring',
    ],
  },
  {
    id: 'frontend',
    title: 'Frontend & UI',
    tags: ['React', 'Next.js 15', 'TailwindCSS', 'Ant Design', 'MUI', 'Framer Motion', 'Three.js'],
    summary: 'Pixel-perfect responsive interfaces with 3D effects, complex data dashboards, and rich text editors.',
    details: [
      'Built production Next.js 15 app with App Router, Server Components, and ISR for a multi-tenant analytics platform',
      'Implemented complex data visualization dashboards with Chart.js and Tremor for real-time analytics',
      'Integrated TipTap rich text editor for content management with custom extensions',
      'Created interactive 3D experiences with Three.js — solar systems, particle fields, gravity simulations',
      'Designed responsive layouts with TailwindCSS + Ant Design component library across 50+ pages',
    ],
  },
  {
    id: 'ai',
    title: 'AI & ML Systems',
    tags: ['LangChain', 'OpenAI API', 'Anthropic SDK', 'Google Vertex AI', 'PyTorch', 'GNNs'],
    summary: 'From LLM-powered product features to graph neural networks for blockchain security research.',
    details: [
      'Integrated LangChain + LangGraph for AI-driven content analysis and automated insights generation',
      'Built production AI features using OpenAI API, Anthropic SDK, and Google Vertex AI',
      'Developed Graph Neural Network models (PyTorch) for blockchain phishing detection at IIT Patna — 96.7% F1',
      'Implemented quantum-resistant cryptographic protocols for post-quantum blockchain security',
      'Designed AI-powered analytics pipelines processing data from Google Search Console + GA4',
    ],
  },
  {
    id: 'database',
    title: 'Databases & Data',
    tags: ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Google BigQuery', 'Knex.js'],
    summary: 'Multi-database architecture with optimized queries, indexing strategies, and cloud data warehousing.',
    details: [
      'Designed MongoDB schemas with compound indexes, aggregation pipelines, and change streams',
      'Built PostgreSQL + Knex.js query builder layer for structured analytics data',
      'Integrated Google Cloud BigQuery for large-scale data warehousing and analytical queries',
      'Implemented Redis for session management, rate limiting, and API response caching',
      'Optimized database performance via strategic indexing, pagination, and query profiling — 40% latency reduction',
    ],
  },
  {
    id: 'devops',
    title: 'DevOps & Cloud',
    tags: ['Docker', 'Google Cloud', 'Puppeteer', 'Node-cron', 'CI/CD'],
    summary: 'Containerized deployments, automated scraping pipelines, and scheduled cloud workflows.',
    details: [
      'Containerized services with Docker for consistent dev/staging/production environments',
      'Built automated web scraping pipelines with Puppeteer for competitive intelligence data',
      'Engineered Node-cron scheduled jobs for automated report generation and data sync',
      'Set up Google Cloud infrastructure — BigQuery, Vertex AI, and Cloud Storage',
      'Implemented CI/CD pipelines with automated testing and zero-downtime deployment strategies',
    ],
  },
  {
    id: 'sysdesign',
    title: 'System Design',
    tags: ['Microservices', 'Message Queues', 'Caching', 'Rate Limiting', 'API Design'],
    summary: 'Designed distributed systems handling 10K+ daily jobs with fault tolerance and horizontal scalability.',
    details: [
      'Architected event-driven microservices with RabbitMQ message queues for async job processing',
      'Designed multi-layer caching strategy: Redis L1 cache + CDN L2 + browser cache headers',
      'Implemented rate limiting, request throttling, and circuit breaker patterns for API resilience',
      'Built automated retry mechanisms with exponential backoff and dead-letter queue handling',
      'Designed RESTful API contracts with versioning, pagination, filtering, and comprehensive error handling',
    ],
  },
];

const Heading = ({ children, className = "" }) => <h2 className={`text-h2 font-semibold ${className}`}>{children}</h2>;
const Em = ({ children }) => <span className="serif-accent text-grad">{children}</span>;
const OUT = { target: "_blank", rel: "noreferrer" };

// One system a row: what it is on the left, what was built on the right.
// Everything visible at once, nothing to unfold.
function System({ item }) {
  return (
    <article className="grid gap-x-14 gap-y-6 border-t border-line py-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
      <div>
        <h3 className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{item.title}</h3>
        <p className="mt-3 max-w-[40ch] text-body text-ink-2">{item.summary}</p>
        <p className="mt-4 max-w-[40ch] text-[15px] leading-relaxed text-ink-1">{item.tags.join(", ")}</p>
      </div>
      <ul className="grid content-start gap-x-10 gap-y-4 text-[15px] leading-relaxed text-ink-2 sm:grid-cols-2">
        {item.details.map((d) => <li key={d} className="border-l-2 border-accent/50 pl-4">{d}</li>)}
      </ul>
    </article>
  );
}

// ── Skill categorization derived from existing constants/skills ──
const skillByName = (name) => skills.find(s => s.name === name);
const LANGUAGES_NAMES   = ['JavaScript', 'TypeScript', 'Python', 'C++', 'CSS'];
const FRAMEWORKS_NAMES  = ['React.js', 'Next.js', 'Node.js', 'Express.js', 'PyTorch', 'Tailwind CSS', 'Material UI', 'LangChain'];
const TOOLS_NAMES       = ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Docker', 'Git', 'GitHub', 'RabbitMQ', 'OpenAI API'];

const SKILL_GROUPS = [
  { key: 'languages',  label: 'Languages',  items: LANGUAGES_NAMES.map(skillByName).filter(Boolean) },
  { key: 'frameworks', label: 'Frameworks', items: FRAMEWORKS_NAMES.map(skillByName).filter(Boolean) },
  { key: 'tools',      label: 'Tools',      items: TOOLS_NAMES.map(skillByName).filter(Boolean) },
];

// These two logos are plain black.
const BLACK_LOGOS = ['Express.js', 'GitHub'];
// These three come from the icon set; they have no file of their own.
const LOGO_INSTEAD = {
  'OpenAI API': <OpenAIFilled />,
  PostgreSQL: <DatabaseFilled style={{ color: '#4a8fc7' }} />,
  MySQL: <DatabaseFilled style={{ color: '#f29111' }} />,
};

function SkillRow({ group }) {
  return (
    <div className="border-t border-line py-6 first:border-t-0 first:pt-0">
      <h3 className="mb-4 text-h3 font-semibold">{group.label}</h3>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {group.items.map((s) => (
          <li key={s.name} className="group flex min-w-0 items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink-1/[0.07] transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:rotate-[-6deg] motion-reduce:transform-none">
              {LOGO_INSTEAD[s.name]
                ? <span aria-hidden className="text-[26px] leading-none">{LOGO_INSTEAD[s.name]}</span>
                : <img src={s.imageUrl} alt="" className={`h-7 w-7 object-contain ${BLACK_LOGOS.includes(s.name) ? "[[data-theme=dark]_&]:invert" : ""}`} />}
            </span>
            <span className="min-w-0 text-base font-medium leading-tight">{s.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Presentation metadata for the experience timeline (kit ExperienceTimeline
// pattern). Metrics are lifted verbatim from each role's existing bullet facts.
const EXP_META = {
  Passionfruit: { hue: 'var(--cat-ai)',  metric: { value: '10K+', label: 'jobs a day' } },
  'IIT Patna':  { hue: 'var(--cat-sim)', metric: { value: '92%',  label: 'F1-score' } },
};

const About = () => {
  return (
    <>
      <section className="bench relative min-h-screen overflow-x-clip bg-bg pb-28 text-ink-1">
        <AmbientBackdrop hues={["var(--accent)", "var(--cat-sim)", "var(--cat-eng)"]} />
        {/* The hero is one liquid surface. It opens by itself on landing, and
            again wherever the pointer goes, onto the working drawing of the
            same block. The opening is the entrance, so nothing in here fades in. */}
        <LiquidReveal className="pb-12 pt-28 sm:pt-32">
        <BlueprintButton className="absolute right-[max(1.5rem,calc(50%-576px))] top-[115px] z-20 hidden lg:block" />
        <div className="mx-auto max-w-container px-4 sm:px-6">

          {/* ── Flagship hero — recruiter dwell-time peaks here. ── */}
          <div className="lg:grid lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] lg:gap-10">
          <div className="min-w-0">
            <h1 ref={followText} className="text-h1 text-ink-1">
              Full-Stack <span className="serif-accent text-grad whitespace-nowrap">AI Engineer</span>
            </h1>

            {/* The day job comes first. */}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <p className="flex items-center gap-3 text-base font-medium">
                <span aria-hidden className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-emerald opacity-75 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent-emerald" />
                </span>
                <span>Founding engineer at Passionfruit in New York, working from Mumbai</span>
              </p>
              <BlueprintButton className="relative z-20 lg:hidden" />
            </div>

            <div className="mt-6 max-w-2xl space-y-4 text-body text-ink-2 [text-wrap:pretty]">
              <p>
                <a href="https://getpassionfruit.com" {...OUT} className="font-semibold text-accent underline-offset-4 hover:underline">Passionfruit</a>{" "}
                is an AI-agent platform that turns prompts into agents you can deploy. Two products run on it:{" "}
                <span className="font-medium text-ink-1">Getoz</span>, where teams build and publish agents in plain
                language, and <span className="font-medium text-ink-1">Tryworkflows</span>, which runs SEO agencies on
                top of them. I build the backend underneath: the APIs, the Search Console and GA4 pipelines, the
                workers and the data the agents live on.
              </p>
              <p>
                Before that I was an ML research intern at{" "}
                <a href="https://www.iitp.ac.in" {...OUT} className="font-medium text-accent underline-offset-4 hover:underline">IIT Patna</a>,
                finding phishing on Ethereum with graph neural networks. I hold a B.Tech in Computer Engineering from
                DJS College (CGPA 9.1) and came{" "}
                <a href="https://www.linkedin.com/posts/siddharth-fulia_metahackercup2025-top200-round3-activity-7432281275920728066-5b8P?utm_source=share&utm_medium=member_desktop&rcm=ACoAADbS-ywBYuwbaIFL7brrtMs_7hHq9KiB_bw"
                   {...OUT} className="font-medium text-accent underline-offset-4 hover:underline">186th in the world</a>{" "}
                in Meta Hacker Cup 2025.
              </p>
              <p>
                This site is what I build in my own time: {COUNTS.tools} tools, {COUNTS.codex} games, a chess platform,{" "}
                physics simulations and AI studios.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="primary" className="!min-h-[48px] !px-7" href="/resume.pdf" {...OUT}>Open my resume</Button>
              <Button className="!min-h-[48px] !px-6" href="https://www.linkedin.com/in/siddharth-fulia/" {...OUT}>LinkedIn</Button>
              <Button className="!min-h-[48px] !px-6" href="mailto:siddharthfulia7@gmail.com">Email me</Button>
            </div>
          </div>
          <div className="hidden pt-10 lg:block">
            <HeroMark />
          </div>
          </div>

          {/* ── Proof points at a glance. ── */}
          <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            {[
              { node: <CountUp to={100} suffix="+" />,                    label: 'REST APIs shipped' },
              { node: <CountUp to={10000} format="compact" suffix="+" />, label: 'jobs a day' },
              { node: <CountUp to={200} suffix="+" />,                    label: 'sites in the data pipelines' },
              { node: <CountUp to={186} />,                               label: 'in the world, Hacker Cup 2025' },
            ].map((s) => (
              <div key={s.label} className="flex min-w-0 flex-col-reverse justify-end gap-2 border-t border-line-strong pt-4">
                <dt className="text-[15px] leading-snug text-ink-2">{s.label}</dt>
                <dd className="w-fit font-serif text-5xl italic leading-none text-grad sm:text-6xl">{s.node}</dd>
              </div>
            ))}
          </dl>

        </div>
        </LiquidReveal>

        <div className="mx-auto max-w-container px-4 sm:px-6">
          {/* ── A year of GitHub ── */}
          <Reveal className="mt-16">
            <GitHubHeatmap username="Sid-passion" />
          </Reveal>

          {/* ── Experience: the heading stays, the roles pass by. ── */}
          <div className="mt-28 grid items-start gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] md:gap-14">
            <Reveal className="md:sticky md:top-28">
              <Heading>Where I've <Em>shipped</Em></Heading>
            </Reveal>

            <div className="relative grid min-w-0 gap-4 pl-7">
              <span
                aria-hidden
                className="mo-rail absolute bottom-2.5 left-[5px] top-2.5 w-px"
                style={{ background: 'linear-gradient(var(--accent), var(--rose), var(--cat-eng))' }}
              />
              {experiences.map((exp, i) => {
                const meta = EXP_META[exp.company_name] ?? { hue: 'var(--accent)', metric: null };
                return (
                  <Reveal key={exp.company_name} delay={i * 0.08}>
                    <article className="relative grid gap-6 rounded-3xl bg-surface-1 p-6 md:gap-8 md:p-9 lg:grid-cols-[minmax(0,1fr)_auto]">
                      <span
                        aria-hidden
                        className="mo-stop absolute -left-7 top-9 h-[11px] w-[11px] rounded-full border-2 bg-bg"
                        style={{ borderColor: meta.hue, boxShadow: `0 0 18px ${meta.hue}` }}
                      />
                      <div className="min-w-0">
                        <div className="mb-5 flex items-center gap-4">
                          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl" style={{ background: exp.iconBg }}>
                            <img src={exp.icon} alt="" className="h-9 w-9 object-contain" />
                          </span>
                          <p className="text-base text-ink-2">{exp.date}</p>
                        </div>
                        <h3 className="text-[clamp(28px,3vw,40px)] font-semibold leading-[1.05] tracking-[-0.02em]">
                          <a
                            href={exp.company_link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-baseline gap-3 text-ink-1 transition-colors hover:text-accent"
                          >
                            {exp.company_name} <ArrowUpOutlined aria-hidden className="rotate-45 text-[0.55em]" />
                          </a>
                        </h3>
                        {/* Role subtitle — raw category hues (amber/violet) sit near 1.85:1 on light
                            paper, so bias the hue toward ink-1 (same recipe as ui/Button.jsx) to clear
                            AA in both themes while keeping the per-company tint. */}
                        <p
                          className="mt-2 text-base font-medium"
                          style={{ color: `color-mix(in srgb, ${meta.hue} 55%, rgb(var(--ink-1-c)))` }}
                        >
                          {exp.title}
                        </p>
                        <ul className="mt-5 grid gap-2.5 text-base leading-relaxed text-ink-2">
                          {exp.points.map((point, j) => (
                            <li key={j} className="flex gap-3">
                              <span className="mt-[11px] h-[5px] w-[5px] shrink-0 rounded-full" style={{ background: meta.hue }} />
                              <span className="min-w-0 break-words">{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {meta.metric && (
                        <div className="flex flex-col gap-1 lg:items-end lg:justify-end lg:text-right">
                          <span
                            className="whitespace-nowrap font-serif text-[clamp(56px,7vw,104px)] italic leading-none"
                            style={{ color: `color-mix(in srgb, ${meta.hue} 70%, rgb(var(--ink-1-c)))` }}
                          >
                            <Roll value={meta.metric.value} />
                          </span>
                          <span className="text-base text-ink-2">{meta.metric.label}</span>
                        </div>
                      )}
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>

          {/* ── Skills, with a terminal that types ── */}
          <div className="mt-28 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Reveal className="lg:sticky lg:top-28">
              <Heading className="mb-8">What I <Em>work with</Em></Heading>
              <TypingTerminal />
            </Reveal>
            <Reveal className="min-w-0">
              {SKILL_GROUPS.map((g) => <SkillRow key={g.key} group={g} />)}
            </Reveal>
          </div>

          {/* ── Systems ── */}
          <div className="cv-auto-lg mt-28">
            <Reveal>
              <Heading className="mb-10">Systems I've designed and <Em>shipped</Em></Heading>
            </Reveal>
            {EXPERTISE.map((item) => <Reveal key={item.id}><System item={item} /></Reveal>)}
          </div>

          {/* ── Research & Publications ── */}
          <div className="cv-auto-lg mt-24">
            <Reveal>
              <Heading>Three <Em>papers</Em></Heading>
            </Reveal>
            <div className="mt-10 grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-3">
              {publications.map((pub, i) => {
                const Cover = PROJECT_COVERS[PUB_COVER_KEY[pub.title]];
                const card = (
                  <GlassCard
                    as={pub.link ? "a" : "div"}
                    {...(pub.link ? { href: pub.link, target: "_blank", rel: "noreferrer" } : {})}
                    className="flex h-full flex-col"
                  >
                    {/* cover art — theme-aware SVG, no screenshot needed */}
                    <div className="relative aspect-[8/5] shrink-0 overflow-hidden border-b border-line">
                      {Cover && (
                        <Cover className="transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]" />
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-[15px] text-ink-2">{pub.status}, {pub.conference.replace(" · ", ", ")}</p>
                      <h3 className="mt-3 text-xl font-semibold leading-snug text-ink-1 transition-colors group-hover:text-accent">
                        {pub.title}
                      </h3>
                      <ul className="mt-4 grid gap-2">
                        {pub.highlights.map((h, j) => (
                          <li key={j} className="flex gap-3 text-[15px] leading-relaxed text-ink-2">
                            <span className="mt-[9px] h-[5px] w-[5px] shrink-0 rounded-full bg-accent" />
                            <span className="min-w-0 break-words">{h}</span>
                          </li>
                        ))}
                      </ul>
                      {pub.linkLabel && (
                        <span className="mt-auto pt-5 text-base font-semibold text-accent group-hover:underline">
                          Read the paper <ArrowUpOutlined aria-hidden className="rotate-45 text-[0.8em]" />
                        </span>
                      )}
                    </div>
                  </GlassCard>
                );
                return (
                  <Reveal key={pub.title} delay={(i % 3) * 0.06} className="min-w-0">
                    {card}
                  </Reveal>
                );
              })}
            </div>
          </div>

          {/* ── Contests: the ranks, then the two arenas ── */}
          <div className="cv-auto-lg mt-28">
            <Reveal>
              <Heading>Contest <Em>results</Em></Heading>
            </Reveal>
            <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-3">
              {achievements.map((ach, i) => (
                <Reveal key={ach.title} delay={i * 0.06} className="flex min-w-0 flex-col border-t border-line-strong pt-6">
                  <p className="w-fit font-serif text-[clamp(44px,5vw,68px)] italic leading-none text-grad">
                    <Roll value={ach.rank.replace("Global Rank ", "#")} />
                  </p>
                  <h3 className="mt-5 text-xl font-semibold leading-snug">{ach.title}</h3>
                  <p className="mt-2 max-w-[38ch] text-[15px] leading-relaxed text-ink-2">{ach.rank.startsWith("Global") ? "Worldwide rank. " : ""}{ach.sub.replaceAll(" · ", ". ")}</p>
                  <div className="mt-auto flex flex-wrap gap-x-6 pt-3">
                    <a href={ach.linkedinLink} {...OUT} className="inline-flex min-h-[44px] items-center text-base font-semibold text-accent hover:underline">LinkedIn post</a>
                    <a href={ach.certLink} {...OUT} className="inline-flex min-h-[44px] items-center text-base font-medium text-ink-2 transition-colors hover:text-ink-1 hover:underline">Certificate</a>
                  </div>
                </Reveal>
              ))}
            </div>

            <div className="mt-16 grid gap-4 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:gap-5">
              {competitiveProgramming.map((cp) => {
                const rated = Number.isFinite(Number(cp.rating));
                return (
                  <Reveal key={cp.platform} className="min-w-0">
                    <article className={`grid h-full gap-8 rounded-3xl bg-surface-1 p-6 sm:p-9 ${rated ? "items-center sm:grid-cols-[minmax(0,1fr)_minmax(200px,280px)]" : ""}`}>
                      <div className="flex h-full flex-col">
                        <h3 className="text-2xl font-semibold">{cp.platform}</h3>
                        <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-ink-2">{cp.description}</p>
                        {rated && (
                          <dl className="mt-6 flex flex-wrap gap-x-9 gap-y-4">
                            {cp.stats.filter((s) => s.label !== "Rating").map((s) => (
                              <div key={s.label} className="flex flex-col-reverse gap-0.5">
                                <dt className="text-[15px] text-ink-2">{s.label === "Global Rank" ? `Best, ${cp.highlightSub}` : s.label}</dt>
                                <dd className="text-2xl font-semibold tabular-nums"><Roll value={s.value.replace("★", "")} /></dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        <div className="mt-auto flex flex-wrap gap-3 pt-7">
                          <Button className="!min-h-[48px] !px-6" href={cp.profileLink} {...OUT}>{cp.platform} profile</Button>
                          {cp.linkedinLink && <Button variant="ghost" className="!min-h-[48px]" href={cp.linkedinLink} {...OUT}>LinkedIn post</Button>}
                        </div>
                      </div>
                      {rated && <RatingArc rating={Number(cp.rating)} />}
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>

          <Reveal className="mt-24"><WayIn /></Reveal>
        </div>
      </section>
    </>
  );
};

export default About;

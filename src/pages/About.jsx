import { experiences, skills, publications, achievements, competitiveProgramming } from "../constants";
import GitHubHeatmap from "../components/GitHubHeatmap";
import TypingTerminal from "../components/TypingTerminal";
import Reveal from "../components/redesign/motion/Reveal";
import GlassCard from "../components/redesign/ui/GlassCard";
import CountUp from "../components/redesign/ui/CountUp";
import { Roll } from "../components/redesign/motion";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import RatingArc from "../components/redesign/sections/RatingArc";
import { PROJECT_COVERS } from "../components/redesign/covers";
import LiquidReveal, { BlueprintButton } from "../components/effects/liquid-reveal/LiquidReveal";
import HeroMark from "../components/effects/liquid-reveal/HeroMark";
import { toolRoutes } from "../data/routes";

// ── Pill button recipes (kit tokens, ≥44px touch targets) ──
const BTN_PRIMARY =
  "inline-flex min-h-[44px] items-center justify-center rounded-full bg-accent px-6 py-2.5 text-[15px] font-semibold text-accent-ink transition hover:brightness-110";
const BTN_SECONDARY =
  "inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong px-6 py-2.5 text-[15px] font-medium text-ink-1 transition-colors hover:bg-ink-1/5";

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

function ExpertiseCard({ item }) {
  // Everything visible at once — no disclosure toggles, no hidden panels.
  return (
    <GlassCard className="h-full">
      <div className="border-b border-line p-6">
        <h4 className="text-lg font-semibold text-ink-1">{item.title}</h4>
        <p className="mt-1 max-w-md text-[15px] leading-relaxed text-ink-2">{item.summary}</p>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-line px-6 py-4">
        {item.tags.map(t => (
          <span
            key={t}
            className="rounded-md border border-line bg-ink-1/[0.03] px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-2"
          >
            {t}
          </span>
        ))}
      </div>

      <ul className="grid gap-3 p-6">
        {item.details.map((d, i) => (
          <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-ink-2">
            <span className="mt-[9px] h-[5px] w-[5px] shrink-0 rounded-full bg-accent" />
            <span className="min-w-0 break-words">{d}</span>
          </li>
        ))}
      </ul>
    </GlassCard>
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

function SkillGroupCard({ group }) {
  return (
    <GlassCard className="h-full p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">{group.key}</p>
          <h4 className="mt-1.5 text-base font-semibold text-ink-1">{group.label}</h4>
        </div>
        {/* tiny dark preview thumb — icon stack hint */}
        <div className="mo-fan flex shrink-0 -space-x-2">
          {group.items.slice(0, 3).map((s) => (
            <div
              key={s.name}
              title={s.name}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-ink-1/[0.04]"
            >
              <img src={s.imageUrl} alt={s.name} className="h-4 w-4 object-contain opacity-90" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {group.items.map((s) => (
          <span
            key={s.name}
            className="rounded-md border border-line bg-ink-1/[0.03] px-2 py-1 text-[13px] text-ink-2"
          >
            {s.name}
          </span>
        ))}
      </div>
    </GlassCard>
  );
}

// Presentation metadata for the experience timeline (kit ExperienceTimeline
// pattern). Metrics are lifted verbatim from each role's existing bullet facts.
const EXP_META = {
  Passionfruit: { hue: 'var(--cat-ai)',  metric: { value: '10K+', label: 'jobs / day' } },
  'IIT Patna':  { hue: 'var(--cat-sim)', metric: { value: '92%',  label: 'F1-score' } },
};

const About = () => {
  return (
    <>
      <section className="relative min-h-screen overflow-x-clip bg-bg pb-28 text-ink-1">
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
            <h1 className="text-h1 font-extrabold text-ink-1">
              Engineer at an <span className="serif-accent text-grad pr-[0.06em]">AI-agent</span> platform
            </h1>

            {/* Currently-at strip — the first thing recruiters see is the actual day job. */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-1 px-4 py-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-emerald opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-emerald" />
                </span>
                <span className="text-[13px] font-medium text-ink-2">
                  Currently at{" "}
                  <a href="https://getpassionfruit.com" target="_blank" rel="noreferrer"
                     className="font-semibold text-accent underline-offset-4 hover:underline">
                    Passionfruit
                  </a>{" "}
                  · Founding Engineer · Remote (NY)
                </span>
              </div>
              <div className="inline-flex items-center rounded-full border border-line bg-surface-1 px-4 py-2">
                <span className="text-[13px] font-medium text-ink-3">Based in Mumbai</span>
              </div>
              <BlueprintButton className="relative z-20 lg:hidden" />
            </div>

            {/* Day-job narrative — what Passionfruit actually is, what he builds there. */}
            <div>
              <p className="mt-6 max-w-2xl text-[16px] leading-relaxed text-ink-2">
                I'm a Founding Engineer at{" "}
                <a href="https://getpassionfruit.com" target="_blank" rel="noreferrer"
                   className="font-semibold text-accent underline-offset-4 hover:underline">
                  Passionfruit
                </a>
                , an AI-agent platform that turns prompts into deployable agents. We ship two
                products on the same stack: <span className="font-medium text-ink-1">Getoz</span>,
                where teams build, version, and publish AI agents from natural language, and{" "}
                <span className="font-medium text-ink-1">Tryworkflows</span>, an ops
                layer that runs SEO agencies on top of those agents. My work spans the backend
                that powers it — 100+ REST APIs, GSC + GA4 pipelines across 200+ sites,
                RabbitMQ workers processing 10K+ jobs/day, and the data plane feeding the
                agent runtime.
              </p>

              {/* Before-that + portfolio-context paragraph — separates day job from side work. */}
              <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">
                Before Passionfruit I was an ML Research Intern at{" "}
                <a href="https://www.iitp.ac.in" target="_blank" rel="noreferrer"
                   className="font-medium text-accent underline-offset-4 hover:underline">
                  IIT Patna
                </a>{" "}
                working on graph neural networks for Ethereum phishing detection. B.Tech in
                Computer Engineering from DJS College (CGPA 9.1), 3 research publications, and{" "}
                <a href="https://www.linkedin.com/posts/siddharth-fulia_metahackercup2025-top200-round3-activity-7432281275920728066-5b8P?utm_source=share&utm_medium=member_desktop&rcm=ACoAADbS-ywBYuwbaIFL7brrtMs_7hHq9KiB_bw"
                   target="_blank" rel="noreferrer"
                   className="font-medium text-accent underline-offset-4 hover:underline">
                  Meta Hacker Cup 2025 Global Rank 186
                </a>.
              </p>

              {/* Proof-of-work callout — the site itself is a portfolio, not the day job. */}
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-3">
                <span className="font-medium text-ink-2">About this site:</span>{" "}
                Everything below — the physics sims, real-time WebGL, WebAssembly chess
                engine, hand-tracking demos, ML pipelines, and {toolRoutes.length} interactive tools — is a
                proof-of-work showcase I build in my own time. It's not what I ship at
                Passionfruit; it's the surface area where I stretch beyond it.
              </p>
            </div>
          </div>
          <div className="hidden pt-10 lg:block">
            <HeroMark />
          </div>
          </div>

          {/* ── Stat strip — recruiter-readable proof points at a glance. ── */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              { node: <CountUp to={100} suffix="+" />,                    label: 'REST APIs shipped' },
              { node: <CountUp to={10000} format="compact" suffix="+" />, label: 'Jobs / day' },
              { node: <CountUp to={200} suffix="+" />,                    label: 'GSC / GA4 sites' },
              { node: <CountUp to={186} />,                               label: 'Hacker Cup global' },
            ].map((s) => (
              <GlassCard key={s.label} className="flex min-w-0 flex-col gap-1.5 p-5 sm:p-6">
                <p className="w-fit font-serif text-3xl italic leading-none text-grad sm:text-4xl">{s.node}</p>
                <p className="text-[12px] uppercase tracking-wider text-ink-3">{s.label}</p>
              </GlassCard>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/resume.pdf" target="_blank" rel="noreferrer" className={BTN_PRIMARY}>
              View / Download Resume
            </a>
            <a href="https://www.linkedin.com/in/siddharth-fulia/" target="_blank" rel="noreferrer"
               className={BTN_SECONDARY}>
              LinkedIn Profile
            </a>
            <a href="mailto:siddharthfulia7@gmail.com" className={BTN_SECONDARY}>
              Email Me
            </a>
          </div>

        </div>
        </LiquidReveal>

        <div className="mx-auto max-w-container px-4 sm:px-6">
          {/* ── Terminal ── */}
          <Reveal className="cv-auto mt-4">
            <TypingTerminal />
          </Reveal>

          {/* ── GitHub contributions ── */}
          <Reveal className="cv-auto mt-8">
            <GlassCard className="p-5 sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-ink-1">GitHub contributions</h3>
                <span className="font-mono text-[12px] text-ink-3">@Sid-passion</span>
              </div>
              <GitHubHeatmap username="Sid-passion" />
            </GlassCard>
          </Reveal>

          {/* ── Experience — kit ExperienceTimeline pattern: sticky title, glowing
                 rail, one big serif metric per role, every card fully visible. ── */}
          <div className="mt-28 grid items-start gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] md:gap-14">
            <Reveal className="md:sticky md:top-28">
              <p className="eyebrow">Experience</p>
              <h2 className="mt-3 text-h2 font-extrabold text-ink-1">
                Where I've <span className="serif-accent text-grad">shipped</span>
              </h2>
              <p className="mt-4 max-w-[34ch] text-[15px] leading-relaxed text-ink-2">
                Cutting-edge companies and research labs where I've shipped real impact.
              </p>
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
                    <article className="relative grid gap-6 rounded-card border border-line bg-surface-1 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:gap-8 md:p-9">
                      <span
                        aria-hidden
                        className="mo-stop absolute -left-7 top-9 h-[11px] w-[11px] rounded-full border-2 bg-bg"
                        style={{ borderColor: meta.hue, boxShadow: `0 0 18px ${meta.hue}` }}
                      />
                      <div className="min-w-0">
                        <p className="text-[14px] text-ink-3">{exp.date}</p>
                        <h3 className="mt-1.5 text-[clamp(26px,3vw,38px)] font-bold leading-[1.05] tracking-[-0.03em]">
                          <a
                            href={exp.company_link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-ink-1 transition-colors hover:text-accent"
                          >
                            {exp.company_name} ↗
                          </a>
                        </h3>
                        {/* Role subtitle — raw category hues (amber/violet) sit near 1.85:1 on light
                            paper, so bias the hue toward ink-1 (same recipe as ui/Button.jsx) to clear
                            AA in both themes while keeping the per-company tint. */}
                        <p
                          className="mt-1.5 text-[15px]"
                          style={{ color: `color-mix(in srgb, ${meta.hue} 55%, rgb(var(--ink-1-c)))` }}
                        >
                          {exp.title}
                        </p>
                        <ul className="mt-4 grid gap-2 text-[15px] leading-relaxed text-ink-2">
                          {exp.points.map((point, j) => (
                            <li key={j} className="flex gap-3">
                              <span className="mt-[9px] h-[5px] w-[5px] shrink-0 rounded-full" style={{ background: meta.hue }} />
                              <span className="min-w-0 break-words">{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {meta.metric && (
                        <div className="flex flex-col justify-end md:items-end md:text-right">
                          <span
                            className="whitespace-nowrap font-serif text-[clamp(44px,5vw,80px)] italic leading-none"
                            style={{ color: `color-mix(in srgb, ${meta.hue} 70%, rgb(var(--ink-1-c)))` }}
                          >
                            <Roll value={meta.metric.value} />
                          </span>
                          <span className="text-[14px] text-ink-3">{meta.metric.label}</span>
                        </div>
                      )}
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>

          {/* ── Skills ── */}
          <div className="cv-auto mt-28">
            <Reveal>
              <p className="eyebrow">Skills</p>
              <h2 className="mt-3 text-h2 font-extrabold text-ink-1">
                Tech <span className="serif-accent text-grad">stack</span>
              </h2>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-2">
                Languages, frameworks, and tools I reach for to ship production systems.
              </p>
            </Reveal>
            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SKILL_GROUPS.map((g, i) => (
                <Reveal key={g.key} delay={i * 0.06} className="min-w-0">
                  <SkillGroupCard group={g} />
                </Reveal>
              ))}
            </div>
          </div>

          {/* ── Tech Expertise ── */}
          <div className="cv-auto-lg mt-28">
            <Reveal>
              <p className="eyebrow">What I build</p>
              <h2 className="mt-3 text-h2 font-extrabold text-ink-1">
                Systems I've designed and <span className="serif-accent text-grad">shipped</span>
              </h2>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-2">
                Real-world systems across the stack, with what each one does.
              </p>
            </Reveal>
            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
              {EXPERTISE.map((item, i) => (
                <Reveal key={item.id} delay={(i % 2) * 0.08} className="min-w-0">
                  <ExpertiseCard item={item} />
                </Reveal>
              ))}
            </div>
          </div>

          {/* ── Research & Publications ── */}
          <div className="cv-auto-lg mt-28">
            <Reveal>
              <p className="eyebrow">Research</p>
              <h2 className="mt-3 text-h2 font-extrabold text-ink-1">
                <span className="serif-accent text-grad">Publications</span>
              </h2>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-2">
                3 papers published / accepted in international journals and conferences.
              </p>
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
                      <span className="absolute right-4 top-4 rounded-md border border-accent/30 bg-accent/10 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
                        {pub.status}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13px] text-ink-3">{pub.conference}</p>
                        {pub.linkLabel && (
                          <span className="whitespace-nowrap text-[14px] font-semibold text-accent group-hover:underline">
                            {pub.linkLabel} ↗
                          </span>
                        )}
                      </div>
                      <h4 className="mt-3 text-lg font-semibold leading-snug text-ink-1 transition-colors group-hover:text-accent">
                        {pub.title}
                      </h4>
                      <ul className="mt-4 grid gap-2">
                        {pub.highlights.map((h, j) => (
                          <li key={j} className="flex gap-3 text-[14px] leading-relaxed text-ink-2">
                            <span className="mt-[8px] h-[5px] w-[5px] shrink-0 rounded-full bg-accent" />
                            <span className="min-w-0 break-words">{h}</span>
                          </li>
                        ))}
                      </ul>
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

          {/* ── Achievements ── */}
          <div className="cv-auto mt-28">
            <Reveal>
              <p className="eyebrow">Achievements</p>
              <h2 className="mt-3 text-h2 font-extrabold text-ink-1">
                Competitive <span className="serif-accent text-grad">wins</span>
              </h2>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-2">
                Competitive programming, innovation challenges, and global rankings.
              </p>
            </Reveal>
            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {achievements.map((ach, i) => (
                <Reveal key={ach.title} delay={i * 0.06} className="min-w-0">
                  <GlassCard className="flex h-full flex-col p-6">
                    <h4 className="text-base font-semibold leading-snug text-ink-1">{ach.title}</h4>
                    <p className="mt-2 w-fit font-serif text-[clamp(28px,2.5vw,36px)] italic leading-none text-grad">
                      <Roll value={ach.rank} />
                    </p>
                    <p className="mt-3 text-[14px] leading-relaxed text-ink-2">{ach.sub}</p>
                    <div className="mt-auto flex flex-wrap gap-x-6 pt-3">
                      <a href={ach.linkedinLink} target="_blank" rel="noreferrer"
                         className="inline-flex min-h-[44px] items-center text-[14px] font-semibold text-accent hover:underline">
                        LinkedIn Post ↗
                      </a>
                      <a href={ach.certLink} target="_blank" rel="noreferrer"
                         className="inline-flex min-h-[44px] items-center text-[14px] font-semibold text-ink-3 transition-colors hover:text-ink-1 hover:underline">
                        Certificate ↗
                      </a>
                    </div>
                  </GlassCard>
                </Reveal>
              ))}
            </div>
          </div>

          {/* ── Competitive Programming ── */}
          <div className="cv-auto-lg mt-28">
            <Reveal>
              <p className="eyebrow">Competitive programming</p>
              <h2 className="mt-3 text-h2 font-extrabold text-ink-1">
                CodeChef · <span className="serif-accent text-grad">Codeforces</span>
              </h2>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-2">
                Consistent competitor — strong in DSA, DP, and optimization.
              </p>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
              {competitiveProgramming.map((cp, i) => (
                <Reveal key={cp.platform} delay={i * 0.08} className="min-w-0">
                  <GlassCard className="h-full">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line p-6">
                      <div className="min-w-0">
                        <h4 className="text-xl font-bold text-ink-1">{cp.platform}</h4>
                        {cp.stars && (
                          <span className="text-[14px] font-semibold text-accent">{cp.stars} · {cp.rating}</span>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="w-fit font-serif text-2xl italic leading-tight text-grad md:ml-auto">{cp.highlight}</p>
                        <p className="text-[12px] text-ink-3">{cp.highlightSub}</p>
                      </div>
                    </div>

                    {/* Rating gauge — hand-coded SVG dial, only where the
                        platform has a numeric rating to plot. */}
                    {Number.isFinite(Number(cp.rating)) && (
                      <div className="border-b border-line px-6 pb-5 pt-6">
                        <RatingArc rating={Number(cp.rating)} />
                      </div>
                    )}

                    {/* Stats row */}
                    <div className="grid grid-cols-2 gap-y-5 border-b border-line p-6 sm:grid-cols-4">
                      {cp.stats.map((s) => (
                        <div key={s.label} className="min-w-0 text-center">
                          <p className="text-lg font-bold text-ink-1"><Roll value={s.value} /></p>
                          <p className="text-[12px] text-ink-3">{s.label}</p>
                        </div>
                      ))}
                    </div>

                    {/* Description + links */}
                    <div className="p-6">
                      <p className="text-[15px] leading-relaxed text-ink-2">{cp.description}</p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <a href={cp.profileLink} target="_blank" rel="noreferrer" className={BTN_PRIMARY}>
                          View Profile ↗
                        </a>
                        {cp.linkedinLink && (
                          <a href={cp.linkedinLink} target="_blank" rel="noreferrer" className={BTN_SECONDARY}>
                            LinkedIn Post ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </GlassCard>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default About;

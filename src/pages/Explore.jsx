import { Link } from 'react-router-dom'
import Reveal from '../components/redesign/motion/Reveal'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GlassCard from '../components/redesign/ui/GlassCard'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'

const MODULES = [
  { id: 'pokedex',   label: 'Pokedex',           hue: 'var(--cat-tool)', desc: '386 Pokemon across three generations, with stats, types, and abilities.' },
  { id: 'rickmorty', label: 'Rick & Morty',       hue: 'var(--cat-game)', desc: '826 characters, filtered by status, species, or free-text search.' },
  { id: 'launches',  label: 'Space Launches',     hue: 'var(--cat-eng)',  desc: 'Upcoming rocket launches with live T-minus countdowns and mission details.' },
  { id: 'mtg',       label: 'Magic Cards',        hue: 'var(--cat-ai)',   desc: 'Search Scryfall by name, oracle text, or type. Random hands on demand.' },
  { id: 'memes',     label: 'Meme Generator',     hue: 'var(--cat-ai)',   desc: 'Pick a template, add top and bottom captions, download the PNG.' },
  { id: 'food',      label: 'Recipe Gallery',     hue: 'var(--cat-tool)', desc: 'Real recipes with ingredients, instructions, and video guides.' },
  { id: 'dogs',      label: 'Dog Explorer',       hue: 'var(--cat-ai)',   desc: '120+ breeds and sub-breeds, shuffled or filtered.' },
  { id: 'countries', label: 'World Countries',    hue: 'var(--cat-game)', desc: '250 countries with flags, population, languages, and clickable neighbours.' },
  { id: 'quotes',    label: 'Quote Wall',         hue: 'var(--cat-eng)',  desc: 'Endless quote batches with copy, favourite, and search.' },
]

const ICONS = {
  pokedex: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="3" /><path d="M2 12h7m6 0h7" /></svg>,
  rickmorty: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z" /></svg>,
  launches: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.58-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" /></svg>,
  mtg: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" /></svg>,
  memes: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  food: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8.25v-1.5m0 1.5c-1.355 0-2.697.056-4.024.166C6.845 8.51 6 9.473 6 10.608v2.513m6-4.87c1.355 0 2.697.055 4.024.165C17.155 8.51 18 9.473 18 10.608v2.513m-3-4.87v-1.5m-6 1.5v-1.5m12 9.75l-1.5.75a3.354 3.354 0 01-3 0 3.354 3.354 0 00-3 0 3.354 3.354 0 01-3 0 3.354 3.354 0 00-3 0 3.354 3.354 0 01-3 0L3 16.5m15-3.38a48.474 48.474 0 00-6-.37c-2.032 0-4.034.126-6 .37m12 0c.39.049.777.102 1.163.16 1.07.16 1.837 1.094 1.837 2.175v5.17c0 .62-.504 1.124-1.125 1.124H4.125A1.125 1.125 0 013 20.625v-5.17c0-1.08.768-2.014 1.837-2.174A47.78 47.78 0 016 13.12M12.265 3.11a.375.375 0 11-.53 0L12 2.845l.265.265z" /></svg>,
  dogs: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  countries: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><circle cx="12" cy="12" r="10" /><path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" /></svg>,
  quotes: <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>,
}

const Explore = () => (
  <div className="relative isolate min-h-screen bg-bg text-ink-1">
    <AmbientBackdrop hues={['var(--accent)', 'var(--cat-game)', 'var(--cat-tool)']} />
    {/* ── Header ── */}
    <header className="mx-auto max-w-container px-6 pt-28 sm:pt-32 pb-12">
      <Reveal>
        <p className="eyebrow">~/explore · {MODULES.length} live public-API modules</p>
      </Reveal>
      <SplitHeading
        as="h1"
        className="mt-4 text-h1 font-semibold tracking-tight text-ink-1"
        text="Nine ways to *explore*"
        delay={0.1}
      />
      <Reveal delay={0.2}>
        <p className="mt-5 max-w-2xl text-body text-ink-2 leading-relaxed">
          Interactive live modules — Pokemon, rockets, food, memes, card games, and more.
        </p>
        <div className="mt-7">
          <Link
            to="/explore/pokedex"
            className="inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
          >
            Open Pokedex →
          </Link>
        </div>
      </Reveal>
    </header>

    {/* ── Module grid ── */}
    <div className="mx-auto max-w-container px-6 pb-24">
      <div className="cv-auto-lg grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {MODULES.map((m, i) => (
          <Reveal key={m.id} delay={(i % 3) * 0.06} className="h-full">
            <GlassCard
              as={Link}
              to={`/explore/${m.id}`}
              hue={m.hue}
              className="flex h-full min-w-0 flex-col"
            >
              {/* Typographic header tile tinted by the module hue */}
              <div className="relative h-24 shrink-0 overflow-hidden border-b border-line bg-surface-2">
                <div
                  aria-hidden
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: `radial-gradient(130% 100% at 85% -15%, color-mix(in srgb, ${m.hue} 22%, transparent), transparent 62%)` }}
                />
                <span aria-hidden className="absolute top-2.5 left-3 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-3">
                  ./{m.id}
                </span>
                <span aria-hidden className="absolute -bottom-3 -right-1 select-none font-mono text-[56px] font-bold leading-none tracking-tighter text-ink-3/20">
                  {m.id.slice(0, 4)}
                </span>
                <span className="absolute bottom-2.5 left-3 text-ink-3 transition-colors group-hover:text-ink-1">{ICONS[m.id]}</span>
              </div>

              <div className="flex flex-1 min-w-0 flex-col p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[17px] font-semibold text-ink-1 break-words">{m.label}</h3>
                  <svg className="w-4 h-4 mt-1 shrink-0 text-ink-3 transition-colors group-hover:text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </div>
                <p className="mt-1.5 text-body text-ink-2 leading-relaxed break-words">{m.desc}</p>
                <span className="mt-auto flex items-center gap-2 pt-5 text-caption font-mono uppercase tracking-[0.18em] text-ink-3">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: m.hue }} />
                  Live module
                </span>
              </div>
            </GlassCard>
          </Reveal>
        ))}
      </div>
    </div>
  </div>
)

export default Explore

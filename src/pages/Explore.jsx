import { Link } from 'react-router-dom'
import Reveal from '../components/redesign/motion/Reveal'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GlassCard from '../components/redesign/ui/GlassCard'
import CardPicture from '../components/redesign/ui/CardPicture'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import ModulePicker from '../components/effects/cylinder/ModulePicker'

const MODULES = [
  { id: 'pokedex',   label: 'Pokedex',           hue: 'var(--cat-tool)', desc: '386 Pokemon across three generations, with stats, types, and abilities.' },
  { id: 'rickmorty', label: 'Rick & Morty',       hue: 'var(--cat-game)', desc: '826 characters, filtered by status, species, or free-text search.' },
  { id: 'launches',  label: 'Space Launches',     hue: 'var(--cat-eng)',  desc: 'Upcoming rocket launches with live T-minus countdowns and mission details.' },
  { id: 'mtg',       label: 'Magic Cards',        hue: 'var(--cat-ai)',   desc: 'Search Scryfall by name, oracle text, or type. Random hands on demand.' },
  { id: 'memes',     label: 'Meme Generator',     hue: 'var(--cat-ai)',   desc: 'Pick a template, add top and bottom captions, download the PNG.' },
  { id: 'food',      label: 'Recipe Gallery',     hue: 'var(--cat-tool)', desc: 'Real recipes with ingredients, instructions, and video guides.' },
  { id: 'dogs',      label: 'Dog Explorer',       hue: 'var(--cat-ai)',   desc: '110+ breeds and sub-breeds, shuffled or filtered.' },
  { id: 'countries', label: 'World Countries',    hue: 'var(--cat-game)', desc: '250 countries with flags, population, languages, and clickable neighbours.' },
  { id: 'quotes',    label: 'Quote Wall',         hue: 'var(--cat-eng)',  desc: 'Endless quote batches with copy, favourite, and search.' },
]

/* Rows of the grid: wide + one, three, one + wide, wide + one. */
const WIDE = new Set([0, 6, 7])

/* The plain grid: every module at once. Also what reduced motion gets. */
const ModuleGrid = () => (
  <div className="mg-grid">
    {MODULES.map((m, i) => (
      <Reveal key={m.id} delay={(i % 3) * 0.06} className={WIDE.has(i) ? 'mg-cell mg-wide' : 'mg-cell'}>
        <GlassCard as={Link} to={`/explore/${m.id}`} hue={m.hue} className="mg-card">
          <CardPicture id={`explore/${m.id}`} hue={m.hue} className="mg-pic" />
          <div className="mg-text" style={{ '--hue': m.hue }}>
            <h3>{m.label}</h3>
            <p>{m.desc}</p>
            <span aria-hidden className="mg-go">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
            </span>
          </div>
        </GlassCard>
      </Reveal>
    ))}
  </div>
)

const Title = () => (
  <SplitHeading as="h1" className="font-semibold text-ink-1" text="Nine ways to *explore*" animateOnMount />
)

/* A drum to spin, or the plain grid. The title is part of both. */
const Explore = () => (
  <div className="relative isolate min-h-screen bg-bg text-ink-1">
    <AmbientBackdrop hues={['var(--accent)', 'var(--cat-game)', 'var(--cat-tool)']} />
    <ModulePicker modules={MODULES} title={<Title />} grid={<ModuleGrid />} />
  </div>
)

export default Explore

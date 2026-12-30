import { useState, useLayoutEffect, useMemo, useRef, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { Input } from 'antd'
import { ArrowLeftOutlined, ArrowRightOutlined, SearchOutlined } from '@ant-design/icons'
import useQueryState from '../hooks/useQueryState'
import { useNarrow } from '../hooks/useKind'
import { Button, ButtonLink } from '../components/ui'
import Reveal from '../components/redesign/motion/Reveal'
import GlassCard from '../components/redesign/ui/GlassCard'
import CardPicture from '../components/redesign/ui/CardPicture'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import KindRail from '../components/redesign/ui/KindRail'
import CategoryHead from '../components/redesign/ui/CategoryHead'
import { CountLine } from '../components/redesign/ui/CountRoll'
import { Arrive } from '../components/redesign/motion'
import { useLenis } from '../components/redesign/motion/SmoothScroll'
import LabCluster from '../components/effects/momentum/LabCluster'
import { COUNTS } from '../data/counts'
import { LAB_CATEGORIES as CATEGORIES, LAB_DEMOS } from '../data/labDemos'
import '../styles/bench.css'
import '../styles/lab.css'
import { followText } from '../components/effects/follow-text'

/* ─────────────────────────────────────────────────────────────────
 * Merged Lab page — was two pages (/lab + /creative). Now one home
 * for every browser-native demo across motion, effects, physics,
 * algorithms, games and data. The demos in their categories, all
 * lazy-loaded on click so the initial payload stays tiny.
 * ─────────────────────────────────────────────────────────────── */

/* ── Lazy imports — nothing loads until the demo is clicked ── */
// Former /lab (17)
const SolarSystem3D          = lazy(() => import('../components/lab/SolarSystem3D'))
const GravitySimulator       = lazy(() => import('../components/lab/GravitySimulator'))
const WarpSpeed              = lazy(() => import('../components/lab/WarpSpeed'))
const ParticleCanvas         = lazy(() => import('../components/lab/ParticleCanvas'))
const SortingVisualizer      = lazy(() => import('../components/lab/SortingVisualizer'))
const PathfindingVisualizer  = lazy(() => import('../components/lab/PathfindingVisualizer'))
const BSTVisualizer          = lazy(() => import('../components/lab/BSTVisualizer'))
const GraphTraversal         = lazy(() => import('../components/lab/GraphTraversal'))
const RedBlackTree           = lazy(() => import('../components/lab/RedBlackTree'))
const HeapVisualizer         = lazy(() => import('../components/lab/HeapVisualizer'))
const DPVisualizer           = lazy(() => import('../components/lab/DPVisualizer'))
const TicTacToe              = lazy(() => import('../components/lab/TicTacToe'))
const GameOfLife             = lazy(() => import('../components/lab/GameOfLife'))
const FractalExplorer        = lazy(() => import('../components/lab/FractalExplorer'))
const MatrixRain             = lazy(() => import('../components/lab/MatrixRain'))
const SQLPlayground          = lazy(() => import('../components/lab/SQLPlayground'))
const CodeRunner             = lazy(() => import('../components/lab/CodeRunner'))
// Former /creative (13)
const HolographicCard        = lazy(() => import('../components/lab/HolographicCard'))
const AuroraEffect           = lazy(() => import('../components/lab/AuroraEffect'))
const MorphingBlob           = lazy(() => import('../components/lab/MorphingBlob'))
const Cube3D                 = lazy(() => import('../components/lab/Cube3D'))
const InfiniteMarquee        = lazy(() => import('../components/lab/InfiniteMarquee'))
const NeonText               = lazy(() => import('../components/lab/NeonText'))
const MagneticButton         = lazy(() => import('../components/lab/MagneticButton'))
const GradientGenerator      = lazy(() => import('../components/lab/GradientGenerator'))
const WaveGenerator          = lazy(() => import('../components/lab/WaveGenerator'))
const GlitchText             = lazy(() => import('../components/lab/GlitchText'))
const ParticlePlayground     = lazy(() => import('../components/lab/ParticlePlayground'))
const TextAnimator           = lazy(() => import('../components/lab/TextAnimator'))
const ShadowGenerator        = lazy(() => import('../components/lab/ShadowGenerator'))
const ThinkingOrbsGallery    = lazy(() => import('../components/lab/ThinkingOrbsGallery'))

/* ── Customize & Export panels — live params → ready-to-paste code in
 *    multiple languages (React / HTML / CSS-only / Python), with the
 *    fancy CopyButton. Lazy like the demos; keyed by demo id. ── */
const NeonSignCustomizer     = lazy(() => import('../components/lab/NeonSignCustomizer'))
const BlobCustomizer         = lazy(() => import('../components/lab/BlobCustomizer'))
const WaveCustomizer         = lazy(() => import('../components/lab/WaveCustomizer'))
const MatrixRainCustomizer   = lazy(() => import('../components/lab/MatrixRainCustomizer'))

const CUSTOMIZERS = {
  neon:     NeonSignCustomizer,
  morphing: BlobCustomizer,
  wave:     WaveCustomizer,
  matrix:   MatrixRainCustomizer,
}

/* ── Demos and categories: data/labDemos.js. Here, the component behind each id.
 * Each card shows a picture of the running demo (CardPicture), looked up
 * by id in data/cardPictures. A demo without one gets a tinted tile. */
const COMPONENTS = {
  aurora:          AuroraEffect,
  morphing:        MorphingBlob,
  marquee:         InfiniteMarquee,
  textanim:        TextAnimator,
  neon:            NeonText,
  wave:            WaveGenerator,
  warp:            WarpSpeed,
  neural:          ParticleCanvas,
  particles:       ParticlePlayground,
  glitch:          GlitchText,
  matrix:          MatrixRain,
  fractal:         FractalExplorer,
  holographic:     HolographicCard,
  'thinking-orbs': ThinkingOrbsGallery,
  magnetic:        MagneticButton,
  cube:            Cube3D,
  gradient:        GradientGenerator,
  shadow:          ShadowGenerator,
  solar:           SolarSystem3D,
  gameoflife:      GameOfLife,
  gravity:         GravitySimulator,
  sorting:         SortingVisualizer,
  pathfinding:     PathfindingVisualizer,
  bst:             BSTVisualizer,
  graph:           GraphTraversal,
  rbtree:          RedBlackTree,
  heap:            HeapVisualizer,
  dp:              DPVisualizer,
  tictactoe:       TicTacToe,
  sql:             SQLPlayground,
  code:            CodeRunner,
}
const DEMOS = LAB_DEMOS.map((d) => ({ ...d, Comp: COMPONENTS[d.id] }))

const DEMO_UNIT = ['demo', 'demos']
const hueOf = (demo) => CATEGORIES.find((c) => c.id === demo.cat)?.hue

/* ── The open demo: its name, the way back, the ones before and after it,
 * and the demo itself on a stage. ── */
function OpenDemo({ demo, onOpen, onClose }) {
  const Comp = demo.Comp
  const Customizer = CUSTOMIZERS[demo.id]
  const at = DEMOS.indexOf(demo)
  const before = DEMOS[(at + DEMOS.length - 1) % DEMOS.length]
  const after = DEMOS[(at + 1) % DEMOS.length]
  const words = demo.title.split(' ')
  const last = words.pop()
  return (
    <section aria-label={demo.title}>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <Button variant='ghost' className='!min-h-[44px] !px-4' icon={<ArrowLeftOutlined />} onClick={onClose}>All demos</Button>
        <div className='flex gap-2'>
          <Button className='!min-h-[44px] !w-11 !px-0' icon={<ArrowLeftOutlined />} aria-label={`Previous demo: ${before.title}`} title={before.title} onClick={() => onOpen(before.id)} />
          <Button className='!min-h-[44px] !px-4' onClick={() => onOpen(after.id)} aria-label={`Next demo: ${after.title}`}>
            <span className='max-sm:hidden'>{after.title}</span> <ArrowRightOutlined aria-hidden />
          </Button>
        </div>
      </div>
      <h1 ref={followText} className='mt-4 text-h1'>
        {words.join(' ')} <span className='serif-accent text-grad'>{last}</span>
      </h1>
      <p className='mb-7 mt-3 max-w-[60ch] text-body text-ink-2'>{demo.desc}</p>
      {/* Demos are drawn for a dark stage, so it stays dark in both themes.
          scripts/card-shots.mjs finds the demo by data-theme and p-4. */}
      <div className='lab-demo rounded-3xl bg-surface-1 p-4 text-ink-1 sm:p-6' data-theme='dark'>
        <Suspense fallback={<div role='status' aria-label='Loading' className='grid min-h-[60vh] place-items-center'><CardPicture id={`lab/${demo.id}`} hue={hueOf(demo)} className='max-w-3xl rounded-2xl opacity-40' /></div>}>
          <Comp />
          {Customizer && <Customizer />}
        </Suspense>
      </div>
    </section>
  )
}

/* ── One card. On wide screens `wide` takes two columns, below that the first
 * of an odd number does, so that no row ends in a gap. ── */
function DemoCard({ demo, wide, on, cat }) {
  return (
    <GlassCard
      as={Link}
      to={`/lab?${cat === 'all' ? '' : `cat=${cat}&`}exp=${demo.id}`}
      hue={hueOf(demo)}
      data-card={demo.id}
      aria-current={on || undefined}
      className={`flex h-full min-w-0 flex-col ${on ? 'ring-2 ring-accent' : ''}`}
    >
      <CardPicture id={`lab/${demo.id}`} hue={hueOf(demo)} className={wide ? 'lg:aspect-auto lg:min-h-0 lg:flex-1' : ''} sizes={wide ? '(min-width: 1024px) 760px, 46vw' : '(min-width: 1024px) 380px, 46vw'} />
      <div className={`flex min-w-0 flex-col p-3.5 sm:p-5 ${wide ? '' : 'flex-1'}`}>
        <h3 className='break-words text-base font-semibold leading-tight transition-colors group-hover:text-accent sm:text-lg'>{demo.title}</h3>
        <p className='mt-2 hidden break-words text-[15px] leading-normal text-ink-2 sm:block'>{demo.desc}</p>
      </div>
    </GlassCard>
  )
}
const isWide = (i, n) => (n % 3 === 2 ? i === 0 : n % 3 === 1 && n > 1 ? i === 0 || i === n - 1 : false)

/* ─────────────────────────────────────────────────────────────────
 * Main Lab page
 * ─────────────────────────────────────────────────────────────── */
const CAT_IDS = ['all', ...CATEGORIES.map((c) => c.id)]
const DEMO_IDS = DEMOS.map((d) => d.id)
const asIs = (s) => s

const Lab = () => {
  const lenis = useLenis()
  // Category filter + which demo is open both survive reload via ?cat=&exp=.
  // `query` is transient search-box text and stays local — no URL noise.
  const [namedCat, setNamedCat] = useQueryState('cat', 'all', { allowed: CAT_IDS })
  const [query, setQuery] = useState('')
  const [activeCat, setActiveCat] = useNarrow(namedCat, setNamedCat, query) // a search looks through all of them
  // Opening a demo is a step in the history: Back closes it again.
  const [openId, setOpenId] = useQueryState('exp', null, { allowed: DEMO_IDS, parse: asIs, serialize: (v) => v ?? '', replace: false })
  const activeDemo = openId ? DEMOS.find((d) => d.id === openId) : null

  // What the search leaves, over all categories: the row counts these.
  const matching = useMemo(() => {
    const q = query.trim().toLowerCase()
    return DEMOS.filter(d => !q ||
      d.title.toLowerCase().includes(q) ||
      d.desc.toLowerCase().includes(q) ||
      d.tags.some(t => t.toLowerCase().includes(q)))
  }, [query])
  const filtered = useMemo(() => matching.filter(d => activeCat === 'all' || d.cat === activeCat), [matching, activeCat])
  const groups = useMemo(() => CATEGORIES.map((c) => ({ ...c, items: filtered.filter((d) => d.cat === c.id) })).filter((g) => g.items.length), [filtered])

  // An open demo takes the top of the page. Closing it goes back to its card.
  const last = useRef(openId)
  useLayoutEffect(() => {
    const was = last.current
    last.current = openId
    if (was === openId) return
    const card = openId ? null : document.querySelector(`[data-card="${was}"]`)
    const top = card ? card.getBoundingClientRect().top + window.scrollY - window.innerHeight / 3 : 0
    if (lenis) lenis.scrollTo(top, { immediate: true, force: true })
    else window.scrollTo({ top, behavior: 'instant' })
    card?.focus({ preventScroll: true })
  }, [openId, lenis])

  const catOptions = useMemo(() => [
    { key: 'all', label: 'All', whole: true, count: matching.length, total: DEMOS.length },
    ...CATEGORIES.map(c => ({
      key: c.id, label: c.label, hue: c.hue,
      count: matching.filter(d => d.cat === c.id).length,
      total: DEMOS.filter(d => d.cat === c.id).length,
    })),
  ], [matching])

  return (
    <div className='bench relative isolate min-h-screen bg-bg pb-24 text-ink-1'>
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-sim)', 'var(--cat-eng)']} />
      <header className='relative isolate'>
        <div className='mx-auto max-w-container px-4 pb-5 pt-28 sm:px-6 lg:px-8 [@media(max-height:480px)]:pt-24'>
          {activeDemo ? (
            <>
              <OpenDemo key={activeDemo.id} demo={activeDemo} onOpen={setOpenId} onClose={() => setOpenId(null)} />
              <h2 className='mt-24 text-h2 font-semibold'>More to <span className='serif-accent text-grad'>play with</span></h2>
            </>
          ) : (
            <div className='lg:min-h-[330px] lg:pt-6 lg:[@media(max-height:820px)]:min-h-[250px]'>
              <h1 ref={followText} className='text-h1'>
                The interactive <span className='serif-accent text-grad'>lab</span>
              </h1>
              <p className='mt-5 max-w-[34rem] text-body text-ink-2 [@media(max-height:480px)]:mt-1.5 [@media(max-height:480px)]:max-w-none [@media(max-height:480px)]:text-[15px]'>
                {DEMOS.length} free demos to play with, from northern lights to a SQL prompt. Everything runs in your browser, without an account.
              </p>
              <LabCluster
                focusIndex={CATEGORIES.findIndex(c => c.id === activeCat)}
                focusHue={CATEGORIES.find(c => c.id === activeCat)?.hue}
                className='relative -mx-4 h-[240px] min-w-0 max-lg:[@media(max-height:720px)]:h-[120px] max-lg:[@media(max-height:480px)]:hidden sm:-mx-6 sm:h-[360px] lg:absolute lg:bottom-[18px] lg:right-[max(0px,calc(50%-760px))] lg:top-[76px] lg:mx-0 lg:h-auto lg:w-[min(46%,680px)]'
              />
            </div>
          )}

          <Reveal delay={0.05} className={activeDemo ? 'mt-7' : 'mt-6'}>
            <div className='flex items-center gap-3 sm:gap-4'>
              <Input
                size='large'
                allowClear
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Search demos, e.g. particles'
                prefix={<SearchOutlined className='text-ink-3' />}
                className='!min-h-[52px] !max-w-md !rounded-2xl !border-line-strong !bg-surface-1 !text-ink-1'
                aria-label='Search demos'
              />
              <CountLine count={filtered.length} total={DEMOS.length} unit={DEMO_UNIT} className='shrink-0' />
            </div>
          </Reveal>
        </div>
      </header>

      {/* ── The demos, category by category ── */}
      <div className='mx-auto max-w-container px-4 sm:px-6 lg:px-8'>
        <KindRail kind='filter' label='Category' unit={DEMO_UNIT} options={catOptions} value={activeCat} onChange={setActiveCat} />
        <div className='kind-panel'>
        {groups.map((g) => (
          <section key={g.id} className='cv-auto-lg mb-16' aria-label={g.label}>
            <Reveal>
              <CategoryHead className='mb-6' title={g.label} count={g.items.length} total={DEMOS.filter((d) => d.cat === g.id).length} unit={DEMO_UNIT} hue={g.hue} />
            </Reveal>
            <Arrive watch={g.items}>
              <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-5'>
                {g.items.map((d, i) => {
                  const wide = isWide(i, g.items.length)
                  return (
                    <div key={d.id} className={`h-full min-w-0 ${wide ? 'lg:col-span-2' : ''} ${i === 0 && g.items.length % 2 ? 'max-lg:col-span-2' : ''}`}>
                      <DemoCard demo={d} wide={wide} on={openId === d.id} cat={activeCat} />
                    </div>
                  )
                })}
              </div>
            </Arrive>
          </section>
        ))}

        {filtered.length === 0 && (
          <div className='mo-rise grid min-h-[320px] place-content-center place-items-center gap-6 text-center'>
            <p className='text-h3 font-semibold'>{query ? <>Nothing here is called “{query}”.</> : 'Nothing in this category.'}</p>
            <Button className='!min-h-[48px] !px-6' onClick={() => { setNamedCat('all'); setQuery('') }}>Show all demos</Button>
          </div>
        )}
        </div>

        {/* The longer, step-by-step ones live on their own hub. */}
        <Reveal>
          <div className='flex flex-col items-start justify-between gap-6 rounded-3xl bg-surface-1 p-6 sm:flex-row sm:items-center sm:p-9'>
            <div>
              <h2 className='text-h2 font-semibold'>Every <span className='serif-accent text-grad'>algorithm</span>, step by step</h2>
              <p className='mt-3 max-w-[54ch] text-body text-ink-2'>{COUNTS.algorithms} topics you can scrub back and forth, each with its code and its proof.</p>
            </div>
            <ButtonLink to='/algorithms' className='!min-h-[48px] shrink-0 !px-6'>Open Algorithms</ButtonLink>
          </div>
        </Reveal>
      </div>
    </div>
  )
}

export default Lab

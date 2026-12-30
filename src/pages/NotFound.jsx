// 404 — the only page that exists because a page doesn't. Instead of a
// dead end (or the old silent bounce to "/"), it hands the visitor the
// whole site: a live search over the route registry, a random jump, and
// a way home. Uses the shared page header (SplitHeading) so even the error surface feels designed.
import { useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BulbOutlined } from '@ant-design/icons'
import { HOME_HEAD } from '../data/heads'
import { ROUTES, CATEGORIES, search, toolRoutes } from '../data/routes'
import { putHead } from '../lib/pageHead'
import Button from '../components/ui/Button'
import GlassCard from '../components/redesign/ui/GlassCard'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import Reveal from '../components/redesign/motion/Reveal'
import { Arrive } from '../components/redesign/motion'
import { shatter } from '../components/effects/shatter'
import LightsOut from '../components/effects/flashlight/LightsOut'

const hueFor = (r) => CATEGORIES.find((c) => c.id === r.cat)?.hue ?? 'var(--accent)'
const catLabel = (r) => r.kind ?? CATEGORIES.find((c) => c.id === r.cat)?.label ?? 'Page'

export default function NotFound() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  // Unknown URLs can share a section's title prefix, so set it per path.
  useEffect(() => putHead({ ...HOME_HEAD, title: 'Page not found · Siddharth Fulia', path: null }), [pathname])

  // Every game, demo, topic and module too, once their lists are here.
  const [more, setMore] = useState([])
  useEffect(() => { import('../data/collections').then((m) => m.withWords()).then(setMore, () => {}) }, [])
  const results = useMemo(() => (q.trim() ? search(q, [...ROUTES, ...more]).slice(0, 60) : ROUTES), [q, more])

  const surprise = (e) => {
    const { path } = toolRoutes[Math.floor(Math.random() * toolRoutes.length)]
    if (!shatter(e.currentTarget, e, () => flushSync(() => navigate(path)))) navigate(path)
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg text-ink-1 page-top sm:[--page-top-base:9rem] pb-20 px-4 sm:px-6">
      <AmbientBackdrop hues={['var(--accent)', 'var(--rose)', 'var(--fuchsia)']} />

      <div className="mx-auto max-w-container">
        {/* Header */}
        <SplitHeading
          as="h1"
          text="This room *doesn't exist.*"
          className="text-h1"
        />
        <p className="mt-4 max-w-xl text-ink-2">
          Nothing lives at <code className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] text-ink-1">{pathname}</code> — but
          every room in the workshop is one search away.
        </p>

        {/* Search + actions */}
        <Reveal delay={0.15} y={16} className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative block w-full sm:max-w-md">
            <span className="sr-only">Search pages</span>
            <svg aria-hidden className="pointer-events-none absolute left-4 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search… chess, video, tetris, NASA"
              autoFocus
              className="glass-surface w-full min-h-[48px] rounded-full py-3 pl-11 pr-4 text-[15px] text-ink-1 outline-none placeholder:text-ink-3 focus:border-accent/60"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" className="!min-h-[48px] !px-5" data-shatter onClick={surprise}>Surprise me</Button>
            <LightsOut icon={<BulbOutlined />} className="!min-h-[48px] !px-5" />
            <Link to="/" data-shatter className="min-h-[44px] inline-flex items-center px-2 text-sm font-medium text-ink-2 underline underline-offset-4 transition-colors hover:text-ink-1">
              Go home
            </Link>
          </div>
        </Reveal>

        {/* Results — every match rendered at once */}
        {results.length === 0 ? (
          <div className="glass-surface mt-10 rounded-card p-8 text-center mo-rise">
            <p className="font-mono text-sm text-ink-2">
              Nothing matches &ldquo;{q}&rdquo;.
            </p>
            <p className="mt-2 text-sm text-ink-3">
              Try a broader word — or hit <span className="text-ink-2">Surprise me</span>.
            </p>
          </div>
        ) : (
          <Arrive watch={results}>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((r) => (
              <div key={`${r.path}-${r.title}`}>
                <GlassCard as={Link} to={r.path} data-shatter hue={hueFor(r)} className="flex h-full flex-col gap-2 p-5">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: hueFor(r) }} />
                    <span className="eyebrow !text-[10px]">{catLabel(r)}</span>
                  </span>
                  <span className="text-[16px] font-semibold leading-tight text-ink-1">{r.title}</span>
                  <span className="text-[13px] leading-snug text-ink-3">{r.blurb}</span>
                </GlassCard>
              </div>
            ))}
          </div>
          </Arrive>
        )}
      </div>
    </div>
  )
}

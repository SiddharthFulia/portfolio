// ScienceModule — per-module wrapper for /science/:module.
//
// Every module owns its own hero (via ModuleHero from ModuleShell). This
// wrapper just handles: lazy import, the "back to Cosmos" link, and the
// Suspense fallback (branded LuxeLoader).

import { lazy, Suspense } from 'react'
import { useParams, Link } from 'react-router-dom'
import { LuxeLoader } from '../components/loaders'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'

/* ── Lazy imports ── */
const COMPONENTS = {
  apod:       lazy(() => import('../components/science/APODViewer')),
  asteroids:  lazy(() => import('../components/science/AsteroidTracker')),
  weather:    lazy(() => import('../components/science/SpaceWeather')),
  earth:      lazy(() => import('../components/science/EarthEvents')),
  epic:       lazy(() => import('../components/science/EPICViewer')),
  media:      lazy(() => import('../components/science/NASAMediaSearch')),
  mars:       lazy(() => import('../components/science/MarsRover')),
  tech:       lazy(() => import('../components/science/TechPortal')),
  fireballs:  lazy(() => import('../components/science/FireballTracker')),
  satellites: lazy(() => import('../components/science/SatelliteViewer')),
  imagery:    lazy(() => import('../components/science/EarthImagery')),
}

const VALID = new Set(Object.keys(COMPONENTS))

const ScienceModule = () => {
  const { module } = useParams()
  const Component = COMPONENTS[module]

  if (!VALID.has(module) || !Component) {
    return (
      <div className="min-h-screen bg-bg text-ink-1 flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <p className="eyebrow mb-3">~/science/404</p>
          <h1 className="text-3xl font-semibold tracking-tight mb-2 text-ink-1">
            <span className="serif-accent text-grad">Uncharted</span>
          </h1>
          <p className="text-ink-2 text-sm mb-6">
            That module isn't part of the Cosmos catalogue. It may have been retired or renamed.
          </p>
          <Link
            to="/science"
            className="inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
          >
            Back to Cosmos
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="relative isolate min-h-screen bg-bg text-ink-1">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)']} />
      <div className="max-w-6xl mx-auto px-6 pt-28 sm:pt-32 pb-4">
        <Link
          to="/science"
          className="inline-flex items-center gap-2 tap-44 -ml-2 px-2 text-ink-3 hover:text-ink-1 text-sm font-medium transition-colors mb-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          All feeds
        </Link>
        <p className="eyebrow">~/science/{module}</p>
      </div>

      <div className="max-w-6xl mx-auto px-6 pb-24">
        <Suspense
          fallback={
            <div className="py-24 flex items-center justify-center">
              <LuxeLoader variant="cosmos" size="lg" label="tuning the feed…" />
            </div>
          }
        >
          <Component />
        </Suspense>
      </div>
    </div>
  )
}

export default ScienceModule

// ScienceModule — per-module wrapper for /science/:module.
//
// Every module owns its own hero, with the way back to /science in it (via
// ModuleHero from ModuleShell). This wrapper only loads the module.

import { lazy, Suspense } from 'react'
import { useParams, Link } from 'react-router-dom'
import { LuxeLoader } from '../components/loaders'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { TopRow } from '../components/science/ModuleShell'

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
    <div className="data-page relative isolate min-h-screen bg-bg text-ink-1">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)']} />
      <div className="max-w-container mx-auto px-5 sm:px-6 pt-24 sm:pt-[6.5rem] pb-24">
        <Suspense
          fallback={
            <>
              <TopRow />
              <div className="flex min-h-[60vh] items-center justify-center">
                <LuxeLoader variant="cosmos" size="lg" label="Opening the feed" />
              </div>
            </>
          }
        >
          <Component />
        </Suspense>
      </div>
    </div>
  )
}

export default ScienceModule

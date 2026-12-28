import { Component } from 'react'
import { Link } from 'react-router-dom'
import PageLoader from './PageLoader'
import { tryChunkReload, CHUNK_RE } from '../App'
import Button from './ui/Button'
import SplitHeading from './redesign/motion/SplitHeading'
import AmbientBackdrop from './redesign/ui/AmbientBackdrop'

// Last-line-of-defense error boundary for route-level crashes. For
// chunk-fetch failures specifically (Vite/Vercel deploy race) we hide
// the scary red UI and render the antd-skeleton PageLoader while we
// silently retry the reload. The lazyWithReload .catch should have
// already fired — this is only reached if the per-URL cooldown blocked
// the reload AND the throw bubbled up. We still try once more here so
// the user never sees a crash for a known-recoverable failure.

export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, info: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    this.setState({ info })
    const msg = error?.message || String(error)
    console.error('[RouteErrorBoundary]', error)
    if (info?.componentStack) console.error(info.componentStack)
    // If this is a deploy-race chunk error, try reloading one more time.
    // tryChunkReload respects its own per-URL cooldown so we won't loop.
    if (CHUNK_RE.test(msg)) tryChunkReload(error)
  }

  reset = () => this.setState({ error: null, info: null })

  render() {
    const { error, info } = this.state
    if (!error) return this.props.children

    const msg = String(error?.message || error)
    const isChunkError = CHUNK_RE.test(msg)

    // Soft path — render the same loading skeleton the rest of the site
    // uses. If the reload landed, the user never sees this at all; if
    // it didn't (cooldown blocked, network down), the skeleton at least
    // doesn't look like a crash.
    if (isChunkError) {
      return <PageLoader />
    }

    // Real crash — a designed fallback instead of a blank screen. Same
    // page-header grammar as the rest of the site (eyebrow path + split
    // heading), then the raw error in a mono panel for diagnosis.
    return (
      <div className="relative min-h-screen overflow-hidden bg-bg text-ink-1 page-top sm:[--page-top-base:9rem] pb-16 px-4 sm:px-6">
        <AmbientBackdrop hues={['var(--rose)', 'var(--accent)']} />
        <div className="max-w-3xl mx-auto">
          <p className="eyebrow mb-3">~/error</p>
          <SplitHeading
            as="h1"
            animateOnMount
            text="Something broke *mid-render.*"
            className="text-h2 sm:text-h1 font-bold tracking-tight"
          />
          <p className="mt-4 text-ink-2">
            The rest of the site is fine — this page threw while drawing.
            The full error is below if you want to peek under the hood.
          </p>

          {/* Error message — mono diagnostic panel */}
          <div className="glass-surface mt-8 rounded-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
              <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: 'var(--rose)' }} />
              <span className="eyebrow !text-[11px]">runtime error</span>
            </div>
            <p className="px-4 py-3 font-mono text-sm leading-relaxed break-all text-ink-1">{msg}</p>
            {info?.componentStack && (
              <details className="border-t border-line px-4 py-3 text-xs text-ink-2">
                <summary className="cursor-pointer select-none font-mono text-ink-2 hover:text-ink-1">
                  Component stack
                </summary>
                {/* Functional log scroller — long stacks shouldn't push the actions offscreen */}
                <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap font-mono leading-snug text-ink-3" data-lenis-prevent>
                  {info.componentStack}
                </pre>
              </details>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={this.reset}>Try again</Button>
            <Button variant="secondary" onClick={() => window.location.reload()}>Reload page</Button>
            <Link to="/" className="min-h-[44px] inline-flex items-center px-2 text-sm font-medium text-ink-2 underline underline-offset-4 transition-colors hover:text-ink-1">
              Go home
            </Link>
          </div>
        </div>
      </div>
    )
  }
}

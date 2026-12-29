// Disintegrate: a hero whose celestial body crumbles into dust as you scroll
// and gathers into the next one. Moon, then Saturn, then a space station.
//
//   <Disintegrate notes={[{ name, text, to }, ×3]} dock={<Telemetry />}>
//     hero text
//   </Disintegrate>
//
// Text, links and dock are plain HTML in normal flow; the canvas only sits
// behind them. Reduced motion, slow devices and missing WebGL get a still.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { hasWebGL } from '../../WebGLBoundary'
import { getTier } from '../../../lib/perfTier'
import { afterPaint } from '../afterPaint'
import GestureHint from '../../ui/GestureHint'
import loadGrains from './loadGrains'
import './disintegrate.css'

const loadScene = () => import('./scene') // brings three.js with it
const REDUCE = '(prefers-reduced-motion: reduce)'
const clamp = (v) => Math.min(1, Math.max(0, v))
// Share of the run that belongs to each note, for the hairlines
const SPANS = [[0, 0.3], [0.3, 0.4], [0.7, 0.3]]

function useCalm() {
  const [reduce, setReduce] = useState(() => window.matchMedia(REDUCE).matches)
  const [slow] = useState(() => getTier() === 'low' || !hasWebGL())
  useEffect(() => {
    const mq = window.matchMedia(REDUCE)
    const on = () => setReduce(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduce || slow
}

/* ── Calm version ── */
function Still() {
  const ref = useRef(null)
  useEffect(() => {
    let grains, gone = false
    let draw = () => {}
    const ro = new ResizeObserver(() => draw())
    const recolor = () => draw()
    Promise.all([loadGrains(20000), import('./still')]).then(([g, m]) => {
      if (gone) return
      grains = g
      draw = () => ref.current && m.default(ref.current, grains)
      draw()
      ro.observe(ref.current)
    }).catch(() => {})
    window.addEventListener('themechange', recolor)
    return () => { gone = true; ro.disconnect(); window.removeEventListener('themechange', recolor) }
  }, [])
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />
}

export default function Disintegrate({ notes, dock, children }) {
  const calm = useCalm()
  // Fetched while the page is still rendering, so it is there once the text has painted.
  useState(() => { if (!calm) loadScene().catch(() => {}) })
  const [lost, setLost] = useState(false)
  const [active, setActive] = useState(0)
  const track = useRef(null), stage = useRef(null), box = useRef(null), host = useRef(null), focus = useRef(null)
  const lines = useRef([])
  const crumble = useRef(0) // the hint scrolling a little
  const [up, setUp] = useState(false)

  const shown = useRef(0)
  const still = calm || lost

  const report = useCallback((q) => {
    lines.current.forEach((el, i) => {
      const x = clamp((q - SPANS[i][0]) / SPANS[i][1]).toFixed(3)
      if (el && el.dataset.x !== x) { el.dataset.x = x; el.style.transform = `scaleX(${x})` }
    })
    const now = q < SPANS[1][0] ? 0 : q < SPANS[2][0] ? 1 : 2
    if (now !== shown.current) { shown.current = now; setActive(now) }
  }, [])

  useEffect(() => {
    if (still) return
    let scene, gone = false, pinned = false, onScreen = false

    // If the hero is taller than the window, let it scroll to its end first.
    const measure = () => {
      if (!stage.current) return
      stage.current.style.setProperty('--dis-top', `${Math.min(0, window.innerHeight - stage.current.offsetHeight)}px`)
      pinned = getComputedStyle(stage.current).position === 'sticky'
      scene?.layout()
    }
    const readScroll = () => {
      if (pinned) {
        const t = track.current.getBoundingClientRect()
        const top = Math.min(0, window.innerHeight - stage.current.offsetHeight)
        return clamp((top - t.top) / (t.height - stage.current.offsetHeight || 1))
      }
      // Unpinned: runs while the scene block crosses the screen.
      const b = box.current.getBoundingClientRect()
      const at = b.top + window.scrollY, vh = window.innerHeight
      const from = Math.max(0, at + b.height - vh * 0.98), to = Math.max(from + 300, at + b.height * 0.5 - vh * 0.26)
      return clamp((window.scrollY - from) / (to - from))
    }
    const wake = () => scene?.setRunning(onScreen && !document.hidden)
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; wake() }, { rootMargin: '80px' })
    const ro = new ResizeObserver(measure)
    measure()
    io.observe(host.current); ro.observe(stage.current); ro.observe(focus.current)
    window.addEventListener('resize', measure)
    document.addEventListener('visibilitychange', wake)

    // The grains are built in a worker, so that can begin at once.
    const high = getTier() === 'high'
    const small = window.innerWidth < 1024
    const count = small ? 36000 : high ? 84000 : 46000
    const ready = Promise.all([loadGrains(count), loadScene()])
    ready.catch(() => {})
    const start = () => {
      ready
        .then(([grains, m]) => {
          if (gone) return
          scene = m.default({
            host: host.current, focus: focus.current, grains, dprCap: high ? 2 : 1.5,
            readScroll: () => clamp(readScroll() + crumble.current), isWide: () => pinned, onProgress: report, onGathered: () => setUp(true), onLost: () => setLost(true),
          })
          wake()
        })
        .catch(() => !gone && setLost(true))
    }
    // Text paints first; the scene follows in the next task.
    const cancel = afterPaint(start)

    return () => {
      gone = true
      cancel()
      io.disconnect(); ro.disconnect()
      window.removeEventListener('resize', measure)
      document.removeEventListener('visibilitychange', wake)
      scene?.dispose()
    }
  }, [still, report])

  return (
    <section ref={track} className={calm ? undefined : 'dis-live'}>
      <div ref={stage} className="dis-stage">
        <div className="dis-top mx-auto w-full max-w-container px-6 pt-28 sm:pt-32">
          <div className="dis-text relative z-10 min-w-0">{children}</div>
          <div ref={box} className="dis-scene min-w-0">
            <div ref={host} className="dis-canvas" aria-hidden>{still && !lost && <Still />}</div>
            <div ref={focus} className="dis-focus" aria-hidden>{lost && <Still />}</div>
            {!still && (
              <div className="dis-hint">
                <GestureHint
                  id="science-dust" of={box} steps={['scroll']} over bare className="!bottom-0"
                  say="Scroll to turn the Moon to dust and see it gather into Saturn, then a space station."
                  ready={up}
                  act={(_, x, y) => { crumble.current = y * 0.14 }}
                />
              </div>
            )}
          </div>
        </div>
        <div className="relative z-10 mx-auto w-full max-w-container px-6 pb-8 pt-6">
          <ul className="grid grid-cols-3 gap-3 sm:gap-5">
            {notes.map((n, i) => (
              <li key={n.name} className="dis-note min-w-0" data-on={!still && active === i}>
                <span ref={(el) => { lines.current[i] = el }} className="dis-line" aria-hidden />
                <Link to={n.to} className="group block min-h-[44px] pt-2.5">
                  <span className="dis-name block text-sm font-semibold text-ink-2 transition-colors group-hover:text-accent">{n.name}</span>
                  <span className="mt-0.5 block text-caption leading-snug text-ink-3 break-words">{n.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative z-10">{dock}</div>
      </div>
    </section>
  )
}

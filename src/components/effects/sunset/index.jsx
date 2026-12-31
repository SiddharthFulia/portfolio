// Sunset: a sky behind a whole page. Scrolling down makes it evening, then
// night with stars; scrolling back up brings the day back. After sunset the
// page itself, its cards and its text change to the dark theme, unless the
// visitor presses a theme button there: then it stays as chosen until the day.
//
//   <div className='relative'>          the page, taller than the window
//     <SunsetSky sunset={ref} />        ref: the part during which the sun sets
//     ...
//
// Only the scroll position counts, so a jump lands in the right hour at once.
// Reduced motion, slow devices and missing WebGL get still pictures of it.
import { useEffect, useRef, useState } from 'react'
import { hasWebGL } from '../../WebGLBoundary'
import { chosenTheme, holdTheme } from '../../../hooks/useTheme'
import { getTier } from '../../../lib/perfTier'
import { afterPaint } from '../afterPaint'
import day from './stills/day.webp'
import red from './stills/red.webp'
import dusk from './stills/dusk.webp'
import night from './stills/night.webp'
import dayTall from './stills/day-tall.webp'
import redTall from './stills/red-tall.webp'
import duskTall from './stills/dusk-tall.webp'
import nightTall from './stills/night-tall.webp'
import './sunset.css'

const REDUCE = '(prefers-reduced-motion: reduce)'
const DARK_FROM = 0.565 // the page changes to its night colours here
const SLOW_MS = 24
const loadSky = () => import('./skyGL')

const clamp = (v) => Math.min(1, Math.max(0, v))

function useCalm() {
  const [reduce, setReduce] = useState(() => matchMedia(REDUCE).matches)
  const [weak, setWeak] = useState(() => getTier() === 'low' || !hasWebGL())
  useEffect(() => {
    const mq = matchMedia(REDUCE), on = () => setReduce(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return [reduce || weak, setWeak]
}

// Moments of the evening against the scroll position, as [scrollY, moment] pairs.
function timetable(page, sunset) {
  const vh = window.innerHeight, end = Math.max(vh, page.offsetHeight - vh)
  const top = sunset.getBoundingClientRect().top - page.getBoundingClientRect().top, tall = sunset.offsetHeight
  return [[0, 0], [top - vh * 0.9, 0.4], [top + tall / 2 - vh / 2, 0.5], [top + tall - vh * 0.2, 0.6], [Math.max(top + tall + vh, end - vh * 0.8), 1]]
}
function momentAt(table, y) {
  const i = Math.max(1, table.findIndex(([at]) => at > y)), [y0, a] = table[i - 1], [y1, b] = table[i]
  return y >= table[table.length - 1][0] ? 1 : a + (b - a) * clamp((y - y0) / (y1 - y0))
}

// Pictures from bottom to top: wide, upright, the theme they belong to, and
// between which moments they fade in. The first of a theme is simply there.
const STILLS = [[day, dayTall, 'light'], [red, redTall, 'light', 0.08, 0.42], [dusk, duskTall, 'dark'], [night, nightTall, null, 0.52, 0.78]]

export default function SunsetSky({ sunset }) {
  const [calm, setWeak] = useCalm()
  useState(() => { if (!calm) loadSky().catch(() => {}) }) // on its way while the page renders
  const box = useRef(null), canvas = useRef(null), stills = useRef([])
  const now = useRef({ at: 0, theme: 'dark' })

  // Which moment it is. Shared by both versions.
  useEffect(() => {
    const page = box.current.parentElement
    let table = timetable(page, sunset.current)
    const update = () => {
      const at = momentAt(table, window.scrollY), theme = chosenTheme()
      now.current = { at, theme }
      holdTheme(at >= DARK_FROM ? 'dark' : null)
      document.documentElement.classList.toggle('is-night', at >= DARK_FROM)
      stills.current.forEach((img, i) => {
        if (!img) return
        const [, , only, from, to] = STILLS[i]
        img.style.opacity = only && only !== theme ? 0 : to ? clamp((at - from) / (to - from)) : 1
      })
    }
    const measure = () => { table = timetable(page, sunset.current); update() }
    const size = new ResizeObserver(measure)
    size.observe(page)
    document.documentElement.classList.add('has-sunset')
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', measure)
    window.addEventListener('themechange', update)
    return () => {
      size.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', measure)
      window.removeEventListener('themechange', update)
      holdTheme(null)
      document.documentElement.classList.remove('has-sunset', 'is-night')
    }
  }, [sunset, calm])

  useEffect(() => {
    if (calm) return undefined
    const el = canvas.current, stage = el.parentElement
    let sky, gone = false, onScreen = true, raf = 0, last = 0, drawn = '', shownAt = 0, slow = 0, quality = getTier() === 'high' ? 1.5 : 1

    const resize = () => sky?.resize(stage.offsetWidth, stage.offsetHeight, Math.min(window.devicePixelRatio || 1, quality))
    const frame = (t) => {
      raf = requestAnimationFrame(frame)
      if (last && t - last < 250) slow = Math.max(0, slow + (t - last > SLOW_MS ? 1 : -1))
      last = t
      const { at, theme } = now.current, key = `${at}${theme}`
      // Standing still, only the water and the stars move: every other frame will do.
      if (key === drawn && t - shownAt < 30) return
      drawn = key
      shownAt = t
      sky.draw(theme, at, t / 1000)
      if (slow > 80) {
        slow = 0
        quality *= 0.7
        if (quality < 0.6) setWeak(true); else resize()
      }
    }
    const wake = () => {
      cancelAnimationFrame(raf)
      last = 0
      if (sky && onScreen && !document.hidden) raf = requestAnimationFrame(frame)
    }
    const seen = new IntersectionObserver((entries) => { onScreen = entries.at(-1).isIntersecting; wake() })
    const size = new ResizeObserver(() => { resize(); drawn = '' })
    const lost = (e) => { e.preventDefault(); setWeak(true) }
    const cancel = afterPaint(async () => {
      const { createSky } = await loadSky()
      const made = gone ? null : await createSky(el, () => gone)
      if (gone) { made?.destroy(); return }
      if (!made) { setWeak(true); return }
      sky = made
      resize()
      size.observe(stage)
      seen.observe(stage)
      wake()
      el.dataset.on = ''
    })
    document.addEventListener('visibilitychange', wake)
    el.addEventListener('webglcontextlost', lost)
    return () => {
      gone = true
      cancel()
      cancelAnimationFrame(raf)
      size.disconnect()
      seen.disconnect()
      document.removeEventListener('visibilitychange', wake)
      el.removeEventListener('webglcontextlost', lost)
      sky?.destroy()
    }
  }, [calm, setWeak])

  return (
    <div ref={box} aria-hidden className='sunset'>
      <div className='sunset-stage'>
        {calm
          ? STILLS.map(([wide, tall], i) => (
            <picture key={wide}>
              <source media='(max-aspect-ratio: 1/1)' srcSet={tall} />
              <img ref={(img) => { stills.current[i] = img }} src={wide} alt='' className='sunset-still' />
            </picture>
          ))
          : <canvas ref={canvas} className='sunset-canvas' />}
      </div>
    </div>
  )
}

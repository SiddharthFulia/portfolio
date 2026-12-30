// "How it is played": a short film of a real round, with the keys, the mouse or
// the finger drawn over it, and what to do in two to four lines.
//
//   {hasFilm(slug) && <HowItPlays slug={slug} />}
//
// The films are recorded by scripts/capture-media.mjs with HOW=1 (the entry `how`
// of a game in scripts/media-games.mjs) into public/media/how: <slug>.webm, .webp
// and .json, { seconds, lines: [[second, words, words for a finger]],
// keys: { ArrowLeft: [[from, to], …] }, hand: [[second, x, y], …], down: [[from, to], …] }.
// Nothing is loaded before this is on the page.
import { useEffect, useRef, useState } from 'react'
import { MousePointer2, Pause, Play } from 'lucide-react'
import { Button } from '../../ui'
import { FILMS } from './films'
import './how.css'

export const hasFilm = (slug) => FILMS.has(slug)

const NAMES = { ArrowLeft: '←', ArrowUp: '↑', ArrowDown: '↓', ArrowRight: '→', ShiftLeft: 'Shift', Equal: '+', Minus: '−' }
const ORDER = Object.keys(NAMES)
const nameOf = (code) => NAMES[code] ?? code.replace(/^(Key|Digit)/, '')
const within = (spans, t) => Boolean(spans?.some(([from, to]) => t >= from && t < to))
const quiet = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(navigator.connection?.saveData)

/** Where the hand is at second t, as shares of the picture. */
function handAt(way, t) {
  const next = way.findIndex(([at]) => at > t)
  if (next < 1) return way[next === 0 ? 0 : way.length - 1]
  const [a, x, y] = way[next - 1], [b, x2, y2] = way[next], u = (t - a) / (b - a)
  return [t, x + (x2 - x) * u, y + (y2 - y) * u]
}

export default function HowItPlays({ slug }) {
  const [film, setFilm] = useState(null)
  const [on, setOn] = useState(false)
  const [line, setLine] = useState(0)
  const video = useRef(null), keys = useRef(null), hand = useRef(null), bar = useRef(null)
  const base = `/media/how/${slug}`

  useEffect(() => {
    let gone = false
    fetch(`${base}.json`).then((r) => (r.ok ? r.json() : null)).then((f) => { if (!gone) setFilm(f) }).catch(() => {})
    return () => { gone = true }
  }, [base])

  useEffect(() => { if (film && !quiet()) video.current?.play().catch(() => {}) }, [film])

  // What is drawn over the film follows its clock, without React.
  useEffect(() => {
    if (!film) return undefined
    let frame = 0
    const show = () => {
      const v = video.current
      if (!v) return
      const t = v.currentTime
      for (const key of keys.current?.children ?? []) key.toggleAttribute('data-down', within(film.keys[key.dataset.key], t))
      if (hand.current) {
        const [, x, y] = handAt(film.hand, t)
        hand.current.style.left = `${x * 100}%`
        hand.current.style.top = `${y * 100}%`
        hand.current.toggleAttribute('data-down', within(film.down, t))
      }
      bar.current.style.transform = `scaleX(${Math.min(1, t / film.seconds)})`
      setLine(film.lines.findLastIndex(([at]) => at <= t + 0.05))
      frame = v.paused ? 0 : requestAnimationFrame(show)
    }
    const v = video.current, wake = () => { cancelAnimationFrame(frame); show() }
    show()
    for (const what of ['play', 'pause', 'seeked']) v.addEventListener(what, wake)
    return () => { cancelAnimationFrame(frame); for (const what of ['play', 'pause', 'seeked']) v.removeEventListener(what, wake) }
  }, [film])

  if (!film) return <div className="how" aria-hidden="true"><div className="how-film" /></div>
  const used = Object.keys(film.keys).sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99))
  const toggle = () => { const v = video.current; if (v.paused) v.play().catch(() => {}); else v.pause() }
  const from = (at) => { const v = video.current; v.currentTime = at; v.play().catch(() => {}) }

  return (
    <div className="how">
      <div className="how-film">
        <video
          ref={video} src={`${base}.webm`} poster={`${base}.webp`} muted loop playsInline preload={quiet() ? 'none' : 'auto'} aria-hidden="true"
          onPlay={() => setOn(true)} onPause={() => setOn(false)}
        />
        {film.hand.length > 0 && <span ref={hand} className="how-hand" aria-hidden="true"><MousePointer2 size={22} /></span>}
        {used.length > 0 && <div ref={keys} className="how-keys" aria-hidden="true">{used.map((code) => <kbd key={code} data-key={code}>{nameOf(code)}</kbd>)}</div>}
        <Button variant="bare" className="how-play" data-on={on || undefined} aria-label={on ? 'Pause the film' : 'Play the film'} onClick={toggle}>
          {on ? <Pause size={18} aria-hidden /> : <Play size={26} aria-hidden />}
        </Button>
        <i ref={bar} className="how-bar" />
      </div>
      <ol className="how-lines">
        {film.lines.map(([at, words, touch], i) => (
          <li key={at} data-now={i === line || undefined}>
            <Button variant="bare" onClick={() => from(at)}>
              <span className="how-n" aria-hidden="true">{i + 1}</span>
              {touch ? <span><span className="for-keys">{words}</span><span className="for-touch">{touch}</span></span> : <span>{words}</span>}
            </Button>
          </li>
        ))}
      </ol>
    </div>
  )
}

// Goes through the steps of an approach or of a question.
//
//   const player = usePlayer(frames, { auto: true, of: way.id })   with another `of` it plays by itself once more
//   <div ref={player.place}>   what has to be in view for it to play
//
// It plays once by itself when it comes into view, unless the visitor wants less
// motion or has already pressed something. It waits while it is off screen or the
// tab is hidden. Keys go to the player that fills most of the screen.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { still } from '../../components/redesign/motion'

const all = new Set()
const seen = (el) => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) }

// Does what has the focus need this key itself?
function busy(el, e) {
  if (!el || el === document.body) return false
  if (el.isContentEditable || /^(TEXTAREA|SELECT|INPUT)$/.test(el.tagName) || el.getAttribute('role') === 'textbox') return true
  if (e.key === ' ') return /^(BUTTON|SUMMARY|A)$/.test(el.tagName) && el.matches(':focus-visible')
  return /^(slider|radio|tab)$/.test(el.getAttribute('role') ?? '')
}
const onKey = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || busy(document.activeElement, e)) return
  const [player] = [...all].filter((p) => p.el).map((p) => [p, seen(p.el)]).filter(([, px]) => px > 120).sort((a, b) => b[1] - a[1])[0] ?? []
  const act = player && { ' ': player.toggle, ArrowLeft: () => player.go(-1), ArrowRight: () => player.go(1), r: player.restart, R: player.restart }[e.key]
  if (!act) return
  e.preventDefault()
  act()
}

export const pauseOf = (say) => 600 + 28 * say.length

export function usePlayer(frames, { auto = false, of } = {}) {
  const [at, setAt] = useState({ frames, i: 0 })
  const i = at.frames === frames ? Math.min(at.i, frames.length - 1) : 0
  const [playing, setPlaying] = useState(false)
  const [touched, setTouched] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [near, setNear] = useState(false)
  const [awake, setAwake] = useState(true)
  const last = frames.length - 1

  const seek = useCallback((n) => { setTouched(true); setPlaying(false); setAt({ frames, i: Math.max(0, Math.min(last, n)) }) }, [frames, last])
  const go = useCallback((by) => seek(i + by), [seek, i])
  const restart = useCallback(() => { setTouched(true); setAt({ frames, i: 0 }); setPlaying(!still()) }, [frames])
  const toggle = useCallback(() => {
    setTouched(true)
    if (!playing && i === last) setAt({ frames, i: 0 })
    setPlaying(!playing)
  }, [playing, i, last, frames])

  const me = useRef({ el: null }).current
  Object.assign(me, { toggle, go, restart })
  const place = useCallback((el) => {
    me.see?.disconnect()
    me.el = el
    if (!el) return
    // On a slow device several messages come together, the oldest first.
    me.see = new IntersectionObserver((news) => setNear(news.at(-1).isIntersecting), { rootMargin: '-22% 0px -22% 0px' })
    me.see.observe(el)
  }, [me])
  useEffect(() => {
    if (!all.size) window.addEventListener('keydown', onKey)
    all.add(me)
    return () => { all.delete(me); if (!all.size) window.removeEventListener('keydown', onKey) }
  }, [me])
  useEffect(() => {
    const see = () => setAwake(!document.hidden)
    document.addEventListener('visibilitychange', see)
    return () => document.removeEventListener('visibilitychange', see)
  }, [])

  const started = useRef(false), shown = useRef(of)
  useEffect(() => {
    if (shown.current === of) return
    shown.current = of; started.current = false
    setTouched(false); setPlaying(false)
  }, [of])
  useEffect(() => {
    if (!auto || !near || touched || started.current || still()) return undefined
    const t = setTimeout(() => { started.current = true; setPlaying(true) }, 700)
    return () => clearTimeout(t)
  }, [auto, near, touched, of])

  useEffect(() => {
    if (!playing || !near || !awake) return undefined
    if (i >= last) { setPlaying(false); return undefined }
    const t = setTimeout(() => setAt({ frames, i: i + 1 }), pauseOf(frames[i].say) / speed)
    return () => clearTimeout(t)
  }, [playing, near, awake, i, last, frames, speed])

  return useMemo(() => ({ frames, i, frame: frames[i], last, playing, touched, speed, setSpeed, seek, go, restart, toggle, place }), [frames, i, last, playing, touched, speed, seek, go, restart, toggle, place])
}

// Back to the home page returns to where it was left, and a link to
// "/#workbench" opens at that section.
//
// The place is kept as "this section, this far down", not as a page height:
// sections that have not been on screen yet only have an estimated height.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { deferred, layOut } from './earlyLayout'

const STORE = 'sid-home-place'
const HOLD_MS = 1500 // how long a returned page is kept in place while it fills up

const read = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) || [] } catch { return [] } }
const write = (key, place) => {
  try { sessionStorage.setItem(STORE, JSON.stringify([...read().filter(([k]) => k !== key), [key, place]].slice(-20))) } catch { /* private mode */ }
}
const sections = () => [...document.querySelectorAll('#below > :not([aria-hidden])')]

const placeNow = () => {
  let at = -1, down = window.scrollY
  sections().forEach((el, i) => {
    const { top } = el.getBoundingClientRect()
    if (top <= 1) { at = i; down = -top }
  })
  return [at, Math.round(down)]
}

// Opening the page by hand is no return, even in a tab that has seen it before.
let went = false
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { went = true }, true)
const returning = () => went || performance.getEntriesByType('navigation')[0]?.type !== 'navigate'

export default function useReturnPlace(lenis) {
  const { key, hash } = useLocation()
  const kind = useNavigationType()
  const keyRef = useRef(key)
  keyRef.current = key
  const lenisRef = useRef(lenis)
  lenisRef.current = lenis

  useLayoutEffect(() => {
    const saved = kind === 'POP' && returning() && read().find(([k]) => k === key)?.[1]
    let target = null, placed = true
    const moveTo = (y) => { lenisRef.current?.reset(); window.scrollTo({ top: y, behavior: 'instant' }) }
    if (saved) {
      const [at, down] = saved
      target = () => { const el = sections()[at]; moveTo(el ? el.getBoundingClientRect().top + window.scrollY + down : down) }
    } else if (hash) {
      target = () => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'instant' })
    }

    const leave = () => { if (placed) write(keyRef.current, placeNow()) }
    window.addEventListener('pagehide', leave)
    let stop = () => {}
    if (target) {
      // After every other section has done its own layout, still before the first paint.
      layOut(deferred())
      placed = false
      let over = false
      const place = () => { if (!over) { target(); placed = true } }
      queueMicrotask(place)
      const sizes = new ResizeObserver(place)
      const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown']
      stop = () => { over = true; sizes.disconnect(); clearTimeout(timer); inputs.forEach((t) => window.removeEventListener(t, stop, true)) }
      const timer = setTimeout(stop, HOLD_MS)
      sizes.observe(document.getElementById('below'))
      inputs.forEach((t) => window.addEventListener(t, stop, { capture: true, passive: true }))
    }
    return () => { stop(); window.removeEventListener('pagehide', leave); leave() }
    // Once per visit to the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Lenis measures a new page a quarter of a second late. Until then the end of
  // the old page is its limit, and turning the wheel right after Back would pull
  // the page up to there.
  useEffect(() => { lenis?.resize() }, [lenis])

  // A router link to "/#section" while already on the page. (A plain "#section"
  // link is followed by the browser itself.)
  useEffect(() => {
    if (kind !== 'POP' && hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [kind, hash, key])
}

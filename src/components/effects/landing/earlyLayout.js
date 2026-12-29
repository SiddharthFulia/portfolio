// The long sections of the home page skip their layout until they come near
// (cv-auto in tokens.css), and until then their height is a guess. Scrolling up
// into one that turns out 300 px shorter would make the page jump, because the
// browser can't correct that while smooth scrolling moves the page. It would
// also cost a slow phone over 100 ms in the middle of the film. So each of them
// is laid out once beforehand; the browser remembers the height.
import { useEffect } from 'react'

const QUIET = 2500 // the landing is over by then

export const deferred = () => [...document.querySelectorAll('#below [class*="cv-auto"]')]

export const layOut = (sections, done) => {
  sections.forEach((el) => { el.style.contentVisibility = 'visible' })
  requestAnimationFrame(() => requestAnimationFrame(() => {
    sections.forEach((el) => { el.style.contentVisibility = '' })
    done?.()
  }))
}

// One section at a time, in idle moments while the page stands still. Or all of
// them at once when the page jumps (End, the scrollbar, a link).
export default function useEarlyLayout() {
  useEffect(() => {
    const left = deferred()
    let timer = 0, over = false, y = window.scrollY, still = y
    const soon = (ms) => { timer = setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(next, { timeout: 500 }) : next()), ms) }
    const stop = () => { over = true; clearTimeout(timer); window.removeEventListener('scroll', onScroll) }
    const next = () => {
      if (over) return
      if (!left.length) { stop(); return }
      if (window.scrollY !== still) { still = window.scrollY; soon(200); return }
      layOut([left.shift()], () => { if (!over) soon(0) })
    }
    const onScroll = () => {
      const far = Math.abs(window.scrollY - y) > window.innerHeight
      y = window.scrollY
      if (far) { stop(); layOut(left) }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    soon(QUIET)
    return stop
  }, [])
}

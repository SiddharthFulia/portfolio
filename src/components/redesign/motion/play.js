// The base of the shared motion set. Everything runs on the Web Animations API
// with three guarantees:
//   - the element's own styles are always the END state. Animations only bring
//     a starting point, so a page left halfway, a cancelled animation or a
//     script that never runs shows the finished content;
//   - reduced motion and the low device tier get that end state at once;
//   - a second run on the same element replaces the first.
export const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'
export const SPRING = 'cubic-bezier(0.34, 1.4, 0.64, 1)'

let reduceQuery
export function still() {
  if (typeof window === 'undefined' || !Element.prototype.animate) return true
  reduceQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)')
  return reduceQuery.matches || document.documentElement.dataset.tier === 'low'
}

const running = new WeakMap() // element -> { [id]: Animation }

export function stop(el, id = 'mo') {
  running.get(el)?.[id]?.cancel()
}

/** play(el, frames, { duration, delay, easing, id }) returns the Animation, or null when nothing should move. */
export function play(el, frames, { id = 'mo', duration = 420, delay = 0, easing = EASE, ...rest } = {}) {
  if (!el || still()) return null
  stop(el, id)
  const run = el.animate(frames, { duration, delay, easing, fill: 'backwards', ...rest })
  const own = running.get(el) || {}
  own[id] = run
  running.set(el, own)
  const clear = () => { if (own[id] === run) delete own[id] }
  run.onfinish = clear
  run.oncancel = clear
  return run
}

export const inView = (r, slack = 0) =>
  r.width > 0 && r.bottom > -slack && r.top < window.innerHeight + slack && r.right > 0 && r.left < window.innerWidth

/* ── Elements below the fold ─────────────────────────────────────────
   They are never hidden while they wait. When one reaches the bottom edge it
   comes up from below the edge, so there is no blink; one that is already well
   inside the screen (a jump, a fast flick) is left alone. */
let edge
const waiting = new WeakMap()

export function whenReached(el, fn) {
  if (!el || still() || typeof IntersectionObserver === 'undefined') return () => {}
  edge ??= new IntersectionObserver((entries) => {
    let n = 0
    for (const e of entries) {
      if (!e.isIntersecting) continue
      const go = waiting.get(e.target)
      waiting.delete(e.target)
      edge.unobserve(e.target)
      if (go && e.boundingClientRect.top > window.innerHeight * 0.62) go(n++)
    }
  })
  waiting.set(el, fn)
  edge.observe(el)
  return () => forget(el)
}

export function forget(el) {
  if (waiting.delete(el)) edge.unobserve(el)
}

/** Calls fn now when the element is on screen, or when it is reached by scrolling. */
export function onScreen(el, fn) {
  if (!el || still()) return () => {}
  if (inView(el.getBoundingClientRect())) { fn(0, true); return () => {} }
  return whenReached(el, (n) => fn(n, false))
}

/* ── What the visitor clicked last ───────────────────────────────────
   Kept by installMotion(). Lets a detail view open from the picture that was
   clicked, and lets cards be dealt from the button that asked for them. */
export const lastClick = { at: 0, x: 0, y: 0, picture: null }
export const clickedJustNow = (ms = 1600) => performance.now() - lastClick.at < ms

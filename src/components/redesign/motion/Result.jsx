// A result that is revealed instead of swapped in. Wraps one element and adds
// no markup.
//
//   <Result on={url} how="scan"><img …/></Result>
//     scan     a line of light passes and uncovers the picture
//     focus    a photo comes into focus, also when it was already partly loaded
//     develop  comes up in its frame
//     after    wiped over the old version (data-before) from left to right
//     plot     a chart is drawn from its left edge
//     snap     a sticker that is slapped down
//     pass     only the line of light, over something that was analysed
//     letterbox  a film: the black bars draw apart
//     iris, silhouette  see below
//     shutter  a live camera: six blades turn away from the middle
//     lines    paragraphs, rows or list items follow each other
//     open     a panel unrolls from its top edge
//     side     content comes from the side of the tab that was chosen (`on` is its index)
//   Runs on arrival when `on` is set, and again whenever `on` changes.
//   `quiet`: not on arrival, only on changes.
import { Children, cloneElement, useCallback, useLayoutEffect, useRef } from 'react'
import { onScreen, play, still, stop } from './play'

function useHost(children) {
  const host = useRef(null)
  const child = Children.only(children)
  const inner = child.ref
  const set = useCallback((el) => {
    host.current = el
    if (typeof inner === 'function') inner(el)
    else if (inner) inner.current = el
  }, [inner])
  return [host, cloneElement(child, { ref: set })]
}

/* Pictures are uncovered once there is something to see. */
function whenLoaded(el, fn) {
  const pic = el.tagName === 'IMG' ? el : null
  if (!pic || (pic.complete && pic.naturalWidth)) { fn(); return () => {} }
  // Shown as it is until then: a slow line still gets its picture row by row.
  pic.addEventListener('load', fn, { once: true })
  return () => pic.removeEventListener('load', fn)
}

function lightLine(el, duration) {
  const parent = el.offsetParent
  if (!parent || !el.parentElement) return
  const line = document.createElement('span')
  line.setAttribute('aria-hidden', 'true')
  line.setAttribute('data-mo-ghost', '')
  line.className = 'mo-light'
  line.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px`
  el.parentElement.append(line)
  const run = line.animate([{ translate: '0 0', opacity: 1 }, { opacity: 1, offset: 0.85 }, { translate: `0 ${el.offsetHeight}px`, opacity: 0 }], { duration, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' })
  run.onfinish = () => line.remove()
  run.oncancel = () => line.remove()
}

export const REVEAL = {
  scan(el) {
    play(el, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 560, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' })
    lightLine(el, 560)
  },
  // The new version is wiped over the old one (data-before: its picture).
  after(el) {
    play(el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 600, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' })
    if (!el.offsetParent || !el.parentElement) return
    const box = `left:${el.offsetLeft}px;top:${el.offsetTop}px;height:${el.offsetHeight}px`
    const add = (part, className, css) => {
      part.setAttribute('aria-hidden', 'true')
      part.setAttribute('data-mo-ghost', '')
      part.className = className
      part.style.cssText = `position:absolute;pointer-events:none;${box};${css}`
      return part
    }
    const edge = add(document.createElement('span'), 'mo-edge', '')
    let old = null
    if (el.dataset.before) {
      old = add(document.createElement('img'), el.className, `width:${el.offsetWidth}px;object-fit:contain`)
      old.src = el.dataset.before
      el.before(old) // painted below: the wipe makes the new one a layer above it
    }
    el.after(edge)
    const run = edge.animate([{ translate: '0 0', opacity: 1 }, { opacity: 1, offset: 0.85 }, { translate: `${el.offsetWidth}px 0`, opacity: 0 }], { duration: 600, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' })
    const away = () => { edge.remove(); old?.remove() }
    run.onfinish = away
    run.oncancel = away
  },
  plot(el) {
    play(el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 600, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' })
  },
  snap(el) {
    play(el, [{ scale: 0.8, rotate: '-6deg' }, { scale: 1.04, rotate: '1.5deg', offset: 0.6 }, { scale: 1, rotate: '0deg' }], { duration: 340, easing: 'ease-out' })
  },
  // Only the light: something was read, the picture itself stays.
  pass(el) { lightLine(el, 620) },
  focus(el) {
    play(el, [{ filter: 'blur(16px) brightness(1.25)' }, { filter: 'blur(0px) brightness(1)' }], { duration: 520, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' })
  },
  // Opens from the middle behind a ring, like a portal. --mo-hue colours it.
  // Only transforms, so it runs on while the first frame is being analysed.
  shutter(el) {
    if (!el.offsetParent || still()) return
    const r = Math.hypot(el.offsetWidth, el.offsetHeight) / 2
    const lid = document.createElement('span')
    lid.setAttribute('aria-hidden', 'true')
    lid.setAttribute('data-mo-ghost', '')
    lid.className = 'mo-shutter'
    lid.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px;--r:${r}px`
    lid.innerHTML = '<b><i></i><i></i><i></i><i></i><i></i><i></i></b>'
    el.after(lid)
    const hub = lid.firstChild
    const time = { duration: 560, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' }
    ;[...hub.children].forEach((blade, k) => {
      const turn = `rotate(${k * 60}deg)`
      blade.animate([{ transform: `${turn} translateY(0)` }, { transform: `${turn} translateY(${r}px)` }], time)
    })
    const run = hub.animate([{ transform: 'rotate(-50deg)' }, { transform: 'rotate(0deg)' }], time)
    run.onfinish = () => lid.remove()
    run.oncancel = () => lid.remove()
  },
  iris(el) {
    play(el, [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }], { duration: 560, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' })
    const box = el.parentElement
    if (!box || !el.offsetParent) return
    const ring = document.createElement('span')
    const size = Math.hypot(el.offsetWidth, el.offsetHeight)
    ring.setAttribute('aria-hidden', 'true')
    ring.setAttribute('data-mo-ghost', '')
    ring.className = 'mo-ring'
    ring.style.cssText = `width:${size}px;height:${size}px;left:${el.offsetLeft + (el.offsetWidth - size) / 2}px;top:${el.offsetTop + (el.offsetHeight - size) / 2}px`
    box.append(ring)
    const run = ring.animate([{ scale: 0.02, opacity: 1, rotate: '0deg' }, { opacity: 1, offset: 0.5 }, { scale: 1, opacity: 0, rotate: '160deg' }], { duration: 560, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' })
    run.onfinish = () => ring.remove()
    run.oncancel = () => ring.remove()
  },
  // A dark outline first, then the colours.
  silhouette(el) {
    play(el, [{ filter: 'brightness(0)', scale: 0.8 }, { filter: 'brightness(0)', scale: 1.04, offset: 0.5 }, { filter: 'brightness(1)', scale: 1 }], { duration: 600, easing: 'ease-out' })
  },
  // Two bars of black draw apart.
  letterbox(el) {
    play(el, [{ clipPath: 'inset(47% 0 47% 0)' }, { clipPath: 'inset(0% 0 0% 0)' }], { duration: 560, easing: 'cubic-bezier(0.6, 0, 0.1, 1)' })
  },
  develop(el) {
    play(el, [{ opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1 }], { duration: 480 })
  },
  lines(el) {
    let rows = [...el.children]
    while (rows.length === 1 && rows[0].children.length > 1) rows = [...rows[0].children]
    if (rows.length < 2) { play(el, [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 360 }); return }
    const step = Math.min(50, 240 / rows.length)
    rows.slice(0, 40).forEach((row, i) => play(row, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 340, delay: i * step }))
  },
  open(el) {
    play(el, [{ opacity: 0, clipPath: 'inset(0 0 100% 0 round 12px)', translate: '0 -8px' }, { opacity: 1, clipPath: 'inset(0 0 0% 0 round 12px)', translate: '0 0' }], { duration: 380 })
  },
  side(el, on, before) {
    const dir = before == null || on === before ? 0 : on > before ? 1 : -1
    play(el, [{ opacity: 0, translate: `${dir * 28}px 0` }, { opacity: 1, translate: '0 0' }], { duration: 300 })
  },
}

export default function Result({ on, how = 'develop', quiet = false, children }) {
  const [host, child] = useHost(children)
  const before = useRef(undefined)
  useLayoutEffect(() => () => { before.current = undefined }, [])
  useLayoutEffect(() => {
    const el = host.current
    const was = before.current
    before.current = on
    if (!el || on == null || on === false || on === '' || still()) return undefined
    if (was === undefined && quiet) return undefined
    const show = () => REVEAL[how](el, on, was)
    let undoLoad = () => {}
    const undoSeen = onScreen(el, () => { undoLoad = whenLoaded(el, show) })
    return () => { undoSeen(); undoLoad() }
  }, [on, how, quiet, host])
  return child
}

/* Moves `el` so that its picture (`part`, or all of it) covers the picture that
   was clicked, cut to the same shape, and lets it grow into its own place. */
export function flyFrom(el, from, { part, duration = 480 } = {}) {
  stop(el) // measure it where it belongs
  const to = el.getBoundingClientRect()
  let pic = part ? part.getBoundingClientRect() : to
  if (!to.width || !to.height) return
  if (!pic.width || pic.height < 20) pic = to
  const k = Math.max(from.rect.width / pic.width, from.rect.height / pic.height)
  const w = from.rect.width / k
  const h = from.rect.height / k
  const cx = pic.left + pic.width / 2
  const cy = pic.top + pic.height / 2
  const cut = [cy - h / 2 - to.top, to.right - cx - w / 2, to.bottom - cy - h / 2, cx - w / 2 - to.left]
  const midX = to.left + to.width / 2
  const midY = to.top + to.height / 2
  const dx = from.rect.left + from.rect.width / 2 - midX - k * (cx - midX)
  const dy = from.rect.top + from.rect.height / 2 - midY - k * (cy - midY)
  const end = getComputedStyle(el).borderRadius.split(' ')[0] || '0px'
  play(el, [
    { translate: `${dx}px ${dy}px`, scale: k, clipPath: `inset(${cut.map((c) => `${c}px`).join(' ')} round ${(parseFloat(from.radius) || 0) / k}px)` },
    { translate: '0 0', scale: 1, clipPath: `inset(0px 0px 0px 0px round ${end})` },
  ], { duration, easing: 'cubic-bezier(0.3, 0.1, 0.1, 1)' })
}

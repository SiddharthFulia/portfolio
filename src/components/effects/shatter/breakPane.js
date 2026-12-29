// Breaks what is on screen, changes the page behind it and lets the pieces fall.
//
// Everything that moves is a transform or an opacity, handed to the browser once:
// the fall stays smooth while the next page is still starting up.
//
// Making the pieces takes a few frames. A mouse is pressed long before it clicks,
// so they are made on the press, unseen, and the click only has to let them go.
import { still } from '../../redesign/motion'
import { centre, crackPane } from './cracks'
import { copyPage } from './copyPage'
import './shatter.css'

const CRACK = 120   // ms until the last crack is there
const HOLD = 30     // a moment to see the broken pane
const GRAVITY = 6400 // px per second squared
// Reading the page may take this long, and all of it about four times as long. Beyond that the page changes the usual way.
const MS_ON_PRESS = 24
const MS_ON_CLICK = 14
const FRESH = 700 // ms a pane made on the press stays good
const STEPS = 12

const rand = (a, b) => a + Math.random() * (b - a)
const pick = () => (Math.random() < 0.5 ? -1 : 1)
const px = (v) => `${v.toFixed(1)}px`

let failed = 0     // twice too slow, and this visit goes without
let pane = null    // made on the press, waiting for its click
let falling = null // the layer on screen, at most one

/** Where the glass was hit: the pointer, or the middle of the link when it was the keyboard. */
function hitPoint(from, event, w, h) {
  const r = from.getBoundingClientRect()
  const [x, y] = event.detail ? [event.clientX, event.clientY] : [r.left + r.width / 2, r.top + r.height / 2]
  const keep = (v, size) => Math.min(size * 0.96, Math.max(size * 0.04, v)) // a crack needs glass on all sides
  return [keep(x, w), keep(y, h)]
}

// The glass itself: a slant of light on its face, and its broken edges, bright on
// the sides that face up and left.
function glint(poly, w, h) {
  const [cx, cy] = centre(poly)
  // Four strokes for all edges: the thickness of the glass, a dark line, and light, strong or faint.
  let all = '', bright = '', faint = ''
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]
    const nx = q[1] - p[1], ny = p[0] - q[0]
    const outward = nx * ((p[0] + q[0]) / 2 - cx) + ny * ((p[1] + q[1]) / 2 - cy)
    const d = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`
    all += d
    if (outward * (nx + ny) < 0) bright += d; else faint += d
  })
  const stroke = (d, colour, width) => `<path d="${d}" stroke="rgb(${colour})" stroke-width="${width}"/>`
  const lines = stroke(all, '178 226 220 / 0.2', 12) + stroke(all, '10 14 22 / 0.42', 5) + stroke(faint, '255 255 255 / 0.5', 2) + stroke(bright, '255 255 255 / 0.95', 3)
  const from = rand(15, 45), turn = rand(105, 150)
  const light = `linear-gradient(${turn}deg, rgb(var(--shine) / ${rand(0.02, 0.1)}), transparent ${from}%, rgb(var(--shine) / ${rand(0.1, 0.22)}) ${from + 6}%, rgb(var(--shine) / 0.04) ${from + rand(12, 30)}%, transparent 85%)`
  return `<div class="shatter-glint" style="background:${light};clip-path:polygon(${poly.map(([x, y]) => `${px(x)} ${px(y)}`)})"><svg width="${w}" height="${h}" fill="none" stroke-linecap="round">${lines}</svg></div>`
}

function piece(page, poly, hit, reach) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1])
  const area = { l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) }
  const [w, h] = [area.r - area.l, area.b - area.t]
  const c = centre(poly)
  const local = poly.map((p) => [p[0] - area.l, p[1] - area.t])
  // A hair wider than cut, so no gap shows before the crack is there.
  const shape = local.map(([x, y]) => { const [dx, dy] = [x + area.l - c[0], y + area.t - c[1]], d = Math.hypot(dx, dy) || 1; return `${px(x + dx / d)} ${px(y + dy / d)}` })
  const box = `left:${area.l}px;top:${area.t}px;width:${w}px;height:${h}px;transform-origin:${px(c[0] - area.l)} ${px(c[1] - area.t)}`
  const [el, shade] = ['shatter-piece', 'shatter-shade'].map((name) => { const d = document.createElement('div'); d.className = name; d.style.cssText = box; return d })
  shade.innerHTML = `<div style="clip-path:polygon(${shape})"></div>`
  el.innerHTML = `<div class="shatter-page" style="clip-path:polygon(${shape})"><div style="position:absolute;left:${-area.l}px;top:${-area.t}px;width:${page.w}px;height:${page.h}px"></div></div>${glint(local, w, h)}`
  el.firstChild.firstChild.append(...page.piece(poly, area))

  /* ── its way down ── */
  const [ox, oy] = [c[0] - hit[0], c[1] - hit[1]]
  const far = Math.min(1, Math.hypot(ox, oy) / (reach * 0.6))
  const cracked = Math.min(...poly.map((p) => Math.hypot(p[0] - hit[0], p[1] - hit[1]))) / reach * CRACK + far * 45
  const drop = CRACK + HOLD + far * 130 + rand(0, 40)
  const fall = Math.sqrt((2 * (page.h - area.t + 60)) / GRAVITY)
  const push = [(ox / reach) * rand(180, 320), (oy / reach) * rand(40, 160), rand(60, 420) * (1 - far * 0.6)]
  const spin = [rand(-95, -25), rand(8, 50) * Math.sign(ox || 1), rand(6, 34) * pick()] // degrees per second, over its top edge first
  const jolt = [ox / reach * rand(3, 9), oy / reach * rand(3, 9), rand(0.15, 0.55) * pick()]
  const end = drop + fall * 1000
  const frames = [{ offset: 0, transform: 'none' }, { offset: cracked / end, transform: 'none' }]
  const at = (t) => {
    const s = t / fall
    const turn = spin.map((v, i) => (v * t * (1.2 + s)) + (i === 2 ? jolt[2] : 0))
    return `translate3d(${px(jolt[0] + push[0] * t)},${px(jolt[1] + push[1] * t + (GRAVITY * t * t) / 2)},${px(push[2] * t)}) rotateX(${turn[0].toFixed(2)}deg) rotateY(${turn[1].toFixed(2)}deg) rotateZ(${turn[2].toFixed(2)}deg)`
  }
  frames.push({ offset: Math.min(0.99, (cracked + 16) / end), transform: at(0) })
  for (let i = 0; i <= STEPS; i++) frames.push({ offset: Math.min(1, (drop + (i / STEPS) * fall * 1000) / end), transform: at((i / STEPS) * fall) })
  const run = { duration: end, fill: 'both' }
  shade.animate(frames, run)
  // The light on it comes with the crack and changes as the piece turns.
  const [on, off] = [(cracked + 20) / end, drop / end]
  el.lastChild.animate([{ offset: 0, opacity: 0 }, { offset: cracked / end, opacity: 0 }, { offset: on, opacity: rand(0.7, 0.9) }, { offset: off, opacity: 0.8 }, { offset: off + (1 - off) * rand(0.35, 0.6), opacity: 1 }, { offset: 1, opacity: 0.6 }], run)
  return { el, shade, end, fall: el.animate(frames, run) }
}

// What flies off where the glass was hit: a star of light and splinters.
function impact(hit, count) {
  const star = document.createElement('div')
  star.className = 'shatter-star'
  star.style.cssText = `left:${hit[0]}px;top:${hit[1]}px`
  const rays = Array.from({ length: 22 }, () => { const a = rand(0, Math.PI * 2), r = rand(14, 78); return `M${(Math.cos(a) * r * 0.12).toFixed(1)} ${(Math.sin(a) * r * 0.12).toFixed(1)}L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}` })
  star.innerHTML = `<svg viewBox="-80 -80 160 160" width="160" height="160"><path d="${rays.join('')}" stroke="rgb(var(--ray))" stroke-width="1.1" stroke-linecap="round"/></svg>`
  star.animate([{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.25 }, { transform: 'scale(1.06)', opacity: 0.85, offset: 0.55 }, { transform: 'scale(1.1)', opacity: 0 }], { duration: 300, fill: 'both' })

  const chips = Array.from({ length: count }, () => {
    const el = document.createElement('i')
    const size = rand(5, 18), way = rand(0, Math.PI * 2), speed = rand(120, 640)
    const tumble = `${rand(-1, 1).toFixed(1)},1,.4,`, turn = rand(500, 900)
    el.className = 'shatter-chip'
    el.style.cssText = `left:${hit[0]}px;top:${hit[1]}px;width:${size}px;height:${size * rand(0.6, 1.5)}px;clip-path:polygon(${rand(0, 50)}% 0,100% ${rand(30, 90)}%,0 100%)`
    el.animate(Array.from({ length: 9 }, (_, i) => {
      const t = (i / 8) * 0.75
      const y = Math.sin(way) * speed * t - 90 * t + GRAVITY * 0.2 * t * t
      return { transform: `translate3d(${px(Math.cos(way) * speed * t)},${px(y)},${px(speed * 0.4 * t)}) rotate3d(${tumble}${(turn * t).toFixed(0)}deg)`, opacity: i === 0 || i > 6 ? 0 : 1 }
    }), { duration: 750, fill: 'both' })
    return el
  })
  return [star, ...chips]
}

function makePane(from, event, budget) {
  if (failed > 1) return null
  let page
  try { page = copyPage(from, performance.now() + budget) } catch { failed++; return null }
  const hit = hitPoint(from, event, page.w, page.h)
  const reach = Math.hypot(page.w, page.h)
  const layer = document.createElement('div')
  layer.className = 'shatter'
  layer.dataset.shatterLayer = ''
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  layer.style.perspectiveOrigin = `${px(hit[0])} ${px(hit[1])}`
  const pieces = crackPane(page.w, page.h, hit).map((poly) => piece(page, poly, hit, reach))
  // All shadows below all pieces: they fall on the new page, not on the old one.
  layer.append(...pieces.map((p) => p.shade), ...pieces.map((p) => p.el), ...impact(hit, page.w < 700 ? 8 : 14))
  return { from, layer, scroll: window.scrollY, last: pieces.reduce((a, b) => (a.end > b.end ? a : b)).fall }
}

const discard = () => { pane?.layer?.remove(); pane = null }

function onPress(e) {
  if (e.pointerType === 'touch' || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
  const from = e.target.closest?.('[data-shatter]')
  if (!from || still()) return
  discard()
  pane = makePane(from, e, MS_ON_PRESS) ?? { from, scroll: window.scrollY }
  if (!pane.layer) return // too slow: the click does not try again
  pane.layer.style.opacity = 0.001 // drawn, but not to be seen
  document.body.append(pane.layer)
  pane.runs = pane.layer.getAnimations({ subtree: true })
  pane.runs.forEach((run) => run.pause())
  const mine = pane
  setTimeout(() => { if (pane === mine) discard() }, FRESH)
}
document.addEventListener('pointerdown', onPress, { capture: true, passive: true })

export function breakPane(from, event, go) {
  if (pane && (pane.from !== from || pane.scroll !== window.scrollY || !event.detail)) discard()
  const { layer, last, runs } = pane ?? makePane(from, event, MS_ON_CLICK) ?? {}
  pane = null
  if (!layer) return false

  document.documentElement.classList.add('vt-nav') // the new page is there at once, without its fade
  go()
  falling?.remove()
  falling = layer
  if (!runs) document.body.append(layer)
  else { layer.style.opacity = ''; runs.forEach((run) => run.play()) }
  const clear = () => {
    layer.remove()
    if (falling !== layer) return
    falling = null
    document.documentElement.classList.remove('vt-nav')
  }
  last.finished.then(clear, clear)
  return true
}

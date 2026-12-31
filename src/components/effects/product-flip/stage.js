// Runs the hero: owns the motion engine, paints each frame, listens to the
// pointer, keyboard and scroll. React only hears about it when a new game
// faces the front (onShow) and when it has landed (onSettle).
import { createFlip } from './flipEngine'
import { drawBack, drawFront, drawSpine, fontsReady } from './cartLabel'
import { CART, scaleFor } from './cart'
import { drawScenery } from './scenery'
import { mix, paletteFor } from './palettes'
import { afterPaint, breathe } from '../afterPaint'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const hasWebGL = () => {
  try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch { return false }
}
// Asked for by the hero while it renders, so it is there once the page has painted.
export const loadCartScene = () => import('./cartScene') // brings three.js with it
const GAP = 1.15 // sheets sit a little apart
const BLEED = 0.14 // and are wider than the hero, so no piece is cut mid-slide

export function createStage({ el, games, start, theme, calm, onShow, onSettle, onReady, onFail }) {
  const { root, sheets, canvas, grab, deck, deckTop, shadow, glow } = el
  const N = games.length
  const at = (n) => (((start + n) % N) + N) % N
  const game = (n) => games[at(n)]
  let scene = null, dead = false, raf = 0, last = 0, onScreen = false, shown = 0, settled = 0
  let W = 0, H = 0, top = 0, box = null, unit = 1
  const flip = createFlip({ onLand: settle })
  const s = flip.s

  function settle() { const n = Math.round(s.turn); if (n !== settled) { settled = n; onSettle(at(n)); warm(n) } }

  /* ── textures: the current label and its neighbours, uploaded early ── */
  const cache = new Map()
  const skin = (n, kind) => {
    const key = `${at(n)}:${kind}`
    let t = cache.get(key)
    if (t) cache.delete(key) // re-insert: the map doubles as an LRU list
    else t = scene.load(kind === 'front' ? drawFront(game(n), at(n) + 1) : kind === 'back' ? drawBack(game(n)) : drawSpine(game(n), at(n) + 1))
    cache.set(key, t)
    if (cache.size > 18) { const [old, tex] = cache.entries().next().value; cache.delete(old); tex.dispose() }
    return t
  }
  let idle = 0
  const queue = []
  const pump = () => { idle = 0; if (dead || !scene) return; const job = queue.shift(); if (job) { skin(...job); idle = setTimeout(pump, 50) } else if (flip.resting()) sheet(settled + 1) }
  // Only while nothing is moving; a flip never waits for the one after it.
  const warm = (n) => {
    queue.length = 0
    if (!scene) return
    for (const d of [1, -1, 2]) for (const k of ['front', 'back', 'spine']) if (!cache.has(`${at(n + d)}:${k}`)) queue.push([n + d, k])
    if (!idle) idle = setTimeout(pump, 160)
  }

  /* ── the wall ── */
  const drawn = [null, null]
  const sheet = (n) => { // even turns live on one sheet, odd on the other
    const i = ((n % 2) + 2) % 2, tag = `${n}|${theme}|${W}x${H}`
    if (drawn[i] !== tag) { drawn[i] = tag; drawScenery(sheets[i], game(n), theme, W, H, BLEED) }
    return sheets[i]
  }
  const wall = (n) => paletteFor(game(n).slug).stage[theme === 'light' ? 0 : 1]

  function paint() {
    const lo = Math.floor(s.turn), f = s.turn - lo, near = Math.round(s.turn)
    const t = smooth(0.46, 0.54, f)
    root.style.backgroundColor = mix(wall(lo), wall(lo + 1), t)
    // Overshoot only nudges the current sheet; the far one joins past a fifth of a turn.
    const other = f > 0.2 && f < 0.8 ? (near === lo ? lo + 1 : lo) : null
    const px = s.yaw * -46, py = s.pitch * -60
    const cur = sheet(near)
    cur.style.visibility = 'visible'
    cur.style.transform = `translate3d(${(near - s.turn) * W * GAP + px}px, ${py}px, 0)`
    const spare = sheets[cur === sheets[0] ? 1 : 0]
    if (other === null) spare.style.visibility = 'hidden'
    else { sheet(other); spare.style.visibility = 'visible'; spare.style.transform = `translate3d(${(other - s.turn) * W * GAP + px}px, ${py}px, 0)` }

    if (near !== shown) { shown = near; onShow(at(near)) }
    if (!scene) return
    scene.skin('front', skin(near, 'front')); scene.skin('spine', skin(near, 'spine'))
    const spin = Math.abs(s.hello)
    if (f > 0.2 && f < 0.8) scene.skin('back', skin(s.vTurn < 0 ? lo : lo + 1, 'back'))
    else if (spin > 0.1) scene.skin('back', skin(near, 'back'))
    scene.render(s, paletteFor(game(near).slug).shell)

    const up = clamp(s.lift + Math.sin(clamp(s.tumble, 0, 1) * Math.PI) * 1.2, 0, 1.6)
    const knock = `translate3d(0, ${s.kick.toFixed(2)}px, 0)`
    deck.style.transform = knock; deckTop.style.transform = knock
    shadow.style.opacity = clamp(1 - up * 0.45, 0.25, 1); shadow.style.transform = `scaleX(${1 + up * 0.12})`
    glow.style.opacity = clamp(up * 1.5, 0, 1)
  }

  function frame(now) {
    raf = 0
    if (dead || !onScreen || document.hidden) return
    flip.step(Math.min((now - (last || now - 16)) / 1000, 0.05)); last = now
    paint()
    if (flip.resting()) { settle(); last = 0 } else raf = requestAnimationFrame(frame)
  }
  const wake = () => { if (!raf && !dead && !calm && onScreen && !document.hidden) raf = requestAnimationFrame(frame) }

  function measure() {
    if (!root.offsetWidth) return // another kind of game is on show, see Codex.jsx
    const r = root.getBoundingClientRect(), d = deckTop.getBoundingClientRect(), g = grab.getBoundingClientRect()
    W = r.width; H = r.height; top = r.top + window.scrollY
    box = { x: g.left + g.width / 2 - r.left, y: g.top + g.height / 2 - r.top }
    const slot = d.bottom - r.top - (s.kick || 0)
    unit = scaleFor(d.width, slot)
    root.style.setProperty('--pf-u', `${unit}px`)
    if (scene) {
      const w = Math.min(W, Math.max(unit * 5.4, 360)), below = 44
      canvas.style.width = `${w}px`; canvas.style.height = `${slot + below}px`; canvas.style.left = `${box.x - w / 2}px`
      scene.resize(w, slot + below, unit, below)
    }
    paint(); wake()
  }

  /* ── input ── */
  const go = (dir) => {
    if (calm) { s.turn += dir; s.target = s.turn; paint(); settle(); return }
    clearTimeout(idle); idle = 0; queue.length = 0
    flip.go(dir); wake()
  }
  const move = (e) => {
    if (e.pointerType !== 'mouse' || !onScreen || !box) return
    const x = e.clientX, y = e.clientY + window.scrollY - top
    const inside = y > 0 && y < H
    flip.aim.x = inside ? clamp((x - box.x) / (W / 2), -1, 1) * 0.24 : 0
    flip.aim.y = inside ? clamp((y - box.y) / (H / 2), -1, 1) * 0.1 : 0
    wake()
  }
  let hold = null
  const down = (e) => { if (e.button) return; hold = { id: e.pointerId, x: e.clientX, t: e.timeStamp, moved: false, v: 0, lx: e.clientX, lt: e.timeStamp } }
  const drag = (e) => {
    if (!hold || e.pointerId !== hold.id) return
    const dx = e.clientX - hold.x
    if (!hold.moved) { if (Math.abs(dx) < 7) return; hold.moved = true; grab.setPointerCapture(e.pointerId); if (!calm) flip.grab() }
    const dt = e.timeStamp - hold.lt
    if (dt > 0) { // flick speed, forgotten within a few frames of holding still
      const keep = Math.exp(-dt / 40)
      hold.v = hold.v * keep + ((e.clientX - hold.lx) / dt) * (1 - keep); hold.lx = e.clientX; hold.lt = e.timeStamp
    }
    if (!calm) { flip.pull(-dx / (unit * CART.w * 2.6)); wake() }
  }
  const up = (e) => {
    if (!hold || e.pointerId !== hold.id) return
    const dx = e.clientX - hold.x, { moved, t } = hold, v = hold.v * Math.exp(-(e.timeStamp - hold.lt) / 40); hold = null
    if (!moved) { if (e.type === 'pointerup' && e.timeStamp - t < 350) go(1); return }
    const far = Math.abs(dx) > 52 || (Math.abs(v) > 0.45 && Math.abs(dx) > 14)
    if (e.type === 'pointerup' && far) go(dx < 0 ? 1 : -1)
    else if (!calm) { flip.drop(); wake() }
  }
  // The hint's hand: a small pull on the cartridge, never while a real one is at it.
  let tugging = false
  const tug = (x) => {
    if (calm || hold || (!tugging && (!x || !flip.resting()))) { tugging = false; return }
    if (!tugging) { tugging = true; flip.grab() }
    if (x) flip.pull(-x * 0.16)
    else { tugging = false; flip.drop() }
    wake()
  }
  const enter = (e) => { if (e.pointerType === 'mouse') { flip.aim.near = 1; wake() } }
  const leave = () => { flip.aim.near = 0; wake() }
  const key = (e) => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !onScreen) return
    if (e.target.closest?.('input, textarea, select, [contenteditable="true"], [role="slider"], [role="dialog"], [role="menu"], [role="listbox"]')) return
    e.preventDefault(); if (!e.repeat) go(e.key === 'ArrowRight' ? 1 : -1)
  }
  const scroll = () => {
    if (!onScreen || W < 768) return
    s.tumbleTo = clamp((window.scrollY - top - 24) / Math.min(H * 0.36, 300), 0, 1); wake()
  }

  const io = new IntersectionObserver((entries) => { onScreen = entries.at(-1).isIntersecting; last = 0; if (onScreen) { scroll(); wake() } }, { threshold: 0.02 })
  const ro = new ResizeObserver(measure)
  const on = [
    [window, 'pointermove', move], [window, 'keydown', key], [document, 'visibilitychange', wake],
    [grab, 'pointerdown', down], [grab, 'pointermove', drag], [grab, 'pointerup', up], [grab, 'pointercancel', up],
    [grab, 'pointerenter', enter], [grab, 'pointerleave', leave],
  ]
  // 'still': the page is about to be copied, and WebGL only keeps a picture until it was shown.
  if (!calm) on.push([window, 'scroll', scroll], [canvas, 'still', paint])
  on.forEach(([t, n, fn]) => t.addEventListener(n, fn, n === 'keydown' ? undefined : { passive: true }))
  measure(); io.observe(root); ro.observe(root)

  // The 3D cartridge takes over from the flat one right after the first paint.
  // One heavy step per task: drawing labels, then compiling shaders.
  let cancelBoot = () => {}
  if (!calm) {
    const boot = async () => {
      if (dead) return
      if (!hasWebGL()) { onFail(); return }
      try {
        const [{ createCartScene }] = await Promise.all([loadCartScene(), fontsReady()])
        if (dead) return
        const cap = document.documentElement.dataset.tier === 'mid' ? 1.25 : 1.75
        const built = await createCartScene(canvas, { dpr: Math.min(window.devicePixelRatio || 1, cap), onLost: () => !dead && onFail() })
        if (dead) { built.dispose(); return }
        for (const [kind, draw] of [['front', drawFront], ['back', drawBack], ['spine', drawSpine]]) {
          await breathe()
          if (dead) { built.dispose(); return }
          const i = at(shown), tex = built.load(draw(games[i], i + 1))
          cache.set(`${i}:${kind}`, tex); built.skin(kind, tex)
        }
        await built.compile() // the back too, so no shader is left to compile mid-flip
        if (dead) { built.dispose(); return }
        scene = built
        measure(); onReady(); flip.hello(); wake(); warm(shown)
      } catch { if (!dead) onFail() }
    }
    cancelBoot = afterPaint(boot)
  }

  return {
    go,
    tug,
    ready: (yes) => { flip.aim.dip = yes ? 1 : 0; wake() },
    setTheme(next) { theme = next; if (W) paint() },
    dispose() {
      dead = true; cancelBoot(); cancelAnimationFrame(raf); clearTimeout(idle); io.disconnect(); ro.disconnect()
      on.forEach(([t, n, fn]) => t.removeEventListener(n, fn))
      cache.forEach((t) => t.dispose()); cache.clear(); scene?.dispose(); scene = null
    },
  }
}

// The pixel graphics card behind <WorkerPulse>. Canvas 2D, no React.
//
// Every pixel knows its place on the card (home) and, if it is one of the
// loose ones, its place in the little heap a dead card leaves behind. A change
// of state starts from wherever the pixels are now, so it can be interrupted.
//
// One clock drives all cards on the page: requestAnimationFrame while something
// changes, a slow timer while cards idle, nothing at all when they are offline,
// off screen or in a hidden tab.

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
const lerp = (a, b, t) => a + (b - a) * t
const outCubic = (t) => 1 - (1 - t) ** 3
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const outBack = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
const TAU = Math.PI * 2

// Same "random" pixels on every visit.
const noise = (x, y, k = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453
  return n - Math.floor(n)
}

// ── The two drawings ────────────────────────────────────────────────
// b bracket · o outline · s shroud · n fins · r fan ring · v fan blades
// t trace · c chip · g gold contacts · p power plug

const SMALL = [
  'b.............',
  'boooooooooooo.',
  'bssrrssssrrss.',
  'bsrvvrssrvvrs.',
  'bsrvvrssrvvrs.',
  'bssrrssssrrss.',
  'boooooooooooo.',
  'b.ggggg.gg....',
  '..............',
]

function largeRows() {
  const W = 44, H = 22
  const g = Array.from({ length: H }, () => Array(W).fill('.'))
  const put = (x, y, c) => { if (g[y]?.[x]) g[y][x] = c }
  for (let y = 2; y <= 16; y++) {
    for (let x = 2; x <= 39; x++) {
      const edge = y === 2 || y === 16 || x === 2 || x === 39
      const corner = (y === 2 || y === 16) && x === 39
      if (!corner) put(x, y, edge ? 'o' : 's')
    }
  }
  // cooling fins between the fans, open towards the top and bottom edge
  for (let y = 4; y <= 14; y++) for (let x = 18; x <= 24; x++) if (x % 2 === 0) put(x, y, 'n')
  for (const cx of [11, 31]) {
    for (let y = 3; y <= 15; y++) {
      for (let x = cx - 6; x <= cx + 6; x++) {
        const d = Math.hypot(x - cx, y - 9)
        if (d <= 6.2 && d > 4.9) put(x, y, 'r')
        else if (d <= 4.9) put(x, y, d < 1.2 ? 'r' : 'v')
      }
    }
  }
  for (let y = 11; y <= 16; y++) put(21, y, 't')
  for (const x of [18, 24]) put(x, 9, 't')
  for (let y = 7; y <= 11; y++) for (let x = 19; x <= 23; x++) put(x, y, y === 7 || y === 11 || x === 19 || x === 23 ? 't' : 'c')
  for (let y = 1; y <= 18; y++) { put(0, y, 'b'); if (y === 1 || y === 18) put(1, y, 'b') }
  for (let y = 4; y <= 14; y += 5) put(1, y, 'b')
  for (let x = 26; x <= 31; x++) put(x, 1, 'p')
  for (let y = 17; y <= 18; y++) for (let x = 6; x <= 25; x++) if (x !== 11) put(x, y, 'g')
  return g.map((r) => r.join(''))
}

const KINDS = {
  small: {
    rows: SMALL, px: 2, bleed: 4, fans: [[3.5, 3.5], [9.5, 3.5]], source: [2, 7], ground: 8, lift: 1.6, tilt: 1,
    loose: (x, y) => x - y >= 9 || (x === 12 && y === 5) || (x === 6 && y === 1),
  },
  large: {
    rows: largeRows(), px: 4, bleed: 7, fans: [[11, 9], [31, 9]], source: [28, 1], ground: 21, lift: 4, tilt: 2,
    loose: (x, y) => {
      const n = noise(x, y, 3)
      if (x < 2 || y > 16) return false
      return Math.hypot(x - 41, (y - 1) * 1.15) < 7.5 + n * 3.5   // the corner that broke off
        || (Math.hypot(x - 36, y - 16) < 2.2 + n * 2)
        || (x > 14 && n > 0.965)
    },
  },
}

function build(kind) {
  const k = KINDS[kind]
  const cells = []
  k.rows.forEach((row, y) => [...row].forEach((role, x) => {
    if (role === '.') return
    cells.push({ x, y, role, loose: k.loose(x, y), n: noise(x, y), hx: 0, hy: 0, turn: 0, wake: 0, pulse: -1, far: false })
  }))
  const reach = Math.max(...cells.map((c) => Math.hypot(c.x - k.source[0], c.y - k.source[1])))
  for (const c of cells) {
    c.wake = clamp(Math.hypot(c.x - k.source[0], c.y - k.source[1]) / reach * 0.94 + c.n * 0.06)
    const [fx, fy] = k.fans[Math.abs(c.x - k.fans[0][0]) < Math.abs(c.x - k.fans[1][0]) ? 0 : 1]
    c.r = Math.hypot(c.x - fx, c.y - fy)
    c.a = Math.atan2(c.y - fy, c.x - fx) / TAU + 0.5
    c.right = fx === k.fans[1][0]
    // Where the slow pulse is when it lights this pixel: contacts, chip, then round both fans.
    if (kind === 'large') {
      if (c.role === 'g') c.pulse = c.y === 17 ? Math.abs(c.x - 21) * 0.012 : -1
      else if (c.role === 't' || c.role === 'c') c.pulse = 0.1 + (16 - c.y) * 0.022 + Math.abs(c.x - 21) * 0.02
      else if (c.role === 'r' && c.r > 2) {
        const inner = c.right ? c.a : (c.a + 0.5) % 1       // 0 on the side that faces the chip
        c.pulse = 0.36 + Math.min(inner, 1 - inner) * 0.9
      }
    } else if (c.role === 'r') c.pulse = c.a
  }
  // Heap: lowest pixels land first and end up at the bottom.
  const loose = cells.filter((c) => c.loose).sort((a, b) => b.y - a.y || a.n - b.n)
  const height = {}
  const width = k.rows[0].length
  loose.forEach((c, i) => {
    let x = Math.round(clamp(c.x + (c.n - 0.42) * (kind === 'large' ? 11 : 5), 7, width - 1))
    for (let s = 0; s < 6; s++) {
      const h = height[x] || 0
      if ((height[x + 1] || 0) < h && x + 1 < width) x++
      else if ((height[x - 1] || 0) < h) x--
      else break
    }
    const h = height[x] || 0
    height[x] = h + 1
    c.hx = x - c.x
    c.hy = k.ground - h - c.y
    c.turn = loose.length > 1 ? i / (loose.length - 1) : 0
  })
  return { ...k, kind, cells, loose, width, height: k.rows.length }
}
const models = {}
const modelOf = (kind) => (models[kind] ||= build(kind))

export const spriteBox = (kind, scale = 1) => {
  const m = modelOf(kind)
  return { width: m.width * m.px * scale, height: m.height * m.px * scale }
}

// ── Colours: [dead, alive] per part ─────────────────────────────────
const PAINT = {
  dark: {
    b: ['#686874', '#a9cfbe'], o: ['#4e4e5a', '#22a673'], s: ['#2c2c36', '#0f4f39'], n: ['#363641', '#17734f'],
    r: ['#666673', '#34d399'], v: ['#1c1c23', '#0a2a20'], t: ['#3e3e49', '#1f9468'], c: ['#4d4d58', '#6ee7b7'],
    g: ['#5e594f', '#f6b23c'], p: ['#4a4a55', '#a7f3d0'],
    blade: ['#3c3c46', '#5fe3b1'], flash: '#e6fff4', pulse: '#d6ffee', hot: '#fbbf24', ghost: '#9a9aa8',
  },
  light: {
    b: ['#a8a39b', '#5d8475'], o: ['#a39e95', '#047857'], s: ['#d8d4cc', '#46c795'], n: ['#c6c1b8', '#22a876'],
    r: ['#928d84', '#065f46'], v: ['#e7e4de', '#c4f3df'], t: ['#b8b3aa', '#0c8f66'], c: ['#aba69d', '#eafff6'],
    g: ['#b9ae98', '#c98208'], p: ['#a09b92', '#065f46'],
    blade: ['#c2bdb4', '#0b8a61'], flash: '#8dffd2', pulse: '#3dffbb', hot: '#ffb020', ghost: '#6b6975',
  },
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const palettes = {}
function paletteOf(theme) {
  if (palettes[theme]) return palettes[theme]
  const src = PAINT[theme]
  const base = Object.fromEntries(Object.entries(src).map(([k, v]) => [k, Array.isArray(v) ? v.map(rgb) : rgb(v)]))
  const memo = new Map()
  // power 0..1 from dead to alive, light 0..1 towards the flash (or pulse) colour
  const mix = (role, power, light = 0, tone = 'flash') => {
    const p = Math.round(clamp(power) * 14), l = Math.round(clamp(light) * 10)
    const key = role + p + '/' + l + tone
    let c = memo.get(key)
    if (!c) {
      const [d, a] = base[role]
      c = d.map((v, i) => Math.round(lerp(lerp(v, a[i], p / 14), base[tone][i], l / 10)))
      c = `rgb(${c})`
      memo.set(key, c)
    }
    return c
  }
  return (palettes[theme] = { mix, ghost: src.ghost, flash: src.flash })
}

// ── One clock for all cards ─────────────────────────────────────────
const cards = new Set()
let handle = 0, slow = 0
const IDLE_MS = 125

function beat(now) {
  handle = 0
  let fast = false, idle = false
  for (const c of cards) {
    if (!c.visible) continue
    if (c.move) { c.step(now); fast ||= !!c.move }
    else if (c.loops && now - c.drawn >= IDLE_MS - 8) c.step(now)
    idle ||= c.loops
  }
  if (document.hidden) return
  if (fast) handle = requestAnimationFrame(beat)
  else if (idle) slow = setTimeout(() => { slow = 0; handle = requestAnimationFrame(beat) }, IDLE_MS)
}
function wakeUp() {
  if (handle || document.hidden) return
  if (slow) { clearTimeout(slow); slow = 0 }
  handle = requestAnimationFrame(beat)
}

const watcher = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
  for (const e of entries) e.target.workerCard?.see(e.isIntersecting)
}, { rootMargin: '40px' })

function onTheme() { cards.forEach((c) => c.restyle()) }
function onVisibility() { if (document.hidden) cards.forEach((c) => c.finish()); else wakeUp() }
let dpr = 1
function onResize() {
  if (window.devicePixelRatio === dpr) return
  dpr = window.devicePixelRatio
  cards.forEach((c) => c.restyle())
}
function join(card) {
  if (!cards.size) {
    dpr = window.devicePixelRatio
    window.addEventListener('themechange', onTheme)
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)
  }
  cards.add(card)
}
function leave(card) {
  cards.delete(card)
  if (cards.size) return
  cancelAnimationFrame(handle); clearTimeout(slow); handle = slow = 0
  window.removeEventListener('themechange', onTheme)
  window.removeEventListener('resize', onResize)
  document.removeEventListener('visibilitychange', onVisibility)
}

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Timeline marks, ms
const RISE = { gather: 300, spread: 260, power: 540, beat: 1040, end: 1460 }
const FALL = { drain: 150, drained: 640, drop: 430, end: 1260 }
const QUICK = 360

/**
 * createSprite(canvas, { kind, scale, status, known, onBeat })
 * status: 'online' | 'offline' | 'checking' | 'unknown'
 */
export function createSprite(canvas, { kind = 'small', scale = 1, status = 'checking', known = null, busy = false, onBeat } = {}) {
  const m = modelOf(kind)
  const N = m.cells.length
  const ctx = canvas.getContext('2d')
  const ox = new Float32Array(N), oy = new Float32Array(N), pw = new Float32Array(N), fl = new Float32Array(N)
  let sag = 0, ghost = 0, spin = 0, turn = 0, scan = 0, pulseAt = 0
  let paint, unit, last = 0, sparks = null

  const card = { visible: !watcher, move: null, loops: false, drawn: 0, step, see, restyle, finish }

  // Offline, or still checking after an offline answer: the pixels stay on the floor.
  const isBroken = (s, k) => s === 'offline' || (s !== 'online' && k === 'offline')
  let state = { status, broken: isBroken(status, known), busy }

  function rest() {
    const on = state.status === 'online'
    m.cells.forEach((c, i) => {
      const down = state.broken && c.loose
      ox[i] = down ? c.hx : 0
      oy[i] = down ? c.hy : 0
      pw[i] = on ? 1 : 0
      fl[i] = 0
    })
    sag = state.broken ? 1 : 0
    ghost = on || state.status === 'offline' ? 0 : 1
    spin = on ? 1 : 0
    sparks = null
    card.move = null
    card.loops = !calm() && (on || state.status === 'checking')
  }

  function restyle() {
    const theme = canvas.closest('[data-theme]')?.dataset.theme === 'light' ? 'light' : 'dark'
    paint = paletteOf(theme)
    unit = m.px * scale * (window.devicePixelRatio || 1)
    const w = Math.round((m.width + m.bleed * 2) * unit), h = Math.round((m.height + m.bleed * 2) * unit)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      canvas.style.width = `${(m.width + m.bleed * 2) * m.px * scale}px`
      canvas.style.height = `${(m.height + m.bleed * 2) * m.px * scale}px`
    }
    draw()
  }

  // ── Drawing ───────────────────────────────────────────────────────
  function px(x, y, color, alpha = 1) {
    const gap = unit >= 6 ? Math.round(unit * 0.14) : 0
    const x0 = Math.round((x + m.bleed) * unit), y0 = Math.round((y + m.bleed) * unit)
    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    ctx.fillRect(x0, y0, Math.round((x + m.bleed + 1) * unit) - x0 - gap, Math.round((y + m.bleed + 1) * unit) - y0 - gap)
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const hot = state.busy ? 'hot' : 'pulse'
    const head = pulseAt % 1.5
    for (let i = 0; i < N; i++) {
      const c = m.cells[i]
      const p = pw[i]
      let role = c.role, light = fl[i], tone = 'flash'
      // Three curved blades. The small card has no room for them: its ring turns instead.
      if (role === 'v' && kind === 'large' && ((c.a * 3 + c.r * 0.09 - turn * 3) % 1 + 1) % 1 < 0.46) role = 'blade'
      if (p > 0.9 && c.pulse >= 0 && spin > 0) {
        let near
        if (kind === 'large') { const d = head - c.pulse; near = d >= 0 && d < 0.2 ? 1 - d / 0.2 : 0 }
        else { const d = ((turn - c.pulse) % 1 + 1) % 1; near = d < 0.45 ? 0.8 * (1 - d / 0.45) : 0 }
        if (near * spin > light) { light = clamp(near * spin); tone = hot }
      }
      const drop = sag * m.tilt * (c.x / m.width) ** 1.5
      const home = 1 - Math.min(1, Math.abs(ox[i]) + Math.abs(oy[i]))
      const x = c.x + ox[i], y = c.y + oy[i] + drop * home
      if (ghost < 1) px(x, y, paint.mix(role, p, light, tone), 1 - ghost)
      if (ghost > 0) {
        const line = role === 'o' || role === 'r' || role === 'b' || role === 'g' || role === 'p'
        const band = state.status === 'checking' ? clamp(1 - Math.abs(c.x - scan) / (m.width * 0.16)) : 0
        px(x, y, paint.ghost, ghost * ((line ? 0.42 : 0.12) + band * (line ? 0.55 : 0.4)))
      }
    }
    if (sparks) for (const s of sparks) if (s.a > 0) px(s.x, s.y, paint.mix('r', 1, s.a * 0.8), s.a)
    ctx.globalAlpha = 1
  }

  // ── Changes ───────────────────────────────────────────────────────
  function begin(full, was) {
    const target = state.status
    card.move = {
      full, target, t0: 0, was,
      ox: ox.slice(), oy: oy.slice(), pw: pw.slice(), sag, ghost, spin,
      scattered: full && target === 'online' && ox.some((v, i) => Math.abs(v) + Math.abs(oy[i]) > 0.5),
      beaten: false,
    }
    card.loops = false
    wakeUp()
  }

  function rise(t, v) {
    const early = v.scattered ? 0 : RISE.power - 40     // nothing on the floor: go straight to the power
    t += early
    const lit = (t - RISE.power) / (RISE.beat - RISE.power)
    const front = clamp(lit) ** 1.35 * 1.12
    const after = t - RISE.beat
    const shine = after > 0 ? (1 - clamp(after / 340)) ** 2 * 0.95 : 0
    ghost = v.ghost * (1 - clamp(t / 200))
    m.cells.forEach((c, i) => {
      let warm = 0, land = 0
      if (v.ox[i] || v.oy[i]) {
        const s = t - (1 - c.turn) * RISE.spread
        const k = clamp(s / RISE.gather), e = inOut(k)
        ox[i] = v.ox[i] * (1 - e)
        oy[i] = v.oy[i] * (1 - e) - Math.sin(Math.PI * k) * m.lift * (0.5 + c.n)
        warm = 0.55 * Math.min(1, k * 2)
        land = s > RISE.gather ? 0.8 * (1 - clamp((s - RISE.gather) / 170)) : 0
      }
      const q = lit > 0 ? (front - c.wake) / 0.1 : 0
      pw[i] = Math.max(lerp(v.pw[i], 1, clamp(q)), warm * (after > 0 ? 0 : 1), v.pw[i])
      fl[i] = Math.max(land, q > 0 ? 0.9 * (1 - clamp((q - 1) / 1.6)) * clamp(q) : 0, shine)
    })
    sag = v.sag * (1 - outBack(clamp((t - RISE.power + 130) / 200)))
    spin = Math.max(v.spin, clamp((t - RISE.power - 120) / 420) ** 2 * 2.6)
    if (after >= 0) {
      spin = lerp(2.6, 1, clamp(after / 420))
      if (!v.beaten) { v.beaten = true; onBeat?.(); launch() }
      for (const s of sparks) {
        const k = clamp(after / s.life)
        s.x = s.x0 + s.vx * outCubic(k)
        s.y = s.y0 + s.vy * outCubic(k)
        s.a = 1 - k
      }
    }
    return t >= RISE.end
  }

  function launch() {
    const big = kind === 'large'
    const count = big ? 26 : 10
    const cx = m.width / 2 - 1.5, cy = big ? 9 : 3.5
    sparks = Array.from({ length: count }, (_, i) => {
      const a = (i + noise(i, 1) * 0.7) / count * TAU
      const x0 = cx + Math.cos(a) * (big ? 20 : 6.5), y0 = cy + Math.sin(a) * (big ? 9 : 4)
      const far = (big ? 3 : 1.6) + noise(i, 2) * (big ? 4 : 1.8)
      return { x0, y0, x: x0, y: y0, vx: Math.cos(a) * far, vy: Math.sin(a) * far, a: 0, life: 260 + noise(i, 3) * 160 }
    })
  }

  const FLICKER = [1, 0.35, 0.95, 0.5, 0.8, 0.3, 0.75]
  function fall(t, v) {
    const brown = t < 280 ? FLICKER[Math.floor(t / 40)] : 0.72
    const front = 1.12 - clamp((t - FALL.drain) / (FALL.drained - FALL.drain)) * 1.24
    ghost = v.ghost * (1 - clamp(t / 200))
    m.cells.forEach((c, i) => {
      const left = clamp((front - c.wake) / 0.12)
      pw[i] = v.pw[i] * left * lerp(brown, 1, c.role === 'g' ? 0.6 : 0)
      fl[i] = 0
      if (!c.loose) { ox[i] = v.ox[i] * (1 - clamp(t / 300)); oy[i] = v.oy[i] * (1 - clamp(t / 300)); return }
      const s = t - FALL.drop - c.turn * 380
      if (s <= 0) { ox[i] = v.ox[i]; oy[i] = v.oy[i]; return }
      const way = c.hy - v.oy[i]
      const time = 90 + Math.sqrt(Math.max(way, 0) / m.height) * 230      // farther falls take longer
      const k = clamp(s / time)
      ox[i] = lerp(v.ox[i], c.hx, k)
      oy[i] = lerp(v.oy[i], c.hy, k * k)
      if (k === 1) { const b = (s - time) / 130; if (b < 1) oy[i] -= Math.sin(Math.PI * b) * (0.5 + c.n) * (m.lift / 4) }
    })
    const s = clamp((t - 470) / 260)
    sag = Math.max(v.sag, s < 0.6 ? (s / 0.6) ** 2 : 1 - Math.sin(Math.PI * (s - 0.6) / 0.4) * 0.35)
    spin = v.spin * (1 - clamp(t / 760)) ** 1.6
    return t >= FALL.end
  }

  // First answer after opening the page, or a return to "checking": short and plain.
  function settle(t, v) {
    const k = clamp(t / QUICK), on = state.status === 'online'
    const front = k * 1.12
    const ghostTo = on || state.status === 'offline' ? 0 : 1
    ghost = lerp(v.ghost, ghostTo, k)
    m.cells.forEach((c, i) => {
      const down = state.broken && c.loose
      ox[i] = lerp(v.ox[i], down ? c.hx : 0, down ? k : inOut(k))
      oy[i] = lerp(v.oy[i], down ? c.hy : 0, down ? k * k : inOut(k))
      const q = on ? clamp((front - c.wake) / 0.12) : k
      pw[i] = lerp(v.pw[i], on ? 1 : 0, q)
      fl[i] = on && v.pw[i] < 0.5 ? 0.45 * Math.sin(Math.PI * q) : 0
    })
    sag = lerp(v.sag, state.broken ? 1 : 0, k)
    spin = lerp(v.spin, on ? 1 : 0, k)
    return t >= QUICK
  }

  function step(now) {
    const dt = Math.min(now - (last || now), 200)
    last = now
    turn = (turn + dt * spin * (kind === 'large' ? 0.00032 : 0.0005) * (state.busy ? 2.4 : 1)) % 1
    pulseAt += dt * 0.00055 * (state.busy ? 1.9 : 1)
    if (state.status === 'checking') scan = (scan + dt * m.width * 0.00095) % (m.width * 1.3)
    const v = card.move
    if (v) {
      v.t0 ||= now
      const t = now - v.t0
      if (v.fade) { fade(t, v) ; card.drawn = now; return }
      const done = !v.full ? settle(t, v) : v.target === 'online' ? rise(t, v) : fall(t, v)
      if (done) rest()
    }
    card.drawn = now
    draw()
  }

  // Reduced motion: the old picture fades into the new one, nothing moves.
  function fade(t, v) {
    const k = clamp(t / 420)
    draw()
    ctx.globalCompositeOperation = 'destination-in'
    ctx.globalAlpha = k
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = 1 - k
    ctx.drawImage(v.fade, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    if (k === 1) { card.move = null; draw() }
  }

  function see(visible) {
    card.visible = visible
    if (!visible) { finish(); return }
    last = 0
    wakeUp()
  }

  function finish() {
    if (!card.move) return
    rest()
    draw()
  }

  function set(next, k, nextBusy, full) {
    const was = state.status
    if (was === next && state.busy === nextBusy) return
    state = { status: next, broken: isBroken(next, k), busy: nextBusy }
    if (was === next) return
    if (!card.visible || document.hidden) { rest(); draw(); return }
    if (calm()) {
      const old = document.createElement('canvas')
      old.width = canvas.width; old.height = canvas.height
      old.getContext('2d').drawImage(canvas, 0, 0)
      rest()
      card.move = { fade: old, t0: 0 }
      wakeUp()
      return
    }
    begin(full, was)
  }

  rest()
  restyle()
  canvas.workerCard = card
  join(card)
  watcher?.observe(canvas)
  if (card.visible) wakeUp()

  return {
    set,
    destroy() {
      watcher?.unobserve(canvas)
      delete canvas.workerCard
      leave(card)
    },
  }
}

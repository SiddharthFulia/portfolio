// The way of one match, drawn on a canvas: a press flies to the server, the dial counts the steps
// of one second, and pictures of the match fly to every screen.
//
// The page lays out the keys, the dial and the screens ([data-at]); here come the ticks, the lines
// and all that moves. Where everything is follows from the time alone, so a still picture is simply
// one moment of it.
const TURN = 8          // s for one turn of the hand. The turn stands for one second, so this is eight times slower
const PRESS = 3.2       // s from one press to the next
const DOWN = 0.42       // s a key stays down
const IN = 0.95, OUT = 1.1 // s on the way
const MOVES = ['right', 'down', 'left', 'up'] // the player who presses walks around a square
const CORNERS = [[0.24, 0.27], [0.62, 0.27], [0.62, 0.73], [0.24, 0.73]]
const OTHERS = [[0.82, 0.3, 0.05, 0.13, 0.7], [0.45, 0.5, 0.1, 0.1, 1.1], [0.84, 0.76, 0.06, 0.1, 0.9]] // middle, reach, pace
const STILL = PRESS + 0.62 // the moment of the still picture: a press on its way, pictures under way

const ease = (p) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3
const curve = ([a, b, c, d], p) => { const q = 1 - p; return [0, 1].map((i) => q * q * q * a[i] + 3 * q * q * p * b[i] + 3 * q * p * p * c[i] + p * p * p * d[i]) }

export function drawMatch(stage) {
  const canvas = stage.querySelector('canvas'), g = canvas.getContext('2d'), keys = Object.fromEntries(MOVES.map((m) => [m, stage.querySelector(`[data-key="${m}"]`)]))
  let told = { ticks: 128, rate: 64, going: false, calm: false }, place = null, ink = '', accent = '', t = 0, last = 0, raf = 0, seen = true

  const colours = () => { const css = getComputedStyle(stage); ink = css.getPropertyValue('--ink-1-c').trim(); accent = css.getPropertyValue('--accent-c').trim() }
  const of = (rgb, alpha) => `rgb(${rgb} / ${alpha})`

  function measure() {
    const all = stage.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1)
    if (!all.width) return
    canvas.width = Math.round(all.width * dpr); canvas.height = Math.round(all.height * dpr)
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const at = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - all.left, y: r.top - all.top, w: r.width, h: r.height, cx: r.left - all.left + r.width / 2, cy: r.top - all.top + r.height / 2 } }
    const from = at(stage.querySelector('[data-at="keys"]')), dial = at(stage.querySelector('[data-at="dial"]')), screens = [...stage.querySelectorAll('[data-at="screen"]')].map(at)
    const r = dial.w / 2, across = from.x + from.w < dial.x, edge = r + 9
    const way = (a, d) => (across ? [a, [(a[0] + d[0]) / 2, a[1]], [(a[0] + d[0]) / 2, d[1]], d] : [a, [a[0], (a[1] + d[1]) / 2], [d[0], (a[1] + d[1]) / 2], d])
    const inWay = across ? way([from.x + from.w + 14, from.cy], [dial.cx - edge, dial.cy]) : way([from.cx, from.y + from.h + 10], [dial.cx, dial.cy - edge])
    const outWays = screens.map((s, i) => {
      const turn = (i - (screens.length - 1) / 2) * 0.24, a = across ? turn : Math.PI / 2 - turn
      return way([dial.cx + Math.cos(a) * edge, dial.cy + Math.sin(a) * edge], across ? [s.x - 9, s.cy] : [s.cx, s.y - 9])
    })
    place = { w: all.width, h: all.height, dial, r, screens, inWay, outWays, small: r < 120 }
  }

  const line = (w) => { g.beginPath(); g.moveTo(...w[0]); g.bezierCurveTo(...w[1], ...w[2], ...w[3]); g.stroke() }

  function dial() {
    const { dial: { cx, cy }, r } = place, { ticks, rate, going } = told, every = Math.max(1, Math.round(ticks / rate)), head = ((t / TURN) % 1) * ticks, soft = going ? 1 : 0.6
    // what the hand has just passed glows for a third of the turn
    if (g.createConicGradient) {
      const wake = g.createConicGradient((head / ticks) * 2 * Math.PI - Math.PI / 2, cx, cy)
      wake.addColorStop(0, of(accent, 0)); wake.addColorStop(0.62, of(accent, 0)); wake.addColorStop(1, of(accent, 0.2 * soft))
      g.strokeStyle = wake; g.lineWidth = 24
      g.beginPath(); g.arc(cx, cy, r - 17, 0, 2 * Math.PI); g.stroke()
    }
    g.lineCap = 'round'
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * 2 * Math.PI - Math.PI / 2, behind = ((head - i + ticks) % ticks) / ticks, lit = Math.max(0, 1 - behind / 0.34) ** 1.7 * soft, sends = i % every === 0
      const long = (sends ? 13 : 6) + lit * 3, x = Math.cos(a), y = Math.sin(a)
      const stroke = () => { g.beginPath(); g.moveTo(cx + x * (r - 8), cy + y * (r - 8)); g.lineTo(cx + x * (r - 8 - long), cy + y * (r - 8 - long)); g.stroke() }
      g.lineWidth = sends ? 1.6 : 1.1
      g.strokeStyle = of(ink, sends ? 0.42 : 0.24); stroke()
      if (lit > 0.02) { g.strokeStyle = of(accent, Math.min(1, lit * 1.15)); g.lineWidth += lit * 0.7; stroke() }
    }
    const a = (head / ticks) * 2 * Math.PI - Math.PI / 2, x = cx + Math.cos(a) * (r - 30), y = cy + Math.sin(a) * (r - 30), halo = g.createRadialGradient(x, y, 0, x, y, 15)
    halo.addColorStop(0, of(accent, 0.55 * soft)); halo.addColorStop(1, of(accent, 0))
    g.fillStyle = halo; g.beginPath(); g.arc(x, y, 15, 0, 2 * Math.PI); g.fill()
    g.fillStyle = of(accent, 1); g.beginPath(); g.arc(x, y, 2.6, 0, 2 * Math.PI); g.fill()
  }

  /** A light with a tail, for a press on its way. */
  function comet(way, p) {
    for (let i = 16; i > 0; i--) {
      const a = Math.max(0, p - i * 0.017), b = Math.max(0, p - (i - 1) * 0.017)
      if (a === b) continue
      g.strokeStyle = of(accent, (1 - i / 17) ** 1.6); g.lineWidth = 2.4
      g.beginPath(); g.moveTo(...curve(way, a)); g.lineTo(...curve(way, b)); g.stroke()
    }
    const [x, y] = curve(way, p), halo = g.createRadialGradient(x, y, 0, x, y, 16)
    halo.addColorStop(0, of(accent, 0.5)); halo.addColorStop(1, of(accent, 0))
    g.fillStyle = halo; g.beginPath(); g.arc(x, y, 16, 0, 2 * Math.PI); g.fill()
    g.fillStyle = of(accent, 1); g.beginPath(); g.arc(x, y, 3.6, 0, 2 * Math.PI); g.fill()
  }

  /** One picture of the match under way: a tiny frame. */
  function frame(way, p, bright) {
    const [x, y] = curve(way, p), fade = Math.min(1, p * 7, (1 - p) * 7), w = bright ? 13 : 8, h = bright ? 9 : 5.5
    if (bright) {
      const halo = g.createRadialGradient(x, y, 0, x, y, 20)
      halo.addColorStop(0, of(accent, 0.42 * fade)); halo.addColorStop(1, of(accent, 0))
      g.fillStyle = halo; g.beginPath(); g.arc(x, y, 20, 0, 2 * Math.PI); g.fill()
    }
    g.fillStyle = bright ? of(accent, fade) : of(ink, 0.3 * fade)
    g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 2); g.fill()
  }

  function screen(s, step, moved, ring) {
    const { going } = told, at = ([u, v]) => [s.x + u * s.w, s.y + v * s.h], size = Math.max(2.4, s.h * 0.066), clock = going ? t : STILL
    g.fillStyle = of(ink, 0.5)
    for (const [u, v, du, dv, pace] of OTHERS) { const [x, y] = at([u + Math.sin(clock * pace) * du, v + Math.cos(clock * pace * 0.8) * dv]); g.beginPath(); g.arc(x, y, size, 0, 2 * Math.PI); g.fill() }
    const a = CORNERS[step % 4], b = CORNERS[(step + 1) % 4], [x, y] = at([a[0] + (b[0] - a[0]) * moved, a[1] + (b[1] - a[1]) * moved])
    if (ring > 0 && ring < 1) { g.strokeStyle = of(accent, 0.7 * (1 - ring)); g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, size + ring * s.h * 0.3, 0, 2 * Math.PI); g.stroke() }
    g.fillStyle = of(accent, 1); g.beginPath(); g.arc(x, y, size * 1.35, 0, 2 * Math.PI); g.fill()
  }

  function draw() {
    if (!place) return
    const { rate, going } = told, { inWay, outWays, screens, w, h, dial: d, r } = place
    g.clearRect(0, 0, w, h)
    g.lineWidth = 1.2; g.strokeStyle = of(ink, 0.16); line(inWay); outWays.forEach(line)

    // press k: down, on its way, used at the next step; the next picture after that has it
    const between = TURN / rate, k = Math.max(0, Math.floor(t / PRESS)), start = k * PRESS + 0.12, there = start + IN, leaves = Math.ceil((there + 0.02) / between) * between, shown = leaves + OUT
    // the light in the dial when a press comes in
    const bloom = t > there ? Math.max(0, 1 - (t - there) / 1.1) : 0
    if (bloom) { const light = g.createRadialGradient(d.cx, d.cy, 0, d.cx, d.cy, r - 26); light.addColorStop(0, of(accent, 0.2 * bloom)); light.addColorStop(1, of(accent, 0)); g.fillStyle = light; g.beginPath(); g.arc(d.cx, d.cy, r - 26, 0, 2 * Math.PI); g.fill() }
    dial()
    if (t > start && t < there) comet(inWay, (t - start) / IN)
    if (going) for (let n = Math.ceil((t - OUT) / between); n * between <= t; n++) { const p = (t - n * between) / OUT; if (n >= 0 && Math.abs(n * between - leaves) > 0.001) for (const way of outWays) frame(way, p, false) }
    // pictures of the press before may still be under way when the next key goes down
    for (const left of [leaves - PRESS, leaves]) if (t > left && t < left + OUT) for (const way of outWays) frame(way, (t - left) / OUT, true)
    if (told.calm) for (const way of outWays) frame(way, 0.56, true)
    const arrived = t >= shown, since = arrived ? t - shown : t - (shown - PRESS)
    screens.forEach((s) => screen(s, arrived ? k : k + 3, ease(since / 0.45), since / 0.9))
    const down = t - k * PRESS < DOWN || told.calm ? MOVES[k % 4] : null
    for (const m of MOVES) if (keys[m] && (keys[m].dataset.down === '') !== (m === down)) { if (m === down) keys[m].dataset.down = ''; else delete keys[m].dataset.down }
  }

  function tick(now) {
    raf = requestAnimationFrame(tick)
    const dt = now - last
    if (dt < 14) return // 60 pictures a second are enough for a dial
    last = now
    t += Math.min(dt, 60) / 1000 * (told.going ? 1 : 0.5)
    draw()
  }
  function run() {
    cancelAnimationFrame(raf); raf = 0
    if (told.calm) { t = STILL; draw() } else if (seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick) }
  }

  const sizes = new ResizeObserver(() => { measure(); draw() }), sight = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; run() }), repaint = () => { colours(); draw() }
  colours(); measure()
  sizes.observe(stage); sight.observe(stage)
  document.addEventListener('visibilitychange', run)
  window.addEventListener('themechange', repaint)
  return {
    tell(more) { told = { ...told, ...more }; run() },
    stop() { cancelAnimationFrame(raf); sizes.disconnect(); sight.disconnect(); document.removeEventListener('visibilitychange', run); window.removeEventListener('themechange', repaint) },
  }
}

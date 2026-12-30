// The bar in motion: lights that come on under the glasses, drinks that quiver,
// a spoon, the neon sign and a lamp for each note. Everything runs on one clock
// that stands still while the tab is hidden or the game is paused.
import fillCanvas from '../../../components/arcade/fillCanvas'
import { glassAt, layBar, neon, paintBar, paintLight } from './bar'
import { KINDS, SLANT, blow, surface } from './glass'
import { PADS, grow, newGame, press, tempo } from './rules'
import * as sound from './sound'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (v) => Math.max(0, Math.min(1, v))
const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t) }
const SIGNS = { ready: ['Touch a glass', [255, 196, 120]], watch: ['Watch', [255, 176, 72]], turn: ['Your turn', [104, 244, 190]], wrong: ['Wrong glass', [255, 104, 104]], round: ['Right', [104, 244, 190]], slip: ['Once more', [255, 176, 72]], whole: ['Bravo', [255, 214, 92]] }

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d')
  let lay = null, k = 1, bar = null, glasses = [], signs = {}
  let mode = 'ready', phase = 'ready', game = null, count = host.current.count
  let clock = 0, last = 0, raf = 0, plan = [], lamps = [], sign = 'ready', signAt = -9999, signWas = null
  let hand = { i: -1, at: -9999 }, over = -1, answer = -1, bad = -1, dusk = 0, ended = 0

  // ── Still pictures ──
  const paint = () => {
    bar = document.createElement('canvas')
    bar.width = canvas.width
    bar.height = canvas.height
    const g = bar.getContext('2d', { willReadFrequently: true })
    g.setTransform(k, 0, 0, k, 0, 0)
    paintBar(g, lay)
    const px = g.getImageData(0, 0, bar.width, bar.height).data, W = bar.width, H = bar.height
    glasses = lay.glasses.map((one, i) => {
      const w = Math.round(one.w * k), h = Math.round(one.h * k), X = Math.round(one.x * k - w / 2), Y = Math.round(one.y * k - h + (KINDS[one.name].line[0][1] * SLANT * h) / 1.2)
      const behind = (x, y) => { const at = (Math.max(0, Math.min(H - 1, Math.round(Y + y))) * W + Math.max(0, Math.min(W - 1, Math.round(X + x)))) * 4; return [px[at], px[at + 1], px[at + 2]] }
      const dim = blow(one.name, w, h, behind, false), lit = blow(one.name, w, h, behind, true)
      const mirror = (pic) => {
        const c = document.createElement('canvas'), m = c.getContext('2d')
        c.width = w; c.height = Math.round(h * 0.55)
        m.save(); m.translate(0, h); m.scale(1, -1); m.drawImage(pic, 0, 0); m.restore()
        const f = m.createLinearGradient(0, 0, 0, c.height)
        f.addColorStop(0, 'rgba(0,0,0,0.42)'); f.addColorStop(1, 'rgba(0,0,0,0)')
        m.globalCompositeOperation = 'destination-in'; m.fillStyle = f; m.fillRect(0, 0, w, c.height)
        return c
      }
      const s = surface(one.name, w, h)
      return { ...one, dim, lit, dimBelow: mirror(dim), litBelow: mirror(lit), light: paintLight(lay.scale * 0.85 * k, one.tint), X: X / k, Y: Y / k, top: { x: X / k + s.x / k, y: Y / k + s.y / k, rx: s.rx / k, ry: s.ry / k }, rim: Y / k + s.top / k, glow: glasses[i]?.glow ?? 0, wide: glasses[i]?.wide ?? 1, hold: glasses[i]?.hold ?? -1, hit: glasses[i]?.hit ?? -9999 }
    })
    signs = Object.fromEntries(Object.entries(SIGNS).map(([name, [text, rgb]]) => [name, neon(text, lay.sign.size, rgb, k)]))
  }
  const refit = () => { lay = layBar(canvas.clientWidth, canvas.clientHeight, count); paint(); draw() }
  const stop = fillCanvas(canvas, (w, h, sharp) => {
    k = sharp
    lay = layBar(w, h, count)
    if (!raf) return
    glasses = []
    paint()
    draw()
  })

  // ── The game ──
  const later = (ms, go) => plan.push([clock + ms, go])
  const say = (name) => { if (name !== sign) { signWas = sign; sign = name; signAt = clock } }
  const set = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const tell = () => host.current.onCount({ score: game?.score ?? 0, notes: game?.notes.length ?? 0, phase, at: game?.at ?? 0, again: game?.again ?? host.current.cfg.again })
  // Fast notes light the glass alone and little of the room, or the bar would flicker.
  const light = (i, ms, beat = 1000) => { const g = glasses[i]; g.hit = clock; g.hold = clock + ms; g.wide = Math.min(1, beat / 450) ** 2 }

  function showNotes(wait) {
    phase = 'watch'
    answer = bad = -1
    say('watch')
    plan = []
    lamps = []
    game.at = 0
    tell()
    const { dur, gap } = tempo(game.level, game.mult)
    game.notes.forEach((id, n) => later(wait + n * (dur + gap), () => { light(id, dur * 0.82, dur + gap); lamps[n] = clock; sound.ring(PADS[count][id][1], Math.min(1.3, dur / 1000 * 1.7), 0.85) }))
    later(wait + game.notes.length * (dur + gap), () => { phase = 'turn'; lamps = []; say('turn'); tell() })
  }
  function begin() {
    game = newGame(host.current.cfg, count)
    answer = -1
    dusk = 0
    set('playing')
    showNotes(700)
  }
  function touch(i) {
    if (mode === 'ready') { light(i, 160); hand = { i, at: clock }; sound.ring(PADS[count][i][1]); sound.spoon(); begin(); return }
    if (mode !== 'playing' || phase !== 'turn') return
    const n = game.at, got = press(game, i)
    hand = { i, at: clock }
    light(i, 170)
    sound.spoon()
    if (got === 'wrong') { fail(n); return }
    if (got === 'slip') { slip(n); return }
    lamps[n] = clock
    sound.ring(PADS[count][i][1])
    if (got === 'whole') whole()
    if (got === 'round') {
      phase = 'round'
      say('round')
      later(260, () => { sound.right(PADS[count].map(([, f]) => f)); glasses.forEach((_, j) => later(j * 55, () => light(j, 120))) })
      later(1000, () => { grow(game); showNotes(500) })
    }
    tell()
  }
  // The melody is whole: the bar plays it once more by itself, as music.
  function whole() {
    const beat = 340, row = [...game.notes], tones = PADS[count]
    phase = 'whole'
    say('whole')
    lamps = []
    row.forEach((id, n) => later(700 + n * beat, () => {
      light(id, beat * 0.8, beat)
      lamps[n] = clock
      sound.ring(tones[id][1], 1.3, 0.9)
      if (n % 4 === 0) { sound.ring(tones[0][1] / 2, 1.8, 0.7); sound.ring(tones[n % 8 ? 3 : 2][1] / 2, 1.8, 0.45) }
    }))
    const done = 700 + row.length * beat
    later(done, () => { sound.whole(tones.map(([, f]) => f)); glasses.forEach((_, j) => light(j, 1500)) })
    later(done + 1500, () => { ended = clock; set('won') })
  }
  function goOn() {
    grow(game)
    set('playing')
    showNotes(700)
  }
  // The bar goes dark, and the glass that was meant lights up.
  function miss(n) {
    phase = 'wrong'
    answer = game.notes[n]
    bad = n
    sound.wrong()
  }
  // A second try is left: the same notes once more.
  function slip(n) {
    miss(n)
    say('slip')
    later(500, () => { light(answer, 900); sound.ring(PADS[count][answer][1], 1.2, 0.8) })
    later(1700, () => showNotes(500))
    tell()
  }
  function fail(n) {
    miss(n)
    say('wrong')
    const kept = game.notes.length - 1
    host.current.onEnd({ kept, won: game.won, goal: game.goal, at: n, notes: game.notes.length, was: PADS[count][answer][0], score: game.score })
    later(620, () => { light(answer, 60000); sound.ring(PADS[count][answer][1], 1.6, 0.8) })
    later(1750, () => { ended = clock; set('over') })
    tell()
  }
  function toReady() {
    if (host.current.count !== count) { count = host.current.count; glasses = []; if (lay) refit() }
    game = null
    plan = []
    lamps = []
    answer = bad = -1
    glasses.forEach((g) => { g.hold = -1 })
    phase = 'ready'
    say('ready')
    set('ready')
    tell()
  }

  // ── Mouse, fingers, keys ──
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return glassAt(lay, ((e.clientX - r.left) / r.width) * lay.w, ((e.clientY - r.top) / r.height) * lay.h) }
  const down = (e) => { if (e.button) return; e.preventDefault(); touch(spot(e)) }
  const move = (e) => { over = e.pointerType === 'mouse' ? spot(e) : -1 }
  const leave = () => { over = -1 }

  // ── Picture ──
  function draw() {
    if (!lay || !bar) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(bar, 0, 0)
    ctx.setTransform(k, 0, 0, k, 0, 0)
    if (dusk > 0.01) { ctx.fillStyle = `rgba(6,3,8,${dusk * 0.62})`; ctx.fillRect(0, 0, lay.w, lay.h) }
    drawSign()
    const free = phase === 'turn' || mode === 'ready'
    ctx.globalCompositeOperation = 'screen'
    for (const g of glasses) if (g.glow > 0.01) { const s = lay.scale * 0.85; ctx.globalAlpha = g.glow * g.wide; ctx.drawImage(g.light, g.x - s, g.y - s, s * 2, s * 2) }
    ctx.globalCompositeOperation = 'source-over'
    glasses.forEach((g, i) => {
      const a = clock - g.hit, still = calm.matches ? 0 : Math.exp(-a / 240), shake = Math.sin(a / 7.5) * still * lay.scale * 0.0045 * (phase === 'wrong' && i === hand.i ? 3.2 : 1)
      const x = g.X + shake, high = g.h * 0.55
      ctx.globalAlpha = 1
      if (!(lay.two && g.row === 0)) ctx.drawImage(g.dimBelow, x, g.Y + g.h - g.h * 0.012, g.w, high)
      if (g.glow > 0.01 && !(lay.two && g.row === 0)) { ctx.globalAlpha = g.glow; ctx.drawImage(g.litBelow, x, g.Y + g.h - g.h * 0.012, g.w, high) }
      ctx.globalAlpha = 1
      ctx.drawImage(g.dim, x, g.Y, g.w, g.h)
      if (g.glow > 0.01) { ctx.globalAlpha = g.glow; ctx.drawImage(g.lit, x, g.Y, g.w, g.h) }
      ctx.globalAlpha = 1
      extras(g, x)
      if (still > 0.02) quiver(g, shake, a, still)
      if (free && over === i && g.glow < 0.4) { ctx.strokeStyle = 'rgba(255,240,206,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(g.x, g.y, lay.scale * lay.disc * 1.1, lay.scale * lay.disc * 1.1 * SLANT * 1.15, 0, 0, 7); ctx.stroke() }
      if (host.current.keyed) number(g, i, free)
    })
    drawSpoon()
    drawLamps()
  }
  // Rings on the drink, wider and fainter, and the sound leaving the rim.
  const quiver = (g, dx, a, still) => {
    const { x, y, rx, ry } = g.top, c = g.tint.map((v) => Math.round(v + (255 - v) * 0.7)).join(',')
    ctx.lineWidth = Math.max(0.8, lay.scale * 0.004)
    for (let r = 0; r < 4; r++) {
      const t = ((a / 300 + r / 4) % 1)
      ctx.strokeStyle = `rgba(${c},${still * (1 - t) * 0.95})`
      ctx.beginPath(); ctx.ellipse(x + dx, y, rx * (0.12 + t * 0.84), ry * (0.12 + t * 0.84), 0, 0, 7); ctx.stroke()
    }
    const t = clamp(a / 420)
    if (t < 1) for (const side of [-1, 1]) for (let r = 0; r < 2; r++) {
      const far = rx * 1.15 + lay.scale * (0.05 + r * 0.07 + t * 0.12)
      ctx.strokeStyle = `rgba(${c},${(1 - t) * (0.6 - r * 0.22)})`; ctx.lineWidth = lay.scale * 0.009 * (1 - t * 0.6)
      ctx.beginPath(); ctx.arc(x, g.rim + lay.scale * 0.06, far, side > 0 ? -0.5 : Math.PI - 0.5, side > 0 ? 0.5 : Math.PI + 0.5); ctx.stroke()
    }
  }
  // What a bartender adds.
  const extras = (g, x) => {
    const what = KINDS[g.name].garnish, u = lay.scale, { rx, ry, y } = g.top, X = x + g.w / 2
    if (what === 'bubbles') {
      ctx.fillStyle = 'rgba(255,248,214,0.85)'
      for (let b = 0; b < 16; b++) {
        const t = ((calm.matches ? 0 : clock * 0.00026) * (1 + (b % 5) * 0.12) + b * 0.137) % 1, high = g.h * 0.56, bx = X + Math.sin(b * 2.4 + t * 5) * rx * (0.18 + (b % 4) * 0.17) * (0.35 + t * 0.65)
        ctx.globalAlpha = Math.min(1, t * 5) * (0.35 + g.glow * 0.6); ctx.beginPath(); ctx.arc(bx, y + high * (1 - t), u * (0.0035 + t * 0.005), 0, 7); ctx.fill()
      }
      ctx.globalAlpha = 1
    } else if (what === 'ice') {
      for (const [dx, dy, s, turn] of [[-0.36, 0.34, 0.105, -0.25], [0.3, 0.52, 0.115, 0.35]]) {
        const bob = calm.matches ? 0 : Math.sin(clock / 1100 + dx * 9) * u * 0.004
        ctx.save(); ctx.translate(X + dx * rx, y + dy * u * 0.16 + bob); ctx.rotate(turn + (calm.matches ? 0 : Math.sin(clock / 1500 + dx) * 0.04))
        const q = s * u, l = ctx.createLinearGradient(-q, -q, q, q)
        l.addColorStop(0, 'rgba(255,255,255,0.72)'); l.addColorStop(0.4, `rgba(190,220,255,${0.18 + g.glow * 0.3})`); l.addColorStop(1, 'rgba(220,238,255,0.42)')
        ctx.fillStyle = l; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = u * 0.005
        ctx.beginPath(); ctx.roundRect(-q * 0.7, -q * 0.7, q * 1.4, q * 1.4, q * 0.26); ctx.fill(); ctx.stroke()
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(-q * 0.4, -q * 0.2); ctx.lineTo(q * 0.1, q * 0.4); ctx.stroke()
        ctx.restore()
      }
    } else if (what === 'olive') {
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#e8c88e'; ctx.lineWidth = u * 0.009
      ctx.beginPath(); ctx.moveTo(X - rx * 0.34, y + u * 0.1); ctx.lineTo(X + rx * 1.18, y - u * 0.2); ctx.stroke()
      for (const [t, r] of [[0.18, 0.033], [0.4, 0.031]]) {
        const ox = X - rx * 0.34 + rx * 1.52 * t, oy = y + u * (0.1 - 0.3 * t), o = ctx.createRadialGradient(ox - u * 0.01, oy - u * 0.012, 0, ox, oy, u * r)
        o.addColorStop(0, '#d9ea8c'); o.addColorStop(0.5, '#8fa53c'); o.addColorStop(1, '#46561a')
        ctx.fillStyle = o; ctx.beginPath(); ctx.ellipse(ox, oy, u * r * 1.15, u * r * 0.9, -0.5, 0, 7); ctx.fill()
        ctx.fillStyle = '#e0492f'; ctx.beginPath(); ctx.arc(ox + u * r * 0.85, oy - u * r * 0.42, u * r * 0.3, 0, 7); ctx.fill()
      }
    } else if (what === 'straw') {
      ctx.lineCap = 'butt'
      const a = [X - rx * 0.3, y + ry], b = [X + rx * 1.25, y - u * 0.3]
      ctx.strokeStyle = '#f6efe2'; ctx.lineWidth = u * 0.026; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke()
      ctx.strokeStyle = '#e2476b'; ctx.setLineDash([u * 0.02, u * 0.026]); ctx.stroke(); ctx.setLineDash([])
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = u * 0.005; ctx.beginPath(); ctx.moveTo(a[0] - u * 0.007, a[1]); ctx.lineTo(b[0] - u * 0.007, b[1]); ctx.stroke()
    }
  }
  const number = (g, i, free) => {
    const r = Math.max(9, lay.scale * 0.036), y = g.y + lay.scale * 0.1
    ctx.globalAlpha = free ? 1 : 0.55
    ctx.fillStyle = 'rgba(14,8,10,0.86)'; ctx.strokeStyle = 'rgba(255,224,170,0.7)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.roundRect(g.x - r, y - r, r * 2, r * 2, r * 0.45); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#ffeecb'; ctx.font = `700 ${r * 1.3}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, g.x, y + r * 0.08)
    ctx.globalAlpha = 1
  }
  const drawSpoon = () => {
    const a = clock - hand.at, g = glasses[hand.i]
    if (!g || a > 380) return
    const u = lay.scale, back = calm.matches ? 0.25 : ease((a - 30) / 260), out = 1 - ease((a - 200) / 180), x = g.x + g.top.rx * 0.98 + u * (0.012 + back * 0.09), y = g.rim + u * (0.05 - back * 0.05)
    ctx.save()
    ctx.globalAlpha = out
    ctx.translate(x, y); ctx.rotate(-0.62 - back * 0.3)
    const metal = ctx.createLinearGradient(0, -u * 0.03, 0, u * 0.03)
    metal.addColorStop(0, '#ffffff'); metal.addColorStop(0.35, '#c4ccd8'); metal.addColorStop(0.6, '#6d7686'); metal.addColorStop(1, '#e6ebf3')
    ctx.fillStyle = metal; ctx.strokeStyle = 'rgba(24,22,34,0.55)'; ctx.lineWidth = u * 0.004
    ctx.beginPath(); ctx.moveTo(u * 0.09, -u * 0.009); ctx.quadraticCurveTo(u * 0.3, -u * 0.012, u * 0.44, -u * 0.02); ctx.quadraticCurveTo(u * 0.485, 0, u * 0.44, u * 0.02); ctx.quadraticCurveTo(u * 0.3, u * 0.012, u * 0.09, u * 0.009); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.ellipse(u * 0.052, 0, u * 0.055, u * 0.032, 0, 0, 7); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(u * 0.04, -u * 0.012, u * 0.024, u * 0.007, -0.1, 0, 7); ctx.fill()
    ctx.restore()
  }
  const drawSign = () => {
    const { x, y } = lay.sign, t = calm.matches ? 1 : clamp((clock - signAt) / 200)
    const put = (name, a) => { const c = signs[name]; if (!c || a <= 0) return; ctx.globalAlpha = a; ctx.drawImage(c, x - c.width / k / 2, y - c.height / k / 2, c.width / k, c.height / k) }
    ctx.globalCompositeOperation = 'screen'
    if (signWas && t < 1) put(signWas, 1 - t)
    put(sign, t)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
  // One lamp in the brass rail for each note: lit when it was heard or played.
  const drawLamps = () => {
    const n = game?.notes.length ?? 0, edge = Math.max(9, lay.h * 0.026), y = lay.front + edge / 2, r = edge * 0.33
    if (!n) return
    const step = Math.min(r * 5.4, (lay.w * 0.92) / n), x0 = lay.w / 2 - ((n - 1) * step) / 2
    for (let i = 0; i < n; i++) {
      const x = x0 + i * step, on = lamps[i] !== undefined ? 1 : 0, wrong = phase === 'wrong' && i === bad
      ctx.fillStyle = '#2a1408'; ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, 7); ctx.fill()
      ctx.fillStyle = wrong ? '#ff5a5a' : on ? '#fff3cf' : '#7a4c22'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill()
      if (!on && !wrong) continue
      const l = ctx.createRadialGradient(x, y, 0, x, y, r * 4.4), hue = wrong ? '255,70,70' : '255,206,120'
      l.addColorStop(0, `rgba(${hue},0.75)`); l.addColorStop(1, `rgba(${hue},0)`)
      ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = l; ctx.beginPath(); ctx.arc(x, y, r * 4.4, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'
    }
  }

  // ── Clock ──
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(100, now - last)
    last = now
    if (mode === 'paused' || gone <= 0) return
    if ((mode === 'over' || mode === 'won') && clock - ended > 3000) return
    clock += gone
    const due = plan.filter(([at]) => at <= clock).sort((a, b) => a[0] - b[0])
    plan = plan.filter(([at]) => at > clock)
    for (const [, go] of due) go()
    const turn = glasses[Math.floor(clock / 1300) % glasses.length] // while it waits, one glass after the other
    for (const g of glasses) {
      // On at once, off slowly: one note is told from the next by the dip between.
      const to = clock < g.hold ? 1 : mode === 'ready' && !calm.matches && turn === g ? 0.55 : 0
      g.glow += (to - g.glow) * (1 - Math.exp(-gone / (to === 1 ? (calm.matches ? 60 : 16) : to ? 260 : phase === 'wrong' ? 260 : 105)))
    }
    dusk += ((phase === 'wrong' ? 1 : 0) - dusk) * (1 - Math.exp(-gone / 160))
    draw()
  }

  const heard = [[canvas, 'pointerdown', down], [canvas, 'pointermove', move], [canvas, 'pointerleave', leave]]
  heard.forEach(([on, what, does]) => on.addEventListener(what, does))
  // Notes nobody could see or hear are played again.
  const back = () => { if (!document.hidden && mode === 'playing' && phase === 'watch') { glasses.forEach((g) => { g.hold = -1 }); showNotes(900) } }
  document.addEventListener('visibilitychange', back)
  // The very first picture can fail, as when there is no graphics memory for a moment: then the next frame tries again.
  const first = (now) => {
    raf = requestAnimationFrame(first)
    last = now
    refit()
    toReady()
    cancelAnimationFrame(raf)
    frame(now)
  }
  raf = requestAnimationFrame(first)
  document.fonts?.ready.then(() => { if (lay && bar) { signs = Object.fromEntries(Object.entries(SIGNS).map(([name, [text, rgb]]) => [name, neon(text, lay.sign.size, rgb, k)])) } })

  return {
    begin, toReady, goOn,
    pause() {
      if (mode === 'playing' && phase !== 'wrong') { glasses.forEach((g) => { g.hold = -1 }); set('paused') } else if (mode === 'paused') { set('playing'); if (phase === 'watch') showNotes(700) }
    },
    press(key) {
      if (mode === 'over') { if (key === 'Enter' && clock - ended > 500) host.current.onAgain(); return }
      if (mode === 'won') { if (key === 'Enter' && clock - ended > 500) host.current.onGoOn(); return }
      const i = Number(key) - 1
      if (i >= 0 && i < count) touch(i)
      else if (mode === 'ready' && (key === 'Enter' || key === ' ')) begin()
    },
    close() {
      cancelAnimationFrame(raf)
      stop()
      document.removeEventListener('visibilitychange', back)
      heard.forEach(([on, what, does]) => on.removeEventListener(what, does))
    },
  }
}

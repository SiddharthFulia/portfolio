// The board of Tetris: hands, loop, picture and sound around the engine.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, keys, onMode, onShow, onPlaces }
//   board.begin(wait)   a new game; with `wait` it starts at the first move
//   board.toggle()      pause, go on          board.key(name)   a key was pressed
//   board.goOn()        after the win
//
// modes: ready (the first piece hangs in the chute), playing, paused, won, over;
// cheer, which the page does not hear of: the goal is reached, the card comes in a moment
import { glow, say, stamps } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { ABOVE, ALL, COLS, SHAPES, busy, cellsOf, fallTime, hard, hits, hold, landsAt, linksOf, newGame, shift, soft, step, turn } from './engine.js'
import { C, GLASS, drawCell, drawGhost, drawShape } from './glass.js'
import { H, MOUTH, W, drawFire, drawGauge, flameOf, layout, nextHeight, paintWorks } from './works.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
// A held key: one step at once, a short wait, then even steps. Milliseconds.
const HELD = { side: [165, 42], down: [130, 34] }
const LINES = ['', '', 'Double', 'Triple', 'Tetris']
const links = Object.fromEntries(Object.entries(SHAPES).map(([type, turns]) => [type, turns.map((cells) => cells.map(([x, y]) => linksOf(cells, x, y)))]))
// A new piece begins above the mouth and falls two rows before one would see it.
// It is shown at the mouth meanwhile, if there is room: where it is and when it
// locks stay what they are.
const seenAt = (s) => { let y = s.piece.y; while (y < ABOVE && !hits(s.board, s.piece, 0, y + 1 - s.piece.y)) y++; return y }
const near = (from, to, ms, dt) => to + (from - to) * Math.exp(-dt / ms)

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), stamp = stamps()
  let plan = null, view = null, scale = 0
  let s, mode = 'ready', last = 0, raf = 0, time = 0
  let look = null       // what the engine does not know: where things are on their way
  let shown = '', told = 0
  const held = { dir: 0, ms: 0, done: 0, down: false, downMs: 0, downDone: 0 }

  const fit = (wide, high) => { plan = layout(wide, high); return plan.box }
  view = stageCanvas(canvas, W, H, { box: fit, up: 0, redraw: () => { places(); draw() } })
  const places = () => {
    const px = (v) => v / view.dot, { hold: h, next: n } = plan
    host.current.onPlaces({ hold: { left: px(h.x - view.left), top: px(h.y - view.top), width: px(h.w), height: px(h.h) }, well: { left: px(-view.left), top: px(H * 0.24 - view.top), width: px(W) }, next: px(n.x - view.left) })
  }

  /* ── A new game ──────────────────────────────────── */
  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const begin = (wait) => {
    s = newGame(host.current.cfg)
    look = { x: s.piece.x, y: seenAt(s) - 1, turned: 0, hot: 1, sag: 0, vs: 0, side: 0, vside: 0, drop: Array(ALL).fill(0), fast: Array(ALL).fill(0), bits: [], runs: [], trails: [], fill: 0, flare: 0, queue: 0, held: 0, cold: 0, danger: 0, cheer: 0, swept: 0, words: null, risen: null }
    held.dir = 0; held.down = false
    feel.clear()
    setMode(wait ? 'ready' : 'playing')
    show(true)
  }

  const show = (now) => {
    const t = performance.now()
    if (!now && t - told < 90) return
    const ui = { score: s.score, level: s.level, lines: s.lines, held: s.held, heldUsed: s.heldUsed, fours: s.fours, longest: s.longest, won: s.won, melts: s.melts }
    const text = JSON.stringify(ui)
    if (text === shown) return
    shown = text; told = t
    host.current.onShow(ui)
  }

  /* ── What happened: seen and heard ───────────────── */
  const clink = (f, gain = 0.03, dur = 0.09) => { sfx.beep({ freq: f, type: 'sine', dur, gain }); sfx.beep({ freq: f * 2.76, type: 'sine', dur: dur * 0.5, gain: gain * 0.4 }) }
  const enter = () => { look.x = s.piece.x; look.y = seenAt(s) - (calm.matches ? 0 : 1); look.turned = 0; look.hot = 1; look.queue = 1; held.downMs = -HELD.down[0]; held.downDone = 1 }
  let dropped = 0
  const on = {
    move() { sfx.beep({ freq: 520, type: 'sine', dur: 0.03, gain: 0.028, sweep: -120 }) },
    turn(dir) { look.turned = calm.matches || s.piece.type === 'O' ? 0 : -dir; clink(dir > 0 ? 980 : 880, 0.022, 0.06) },
    soft() { sfx.beep({ freq: 300, type: 'sine', dur: 0.025, gain: 0.02 }) },
    rest() { clink(640, 0.016, 0.05) },
    drop(d) {
      dropped = d
      if (d > 1 && !calm.matches) for (const x of new Set(cellsOf(s.piece).map(([c]) => c))) {
        const foot = Math.max(...cellsOf(s.piece).filter(([c]) => c === x).map(([, y]) => y))
        look.trails.push({ x, to: foot - ABOVE, from: foot - ABOVE - d, t: 0, color: GLASS[s.piece.type][0] })
      }
    },
    lock(cells, rows) {
      const { type } = s.piece, hard = Math.min(1, dropped / 12), foot = Math.max(...cells.map(([, y]) => y)), under = cells.filter(([, y]) => y === foot)
      cells.forEach(([x, y]) => look.bits.push({ x, y, links: linksOf(cells, x, y), t: 0 }))
      if (!rows) { sfx.beep({ freq: 150, type: 'sine', dur: 0.09, gain: 0.07 + hard * 0.07, sweep: -70 }); clink(1500 + 'IOTSZLJ'.indexOf(type) * 90, 0.018 + hard * 0.014, 0.1) }
      if (dropped) {
        if (!calm.matches) look.vs += 0.35 + hard * 1.1
        sfx.noise({ dur: 0.05, gain: 0.05 + hard * 0.04, filterFreq: 1500 }); sfx.buzz(8)
        const xs = under.map(([x]) => x), y = (foot - ABOVE + 1) * C
        for (const [x, dir] of [[Math.min(...xs) * C, Math.PI * 1.08], [(Math.max(...xs) + 1) * C, -Math.PI * 0.08]]) feel.sparks(x, y - 2, { color: [GLASS[type][0], '#ffffff'], n: 3 + Math.round(hard * 4), speed: 1.4 + hard * 1.6, size: 1.7, life: 18, dir, wide: 0.7, fall: 0.03 })
      }
      dropped = 0
    },
    clear({ rows, won, tSpin, again, combo, cells }) {
      const n = rows.length, flame = flameOf(s.level), big = n === 4 || tSpin === 2, x = W / 2
      look.swept = cells.reduce((m, [cx]) => m + cx, 0) / 4
      for (const row of rows) for (let c = 0; c < COLS; c++) feel.sparks((c + 0.5) * C, (row - ABOVE + 0.5) * C, { color: [flame[0], flame[1], GLASS[s.board[row][c].type][0]], n: n === 4 ? 3 : 2, speed: 2.2 + n * 0.5, size: 2.2, life: 30, fall: 0.07 })
      if (!calm.matches) rows.forEach((row, i) => [0, 1].forEach((side) => look.runs.push({ side, y: (row - ABOVE + 0.5) * C, v: 1, wait: 60 + (n - i) * 40 })))
      // The words rise from the row and take the place of the last ones. A new level is told above them.
      const words = tSpin ? `${tSpin === 1 ? 'Small ' : ''}T-spin${n ? ` ${['', 'single', 'double', 'triple'][n]}` : ''}` : LINES[n], extra = [again && 'Back to back', combo > 0 && `${combo + 1} in a row`].filter(Boolean).join(', ')
      const first = (n ? rows[0] : cells[0][1]) - ABOVE, rises = look.risen || s.lines % 10 + n >= 10
      look.words = { t: 0, life: big ? 1400 : 970, y: Math.max(rises ? H * 0.48 : 110, first * C - (extra ? 34 : 12)), lines: [[words, -28, flame[1], big ? 40 : 29], [`+${won.toLocaleString()}`, 0, '#ffffff', 22], [extra, 22, '#ffffff', 16]].filter(([text]) => text) }
      look.flare = Math.max(look.flare, n === 4 ? 1 : 0.18 + n * 0.1)
      if (n === 4) { feel.knock(2.2); sfx.buzz(45); [523, 659, 784, 1047, 1319].forEach((f, i) => sfx.beep({ freq: f, type: 'triangle', dur: 0.5, gain: 0.06, delay: i * 0.045 })); sfx.noise({ dur: 0.6, gain: 0.07, filterFreq: 5200, sweep: -4200 }) } else if (n) {
        const from = Math.min(10, Math.max(0, combo) * 2)
        for (let i = 0; i <= n; i++) sfx.beep({ freq: 523.25 * 2 ** ([0, 4, 7, 11, 12, 16, 19, 23, 24, 28, 31, 35, 36, 40][from + i] / 12), type: 'triangle', dur: 0.26, gain: 0.06, delay: i * 0.05 })
        sfx.noise({ dur: 0.28, gain: 0.05, filterFreq: 6200, sweep: -3600 }); sfx.buzz(14)
      } else sfx.coin()
    },
    gone(rows) {
      look.bits = []
      // Every row that stood above falls as far as rows are gone below it.
      const way = [], left = []
      for (let y = ALL - 1; y >= 0; y--) if (!rows.includes(y)) left.push(y)
      for (let y = ALL - 1, i = 0; y >= 0; y--, i++) way[y] = i < left.length ? (y - left[i]) * C + look.drop[left[i]] : 0
      look.drop = calm.matches ? Array(ALL).fill(0) : way
      look.fast = Array(ALL).fill(0)
      look.landing = !calm.matches && s.board.some((r, y) => way[y] && r.some(Boolean))
    },
    level(n) {
      sfx.level()
      look.flare = 0.8; look.fill = 1; look.emptied = true
      look.risen = { t: 0, life: 1500, y: H * 0.3, lines: [[`Level ${n}`, 0, flameOf(n)[1], 44]] }
      feel.ring(W / 2, H * 0.3 - 14, { color: flameOf(n)[0], r: 150, life: 40, width: 5 })
      show(true)
    },
    piece: enter,
    hold() { enter(); look.held = 1; sfx.slide(); clink(720, 0.02) },
    melt(rows, left) {
      const flame = flameOf(s.level)
      for (const row of rows) for (let c = 0; c < COLS; c++) if (s.board[row][c]) feel.sparks((c + 0.5) * C, (row - ABOVE + 0.5) * C, { color: [flame[0], flame[1]], n: 2, speed: 3, size: 2.2, life: 34, fall: 0.07 })
      look.flare = 1
      look.words = { t: 0, life: 2200, y: H * 0.34, lines: [['The furnace helps', -26, flame[1], 28], [left ? `${left} more ${left === 1 ? 'time' : 'times'}` : 'That was the last time', 2, '#ffffff', 17]] }
      sfx.noise({ dur: 0.9, gain: 0.09, filterFreq: 900, sweep: 2600 }); sfx.level(); sfx.buzz(45); feel.knock(1.6)
    },
    goal() {
      mode = 'cheer'
      look.words = null
      look.flare = 1
      look.risen = { t: 0, life: 1700, y: H * 0.34, lines: [[`${s.cfg.goal} rows`, 0, flameOf(s.level)[1], 44]] }
      for (const x of [0.2, 0.5, 0.8]) feel.sparks(W * x, H * 0.42, { color: [flameOf(s.level)[0], flameOf(s.level)[1], '#ffffff'], n: 16, speed: 4.4, size: 2.6, life: 60, fall: 0.06 })
      feel.ring(W / 2, H * 0.34 - 14, { color: flameOf(s.level)[0], r: 190, life: 46, width: 6 })
      ;[523, 659, 784, 1047, 1319, 1568].forEach((f, i) => sfx.beep({ freq: f, type: 'triangle', dur: 0.6, gain: 0.06, delay: 0.1 + i * 0.08 }))
    },
    over() { look.dying = 0; sfx.death(); sfx.buzz(90); feel.knock(2) },
  }
  const tell = (what, ...more) => on[what]?.(...more)

  /* ── Hands ───────────────────────────────────────── */
  const start = () => { if (mode === 'ready') { setMode('playing'); return true } return mode === 'playing' }
  const wall = (dir) => { if (!busy(s) && hits(s.board, s.piece, dir, 0) && !calm.matches) look.vside += dir * 0.5 }
  const key = (k) => {
    if (k === ' ' && document.activeElement?.closest?.('button, a')) return
    const dir = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0
    if (!dir && !['ArrowDown', 'ArrowUp', 'x', 'z', ' ', 'c', 'Shift', 'Enter'].includes(k)) return
    const was = mode
    if (!start()) return
    if (dir) { held.dir = dir; held.ms = held.done = 0; if (!shift(s, dir, tell)) wall(dir) }
    else if (k === 'ArrowDown') { held.down = true; held.downMs = held.downDone = 0; soft(s, tell) }
    else if (k === 'ArrowUp' || k === 'x') turn(s, 1, tell)
    else if (k === 'z') turn(s, -1, tell)
    else if (k === ' ' && was === 'playing') hard(s, tell)
    else if (k === 'c' || k === 'Shift') hold(s, tell)
  }
  const hands = (dt) => {
    const { current: down } = host.current.keys
    if (held.dir && !down[held.dir < 0 ? 'ArrowLeft' : 'ArrowRight']) {
      held.dir = down.ArrowLeft ? -1 : down.ArrowRight ? 1 : 0 // the other key may still be held
      held.ms = HELD.side[0]; held.done = 0
    }
    if (held.dir) {
      held.ms += dt
      for (const due = Math.floor((held.ms - HELD.side[0]) / HELD.side[1]) + 1; held.done < due; held.done++) if (!shift(s, held.dir, tell)) { held.done = due; break }
    }
    held.down &&= !!down.ArrowDown
    if (held.down && !busy(s)) {
      held.downMs += dt
      const each = Math.min(HELD.down[1], fallTime(s.level)), { id } = s.piece
      for (const due = Math.floor((held.downMs - HELD.down[0]) / each) + 1; held.downDone < due && s.piece.id === id && !busy(s); held.downDone++) if (s.rested > 120 || !hits(s.board, s.piece, 0, 1)) soft(s, tell) // time to push it under something
    }
  }

  // A finger or the mouse, anywhere on the stage: the piece goes along column by
  // column, a tap turns it, a flick down or up drops it.
  let touch = null
  const press = (e) => {
    if (e.button || e.target.closest?.('button')) return
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: e.timeStamp, way: '', trail: [[e.timeStamp, e.clientY]], began: mode === 'ready' }
    start()
  }
  const drag = (e) => {
    if (!touch || e.pointerId !== touch.id || mode !== 'playing') return
    const cell = Math.max(17, (C / view.dot) * 0.86)
    touch.trail.push([e.timeStamp, e.clientY])
    if (touch.trail.length > 6) touch.trail.shift()
    if (touch.way !== 'down') while (Math.abs(e.clientX - touch.x) >= cell) {
      const dir = Math.sign(e.clientX - touch.x)
      touch.x += dir * cell; touch.y = e.clientY; touch.way = 'side'
      if (!shift(s, dir, tell)) wall(dir)
    }
    if (e.clientY - touch.y0 < -46 && touch.way === '') { touch = null; hard(s, tell); return }
    while (e.clientY - touch.y >= cell * (touch.way === 'side' ? 2 : 1)) {
      touch.y += cell; touch.x = e.clientX; touch.way = 'down'
      if (busy(s) || hits(s.board, s.piece, 0, 1)) break
      soft(s, tell)
    }
  }
  const release = (e) => {
    if (!touch || e.pointerId !== touch.id) return
    const { way, at, x0, y0, trail, began } = touch, [t0, yOld] = trail[0], quick = (e.clientY - yOld) / Math.max(8, e.timeStamp - t0)
    touch = null
    if (mode !== 'playing' || e.type === 'pointercancel') return
    if (e.clientY - y0 > 40 && quick > 0.85) hard(s, tell)
    else if (!way && !began && e.timeStamp - at < 280 && Math.hypot(e.clientX - x0, e.clientY - y0) < 14) turn(s, 1, tell)
  }

  /* ── One frame ───────────────────────────────────── */
  const settle = (dt) => {
    const p = s.piece, n = dt / (1000 / 60), still = calm.matches
    look.x = still ? p.x : near(look.x, p.x, 24, dt)
    look.y = still ? seenAt(s) : near(look.y, seenAt(s), look.hot > 0.7 ? 46 : 26, dt)
    look.turned = near(look.turned, 0, 26, dt); if (Math.abs(look.turned) < 0.01) look.turned = 0
    look.hot = Math.max(0, look.hot - dt / 420)
    look.vs = (look.vs - look.sag * 0.24 * n) * 0.72 ** n; look.sag += look.vs * n
    look.vside = (look.vside - look.side * 0.24 * n) * 0.72 ** n; look.side += look.vside * n
    look.queue = Math.max(0, look.queue - dt / 150)
    look.held = Math.max(0, look.held - dt / 190)
    look.flare = Math.max(0, look.flare - dt / 1100)
    for (const what of ['words', 'risen']) if (look[what] && (look[what].t += dt) >= look[what].life) look[what] = null
    for (const b of look.bits) b.t += dt
    look.bits = look.bits.filter((b) => b.t < 190)
    for (const b of look.trails) b.t += dt
    look.trails = look.trails.filter((b) => b.t < 200)
    if (look.landing) {
      let moving = false, hit = false
      for (let y = 0; y < ALL; y++) if (look.drop[y] > 0) {
        look.fast[y] += 0.95 * n; look.drop[y] -= look.fast[y] * n
        if (look.drop[y] <= 0) { look.drop[y] = 0; hit = true } else moving = true
      }
      if (hit) { look.vs += 0.7; sfx.beep({ freq: 120, type: 'sine', dur: 0.1, gain: 0.09, sweep: -50 }) }
      look.landing = moving
    }
    for (const r of look.runs) { if (r.wait > 0) r.wait -= dt; else { r.v += 0.9 * n; r.y += r.v * n } }
    const arrived = look.runs.length
    look.runs = look.runs.filter((r) => r.y < H + 6)
    const to = (s.lines % 10) / 10
    if (look.emptied && look.fill > 0.97 && !look.runs.length) look.emptied = false
    if (!look.runs.length && !look.emptied) look.fill = still ? to : near(look.fill, to, 170, dt)
    if (arrived && !look.runs.length) sfx.beep({ freq: 260, type: 'sine', dur: 0.12, gain: 0.03, sweep: 160 })
    const top = s.board.findIndex((r) => r.some(Boolean)), high = top < 0 ? 0 : Math.max(0, Math.min(1, (8 - (top - ABOVE)) / 5))
    look.danger = near(look.danger, high, 260, dt)
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(100, now - last)
    last = now
    if (mode === 'paused' || mode === 'won' || mode === 'over' || dt <= 0) return
    time += dt
    const n = feel.steps(dt / (1000 / 60))
    if (mode === 'playing' && !s.over && n) { hands(dt); step(s, dt, tell) }
    if (s.over) {
      look.dying += dt
      look.cold = Math.min(1, look.dying / 850)
      if (look.dying > (calm.matches ? 250 : 1250)) { draw(); show(true); setMode('over'); return }
    }
    if (mode === 'cheer' && (look.cheer += dt) > 1400) { draw(); show(true); setMode('won'); return }
    settle(dt)
    draw()
    show(false)
  }

  /* ── The picture ─────────────────────────────────── */
  const label = (text, x, y, size, align = 'left', color = '#c3cbd8') => {
    ctx.font = `600 ${Math.max(size, 12 * view.dot)}px Poppins, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillText(text, x, y + 1.2); ctx.fillStyle = color; ctx.fillText(text, x, y)
  }
  const spoken = ({ t, life, y, lines }) => {
    const part = t / life, up = calm.matches ? 0 : (1 - (1 - part) ** 2) * 46, grown = calm.matches ? 1 : Math.min(1, 0.7 + t / 380)
    ctx.globalAlpha = Math.min(1, (1 - part) / 0.3)
    for (const [text, down, color, size] of lines) say(ctx, text, W / 2, y + down - up, color, size * grown, 800)
    ctx.globalAlpha = 1
  }
  // A piece on show: in the middle of x, y, its cells `size` large.
  const shownPiece = (type, x, y, size, alpha = 1) => {
    const cells = SHAPES[type][0], xs = cells.map(([a]) => a), ys = cells.map(([, b]) => b), k = size / C
    ctx.save()
    ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = alpha
    const ox = -((Math.min(...xs) + Math.max(...xs) + 1) / 2) * C, oy = -((Math.min(...ys) + Math.max(...ys) + 1) / 2) * C
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    for (const [a, b] of cells) ctx.fillRect(ox + a * C + 3, oy + b * C + 5, C, C)
    cells.forEach(([a, b], i) => drawCell(ctx, stamp, type, links[type][0][i], ox + a * C, oy + b * C, i % 3))
    ctx.restore()
  }
  const racks = (flame) => {
    const { hold: h, next: n } = plan, many = Math.max(0, s.cfg.previewCount ?? 3), first = Math.max(15, 12 * view.dot)
    ctx.globalCompositeOperation = 'lighter'
    glow(ctx, h.x + h.w / 2, h.y + h.h * 0.62, h.w * 0.62, flame[0], 0.17)
    if (many) glow(ctx, n.x + n.w / 2, n.y + 28 + n.first / 2, n.w * 0.72, flame[0], 0.24)
    ctx.globalCompositeOperation = 'source-over'
    label('Hold', h.x + 10, h.y + 9 + first * 0.72, 15)
    if (!plan.upright) label('C', h.x + h.w - 11, h.y + 9 + first * 0.72, 15, 'right', '#8f99a9')
    const hy = h.y + 14 + first * 0.5 + (h.h - 22 - first * 0.5) / 2
    if (s.held) shownPiece(s.held, h.x + h.w / 2, hy - look.held * 7, h.cell, s.heldUsed ? 0.42 : 1)
    else { ctx.strokeStyle = 'rgba(195,203,216,0.3)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.roundRect(h.x + h.w / 2 - h.cell * 1.5, hy - h.cell * 0.9, h.cell * 3, h.cell * 1.8, 5); ctx.stroke(); ctx.setLineDash([]) }
    if (!many) return
    label('Next', n.x + 10, n.y + 9 + first * 0.72, 15)
    ctx.save()
    ctx.beginPath(); ctx.rect(n.x, n.y + 12 + first * 0.7, n.w, nextHeight(n, many)); ctx.clip()
    const slide = look.queue ** 2
    let y = n.y + 30
    for (let i = 0; i < many; i++) {
      const room = i ? n.more : n.first, size = i ? n.small : n.cell
      if (i) { ctx.fillStyle = 'rgba(190,205,230,0.14)'; ctx.fillRect(n.x + 10, y - 1, n.w - 20, 1) }
      if (s.queue[i]) shownPiece(s.queue[i], n.x + n.w / 2, y + room / 2 + slide * room, size - slide * (i ? 0 : n.cell - n.small), i ? 0.86 : 1)
      y += room
    }
    ctx.restore()
  }
  // Where the piece will land, and the columns down to it.
  const landing = () => {
    const p = s.piece, cells = SHAPES[p.type][p.rot], own = links[p.type][p.rot], [light] = GLASS[p.type], to = landsAt(s), ghost = to - ABOVE
    if (to > seenAt(s)) {
      const cols = [...new Set(cells.map(([x]) => x))]
      const from = Math.max(0, (look.y - ABOVE + 1) * C), end = (ghost + 1) * C, fall = ctx.createLinearGradient(0, from, 0, end)
      fall.addColorStop(0, `${light}1f`); fall.addColorStop(1, `${light}05`)
      ctx.fillStyle = fall
      if (end > from) ctx.fillRect((p.x + Math.min(...cols)) * C, from, cols.length * C, end - from)
      cells.forEach(([x, y], i) => { if (y + ghost >= 0) drawGhost(ctx, stamp, p.type, own[i], (p.x + x) * C, (ghost + y) * C) })
    }
  }
  const active = () => {
    const p = s.piece, cells = SHAPES[p.type][p.rot], own = links[p.type][p.rot]
    const x = look.x * C, y = (look.y - ABOVE) * C, [px, py] = p.type === 'I' ? [C, C] : [C / 2, C / 2]
    glow(ctx, x + C / 2, y + C / 2, 74, GLASS[p.type][1], 0.3)
    ctx.save()
    ctx.translate(x + px, y + py)
    if (look.turned) ctx.rotate((look.turned * Math.PI) / 2)
    ctx.translate(-px, -py)
    ctx.fillStyle = 'rgba(0,0,0,0.34)'
    for (const [a, b] of cells) ctx.fillRect(a * C + 3, b * C + 5, C, C)
    cells.forEach(([a, b], i) => drawCell(ctx, stamp, p.type, own[i], a * C, b * C, (p.id + i) % 3))
    // Fresh from the furnace it still glows; before it sets it lights up.
    const wait = s.rested > 0 ? s.rested / (s.cfg.lockDelay || 500) : 0, heat = Math.max(look.hot * 0.75, wait * 0.4)
    if (heat > 0.02) { ctx.globalAlpha = heat; cells.forEach(([a, b], i) => drawShape(ctx, stamp, look.hot * 0.75 > wait * 0.4 ? '#ffd9a0' : '#ffffff', own[i], a * C, b * C)); ctx.globalAlpha = 1 }
    ctx.restore()
  }
  const pile = (flame) => {
    const { board, clearing } = s
    ctx.fillStyle = 'rgba(0,0,0,0.34)'
    for (let y = 0; y < ALL; y++) for (let x = 0; x < COLS; x++) if (board[y][x]) ctx.fillRect(x * C + 3, (y - ABOVE) * C + 5 - look.drop[y], C, C)
    const part = clearing ? 1 - Math.max(0, clearing.left) / (clearing.all || 1) : 0
    for (let y = 0; y < ALL; y++) {
      const full = clearing?.rows.includes(y), top = (y - ABOVE) * C - look.drop[y]
      for (let x = 0; x < COLS; x++) {
        const cell = board[y][x]
        if (!cell) continue
        const kind = (cell.id + x + y) % 3
        if (full && !calm.matches) {
          // The heat runs out from where the piece fell, then the row sinks into itself.
          const heat = Math.max(0, Math.min(1, part * 2.6 - Math.abs(x - look.swept) * 0.12)), thin = Math.max(0.02, 1 - Math.max(0, part - 0.5) * 2)
          ctx.save()
          ctx.translate(x * C, top + C / 2); ctx.scale(1, thin); ctx.translate(0, -C / 2)
          drawCell(ctx, stamp, cell.type, cell.links, 0, 0, kind)
          ctx.globalAlpha = heat; drawShape(ctx, stamp, flame[1], cell.links, 0, 0)
          ctx.restore()
        } else {
          drawCell(ctx, stamp, cell.type, cell.links, x * C, top, kind)
          if (full) { ctx.globalAlpha = 0.45; drawShape(ctx, stamp, '#ffffff', cell.links, x * C, top); ctx.globalAlpha = 1 }
        }
        const cold = look.cold * 1.35 - (y / ALL) * 0.35
        if (cold > 0) { ctx.globalAlpha = Math.min(0.94, Math.max(0, cold * 1.4)); drawCell(ctx, stamp, 'cold', cell.links, x * C, top, kind); ctx.globalAlpha = 1 }
      }
      if (full && !calm.matches) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, look.swept * C, top + C / 2, 60 + part * 260, flame[0], 0.5 * (1 - part * 0.6)); ctx.globalCompositeOperation = 'source-over' }
    }
    for (const b of look.bits) { ctx.globalAlpha = 0.62 * (1 - b.t / 190); drawShape(ctx, stamp, '#ffffff', b.links, b.x * C, (b.y - ABOVE) * C - look.drop[b.y]); ctx.globalAlpha = 1 }
  }
  function draw() {
    if (!look || !view) return
    const k = canvas.width / view.w
    if (k !== scale) { scale = k; canvas.dataset.k = k }
    const still = calm.matches, flame = flameOf(s.level), many = Math.max(0, s.cfg.previewCount ?? 3)
    view.stamp(ctx, 'works', `${many}`, (g) => paintWorks(g, view, plan, many))
    const flicker = still ? 1 : 0.94 + 0.04 * Math.sin(time * 0.0061) + 0.03 * Math.sin(time * 0.0133), flare = still ? 0 : look.flare
    ctx.globalCompositeOperation = 'lighter'
    if (!plan.upright) { glow(ctx, MOUTH.x, MOUTH.y + 40, 380, flame[0], 0.44 * flicker + flare * 0.3); glow(ctx, MOUTH.x, H + 14, 190, flame[0], 0.3 * flicker) }
    glow(ctx, W / 2, H + 26, 330, flame[0], 0.26 * flicker + flare * 0.5)
    if (flare) glow(ctx, W / 2, H * 0.5, 620, flame[0], flare * 0.45)
    ctx.globalCompositeOperation = 'source-over'
    if (!plan.upright) drawFire(ctx, flame, time, still)

    feel.before(ctx, view)
    ctx.translate(look.side, look.sag)
    ctx.save()
    ctx.beginPath(); ctx.rect(0, -11, W, H + 11); ctx.clip()
    ctx.globalCompositeOperation = 'lighter'
    glow(ctx, W / 2, H + 20, 260, flame[0], (0.3 + look.fill * 0.22) * flicker)
    if (look.danger > 0.02) glow(ctx, W / 2, -40, 230, '#ff3b30', look.danger * (still ? 0.6 : 0.5 + 0.2 * Math.sin(time * 0.006)))
    ctx.globalCompositeOperation = 'source-over'
    pile(flame)
    for (const b of look.trails) {
      const t = 1 - b.t / 200, y0 = b.from * C, y1 = b.to * C, l = ctx.createLinearGradient(0, y0, 0, y1)
      l.addColorStop(0, `${b.color}00`); l.addColorStop(1, `${b.color}${Math.round(t * 150).toString(16).padStart(2, '0')}`)
      ctx.fillStyle = l; const thin = C * (0.4 + t * 0.6); ctx.fillRect((b.x + 0.5) * C - thin / 2, y0, thin, y1 - y0)
    }
    if (!s.clearing && !s.over) landing()
    ctx.restore()
    if (!s.clearing && !s.over) active()

    // The melted rows run down the posts into the trough.
    for (const r of look.runs) if (r.wait <= 0) {
      const x = r.side ? W + 6.5 : -6.5, long = Math.min(70, r.v * 5)
      ctx.fillStyle = flame[1]; ctx.fillRect(x - 1.8, Math.max(4, r.y - long), 3.6, Math.min(long, r.y - 4))
      glow(ctx, x, r.y, 20, flame[0], 0.9); glow(ctx, x, r.y, 7, flame[1], 1)
    }
    drawGauge(ctx, flame, look.fill, time, still)
    racks(flame)
    feel.after(ctx)
    if (look.words) spoken(look.words)
    if (look.risen) spoken(look.risen)
  }

  const pause = () => { if (mode === 'playing' && !s.over) setMode('paused') }
  const away = () => { if (document.hidden) pause() }
  const heard = [[area, 'pointerdown', press], [window, 'pointermove', drag], [window, 'pointerup', release], [window, 'pointercancel', release], [document, 'visibilitychange', away]]
  heard.forEach(([to, what, does]) => to.addEventListener(what, does, { passive: true }))

  raf = requestAnimationFrame((now) => { last = now; places(); frame(now) })
  return {
    begin, key,
    hold: () => { if (start()) hold(s, tell) },
    goOn: () => { if (mode === 'won') { held.dir = 0; held.down = false; touch = null; setMode('playing') } },
    toggle: () => { if (mode === 'playing') pause(); else if (mode === 'paused') { held.dir = 0; held.down = false; touch = null; setMode('playing') } },
    close() { cancelAnimationFrame(raf); view.stop(); heard.forEach(([to, what, does]) => to.removeEventListener(what, does)) },
  }
}

// The board of 2048: hands, picture and sound around the engine.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, level, keys, onMode, onShow, onPlaces }
//   board.resume()      the game of the last visit, or a new one
//   board.begin(size)   a new game      board.undo()   board.toggle()   pause, go on
//   board.key(name)     a key was pressed
//
// modes: playing, paused, over. Nothing here waits for the picture: a move is
// made at once, and what still slides goes on from where it is.
import { glow, stamps } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { RIM, T, layout, paintBench, paintSamples, paintTray, placeOf, sampleAt, samplesFor, sizes } from './bench.js'
import { DIRS, most, move, newGame, pack, stuck, undo, unpack } from './engine.js'
import { drawTile, woodOf } from './woods.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), finger = window.matchMedia('(pointer: coarse)')
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' }
const HELD = [300, 135] // a held key goes on: ms until then, ms for each move
const SWIPE = 24        // px
const POP = 150         // ms: a tile just made, a new one
const PLATE = 2600      // ms: the words at the target
const SAVE = 'codex.twenty48.game' // the running game, for the next visit
const glide = (t) => 1 - (1 - t) ** 2.7

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel()
  let stamp = stamps(), plan = null, view = null, scale = 0, letters = 0
  let s = null, mode = 'playing', best = 2, tiles = new Map(), raf = 0, last = 0, time = 0
  // What moves besides the tiles: the push of the tray, the sum of a move, the sample just made.
  const look = { x: 0, y: 0, vx: 0, vy: 0, won: null, sample: null, plate: 0, dim: 0, ends: 0, hint: 1 }
  const held = { key: null, ms: 0, done: 0 }

  view = stageCanvas(canvas, T, T, { box: (wide, high) => { plan = layout(wide, high); return plan.box }, up: 0.5, redraw: () => { places(); draw() } })
  const places = () => { const px = (v) => v / view.dot, { undo: u } = plan; host.current.onPlaces({ left: px(u.x - view.left), top: px(u.y - view.top), width: px(u.w), height: px(u.h), fontSize: Math.max(15, px(u.h) * 0.29) }) }
  places()
  // The numbers are part of the painted tiles: paint them again in the right letters.
  document.fonts?.load('800 40px Poppins', '0123456789').then(() => { stamp = stamps(); letters++; wake() }).catch(() => {})

  // The time of the game stands still in a pause and while the tab is hidden.
  let since = null
  const count = () => { const now = performance.now(); if (since !== null) s.ms += now - since; since = mode === 'playing' && !document.hidden ? now : null }
  const show = () => { count(); host.current.onShow({ score: s.score, size: s.size, most: most(s), left: s.past.length, reached: s.reached, moves: s.moves, seconds: Math.ceil(s.ms / 1000) }) }
  const setMode = (m) => { if (m !== mode) { mode = m; count(); host.current.onMode(m) } }
  const lay = () => { tiles = new Map(s.cells.flatMap((t, at) => { if (!t) return []; const [x, y] = placeOf(at, s.size); return [[t.id, { ...t, x, y, fx: x, fy: y, tx: x, ty: y, t: 1, ms: 1, wait: 0, pop: 1, kind: t.id % 3 }]] })) }

  const start = (game) => {
    s = game
    since = null
    best = most(s)
    Object.assign(look, { x: 0, y: 0, vx: 0, vy: 0, won: null, sample: null, plate: 0, dim: 0, ends: 0, hint: s.moves ? 0 : 1 })
    held.key = null
    feel.clear(); lay()
    for (const tile of tiles.values()) { tile.pop = 0; tile.fresh = true }
    setMode('playing'); show(); wake()
  }
  const begin = (size = host.current.cfg.size) => start(newGame(host.current.cfg, Math.random, size))
  // The game goes on after a reload: same board, score and moves to take back. It
  // is written down while the board rests and when the page is left.
  const keep = () => {
    if (!s) return
    count()
    try {
      if (!s.moves || stuck(s)) localStorage.removeItem(SAVE)
      else localStorage.setItem(SAVE, JSON.stringify({ level: host.current.level, ...pack(s) }))
    } catch { /* private window */ }
  }
  const resume = () => {
    let kept = null
    try { kept = JSON.parse(localStorage.getItem(SAVE)) } catch { /* nothing to go on with */ }
    const old = kept?.level === host.current.level ? unpack(kept, host.current.cfg) : null
    if (old && !stuck(old)) start(old)
    else begin()
  }

  /* ── Sound ───────────────────────────────────────── */
  // Every wood is a bar of a xylophone, the next one a step higher.
  const FIVE = [0, 2, 4, 7, 9]
  const note = (value, delay, gain) => {
    const i = Math.log2(value) - 2, f = 196 * 2 ** ((FIVE[i % 5] + 12 * Math.floor(i / 5)) / 12)
    sfx.beep({ freq: f, type: 'sine', dur: 0.3, gain, delay })
    sfx.beep({ freq: f * 3.93, type: 'sine', dur: 0.07, gain: gain * 0.34, delay })
  }
  const clack = (delay, gain) => { sfx.beep({ freq: 210, type: 'sine', dur: 0.06, gain, sweep: -80, delay }); sfx.noise({ dur: 0.028, gain: gain * 0.6, filterFreq: 1900, delay }) }

  /* ── A move ──────────────────────────────────────── */
  const go = (dir) => {
    if (mode !== 'playing' || look.ends) return false
    const said = move(s, dir), [dx, dy] = DIRS[dir], still = calm.matches
    if (!said) {
      if (!still) { look.vx += dx * 0.7; look.vy += dy * 0.7 }
      sfx.beep({ freq: 120, type: 'sine', dur: 0.05, gain: 0.05, sweep: -40 })
      wake()
      return false
    }
    look.hint = 0
    if (look.plate) look.plate = Math.max(look.plate, PLATE - 200)
    const { cell } = sizes(s.size), next = new Map(), arrive = {}
    let far = 0
    for (const { id, value, from, to } of said.slides) {
      const was = tiles.get(id), [px, py] = placeOf(from, s.size), [tx, ty] = placeOf(to, s.size), x = still ? tx : was?.x ?? px, y = still ? ty : was?.y ?? py
      const way = Math.hypot(tx - x, ty - y) / cell, ms = still ? 1 : way ? 74 + way * 17 : 1
      far = Math.max(far, way)
      if (way) arrive[to] = Math.max(arrive[to] ?? 0, ms)
      next.set(id, { id, value, x, y, fx: x, fy: y, tx, ty, t: 0, ms, wait: 0, pop: 1, kind: id % 3, gone: said.made.some((m) => m.at === to) })
    }
    for (const { id, value, at } of said.made) {
      const [x, y] = placeOf(at, s.size)
      next.set(id, { id, value, x, y, fx: x, fy: y, tx: x, ty: y, t: 1, ms: 1, wait: arrive[at] ?? 1, pop: 0, kind: id % 3, made: true })
    }
    const [x, y] = placeOf(said.fresh.at, s.size), { id, value } = said.fresh
    next.set(id, { id, value, x, y, fx: x, fy: y, tx: x, ty: y, t: 1, ms: 1, wait: still ? 1 : 70, pop: 0, kind: id % 3, fresh: true })
    tiles = next
    if (!still) { const push = 0.5 + Math.min(1, said.slides.length / 9) * 0.5; look.vx += dx * push; look.vy += dy * push }

    const land = (still ? 0 : 74 + far * 17) / 1000
    sfx.noise({ dur: 0.09, gain: 0.022, filterFreq: 900, sweep: 500 })
    if (!said.made.length) clack(land, 0.05)
    said.made.sort((a, b) => a.value - b.value).slice(-4).forEach((m, i) => note(m.value, land + i * 0.045, 0.085))
    if (said.won) { look.won = { text: `+${said.won.toLocaleString()}`, t: 0 }; sfx.buzz(8) }
    const top = most(s)
    if (top > best) { best = top; look.sample = { value: top, t: -land * 1000, told: false } }
    if (said.reached) look.sample.reached = true
    if (stuck(s)) look.ends = 0.001
    show(); wake()
    return true
  }
  const back = (moves = 1) => {
    if (mode === 'paused' || !undo(s)) return
    while (--moves > 0 && undo(s));
    look.ends = look.dim = look.plate = 0; look.won = null
    lay(); feel.clear()
    sfx.beep({ freq: 420, type: 'sine', dur: 0.09, gain: 0.05, sweep: -160 }); clack(0.05, 0.04)
    setMode('playing'); show(); wake()
  }
  // The dust when two tiles become one, and more for a wood that is new.
  const pressed = ({ x, y, value }) => {
    const { cell } = sizes(s.size), { tone } = woodOf(value), cx = x + cell / 2, cy = y + cell / 2
    for (const a of [0, 1, 2, 3]) { const dir = (a * Math.PI) / 2; feel.sparks(cx + Math.cos(dir) * cell * 0.47, cy + Math.sin(dir) * cell * 0.45, { color: [tone[0], '#f0d9ac'], n: value < 32 ? 1 : 2, speed: 1.5, size: 2, life: 18, dir, wide: 1.9, fall: 0 }) }
    if (look.sample?.value !== value || look.sample.told) return
    look.sample.told = true
    const { reached } = look.sample
    if (value >= 8) feel.ring(cx, cy, { color: value < 1024 ? tone[0] : '#f5cd71', r: cell * (reached ? 2.2 : 0.92), life: reached ? 46 : 26, width: reached ? 6 : 3.4 })
    if (reached) {
      sfx.win(); sfx.buzz(60); feel.knock(1.8)
      feel.sparks(cx, cy, { color: ['#fff0b8', '#efc05c', '#f7e5c0', '#b37a22'], n: 60, speed: 6, size: 3.4, life: 60, fall: 0.03 })
      look.plate = 1
    } else if (value >= 16) {
      feel.sparks(cx, cy, { color: [tone[0], '#f7e5c0'], n: 14, speed: 3.4, size: 2.6, life: 34, fall: 0.02 })
      feel.say(Math.max(70, Math.min(T - 70, cx)), Math.max(30, y - 2), woodOf(value).name, { color: '#fff0d2', size: 20, life: 62 })
    }
  }

  /* ── Hands ───────────────────────────────────────── */
  const key = (k) => {
    if (k === 'u' || k === 'z') { back(); return }
    if (k === 'p') { toggle(); return }
    if (!KEYS[k]) return
    held.key = go(KEYS[k]) ? k : null
    held.ms = held.done = 0
  }
  const hands = (dt) => {
    if (!held.key) return
    if (!host.current.keys.current[held.key]) { held.key = null; return }
    held.ms += dt
    if (held.ms > HELD[0] + held.done * HELD[1]) { held.done++; if (!go(KEYS[held.key])) held.key = null }
  }
  // A swipe counts as soon as it is long enough, not when the finger leaves.
  let touch = null
  const press = (e) => { if (!e.button && !e.target.closest?.('button')) touch = { id: e.pointerId, x: e.clientX, y: e.clientY } }
  const drag = (e) => {
    if (!touch || e.pointerId !== touch.id) return
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return
    touch = null
    go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
  }
  const release = () => { touch = null }

  /* ── One frame ───────────────────────────────────── */
  const settle = (dt) => {
    const n = dt / (1000 / 60)
    let moves = false
    for (const [id, tile] of tiles) {
      if (tile.t < 1) {
        tile.t = Math.min(1, tile.t + dt / tile.ms)
        const k = glide(tile.t); tile.x = tile.fx + (tile.tx - tile.fx) * k; tile.y = tile.fy + (tile.ty - tile.fy) * k
        moves = true
      }
      if (tile.wait > 0) { tile.wait -= dt; moves = true; if (tile.wait <= 0 && tile.made) pressed(tile) } else if (tile.pop < 1) { tile.pop = Math.min(1, tile.pop + dt / POP); moves = true }
      if (tile.gone && tile.t >= 1) tiles.delete(id)
    }
    for (const [at, v] of [['x', 'vx'], ['y', 'vy']]) { look[v] = (look[v] - look[at] * 0.2 * n) * 0.74 ** n; look[at] += look[v] * n; if (Math.abs(look[at]) + Math.abs(look[v]) > 0.02) moves = true; else look[at] = look[v] = 0 }
    if (look.won) { look.won.t += dt / 850; if (look.won.t >= 1) look.won = null; moves = true }
    if (look.sample) { look.sample.t += dt; if (look.sample.t > 520) look.sample = null; moves = true }
    if (look.plate) { look.plate += dt; if (look.plate >= PLATE) look.plate = 0; moves = true }
    if (look.ends) {
      look.ends += dt; moves = true
      look.dim = Math.max(0, Math.min(1, (look.ends - 260) / 420))
      if (look.ends > 760) { sfx.beep({ freq: 220, type: 'triangle', dur: 0.4, gain: 0.07, sweep: -90 }); look.ends = 0; setMode('over') }
    }
    return moves
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame) // before drawing, so a picture that fails does not end the slide
    const dt = Math.min(50, now - last)
    last = now; time += dt
    feel.steps(dt / (1000 / 60))
    if (mode === 'playing') hands(dt)
    const moves = settle(dt)
    draw()
    if (moves || feel.busy || (held.key && mode === 'playing')) return
    cancelAnimationFrame(raf); raf = 0
    later = setTimeout(() => { keep(); ahead() }, 60)
  }
  // Nothing is drawn while nothing moves.
  function wake() { clearTimeout(later); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }
  // Then the tiles that may come next are painted, one at a time: a wood that is
  // new costs a few milliseconds, too many for a frame in which everything slides.
  const spare = document.createElement('canvas').getContext('2d')
  let later = 0, painted = 0, paintedFor = ''
  const ahead = () => {
    const what = `${letters} ${scale} ${s.size}`
    if (what !== paintedFor) { paintedFor = what; painted = 0 }
    const value = 2 ** (Math.floor(painted / 3) + 1)
    if (value > best * 2) return
    spare.canvas.dataset.k = scale
    drawTile(spare, stamp, value, 0, 0, sizes(s.size).cell, painted++ % 3)
    later = setTimeout(ahead, 30)
  }

  /* ── The picture ─────────────────────────────────── */
  const tileAt = (tile, cell) => {
    if (tile.wait > 0) return
    const still = calm.matches, t = tile.pop
    if (t >= 1) { drawTile(ctx, stamp, tile.value, tile.x, tile.y, cell, tile.kind); return }
    // Two that meet are pressed together and spring back; a new one is laid down.
    const k = still ? 1 : tile.made ? 1 + Math.sin(t * Math.PI) * 0.1 * (1 - t * 0.35) : tile.fresh ? 1.16 - 0.16 * glide(t) : 1
    ctx.save()
    if (tile.fresh) ctx.globalAlpha = Math.min(1, 0.15 + t * 1.6)
    ctx.translate(tile.x + cell / 2, tile.y + cell / 2); ctx.scale(k, k)
    drawTile(ctx, stamp, tile.value, -cell / 2, -cell / 2, cell, tile.kind)
    if (tile.made) { ctx.globalAlpha = (1 - t) * 0.5; ctx.fillStyle = '#fff6df'; ctx.beginPath(); ctx.roundRect(-cell / 2, -cell / 2, cell, cell * 0.95, cell * 0.11); ctx.fill() }
    ctx.restore()
  }
  const onRim = (text, x, y, align, a) => {
    ctx.save()
    ctx.globalAlpha = a; ctx.font = `700 ${Math.max(14, 12 * view.dot)}px Poppins, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(16,6,0,0.75)'; ctx.fillText(text, x, y - 0.9); ctx.fillStyle = '#ffe9c4'; ctx.fillText(text, x, y + 0.3)
    ctx.restore()
  }
  function draw() {
    if (!s || !view) return
    const k = canvas.width / view.w, n = s.size, { cell } = sizes(n), target = host.current.cfg.target || 2048
    if (k !== scale) { scale = k; canvas.dataset.k = k }
    view.stamp(ctx, 'bench', 'bench', (g) => paintBench(g, view, plan))
    const shown = look.sample && look.sample.t < 0 ? look.sample.value / 2 : best
    view.stamp(ctx, 'samples', `${shown} ${target} ${letters}`, (g) => { g.canvas.dataset.k = k; paintSamples(g, stamp, view, plan, { target, best: shown }) })
    if (look.sample && look.sample.t >= 0) {
      // The sample of a new wood is laid into its slot.
      const t = Math.min(1, look.sample.t / 260), i = Math.log2(look.sample.value) - 1, [x, y, size] = sampleAt(plan, i, samplesFor(target, best)), big = calm.matches ? 1 : 1 + 0.55 * (1 - glide(t))
      ctx.save(); ctx.globalAlpha = 1 - Math.max(0, look.sample.t - 260) / 260
      glow(ctx, x + size / 2, y + size / 2, size * 1.5, '#ffdf9a', 0.85)
      ctx.globalAlpha = 1; ctx.translate(x + size / 2, y + size / 2); ctx.scale(big, big)
      drawTile(ctx, stamp, look.sample.value, -size / 2, -size / 2, size, 0, false)
      ctx.restore()
    }

    feel.before(ctx, view)
    ctx.translate(look.x, look.y)
    view.stamp(ctx, 'tray', `${n}`, (g) => paintTray(g, n))
    const list = [...tiles.values()]
    for (const tile of list) if (tile.gone) tileAt(tile, cell)
    for (const tile of list) if (!tile.gone && !tile.made) tileAt(tile, cell)
    for (const tile of list) if (tile.made) tileAt(tile, cell)
    if (look.won) onRim(look.won.text, T - 6, -RIM / 2, 'right', Math.min(1, (1 - look.won.t) * 2.5))
    if (look.hint) onRim(finger.matches ? 'Swipe to slide the tiles' : 'Arrow keys slide the tiles', T / 2, T + RIM / 2, 'center', 1)
    if (look.plate) {
      ctx.save(); ctx.globalAlpha = Math.min(1, look.plate / 130, (PLATE - look.plate) / 200)
      ctx.fillStyle = 'rgba(8,3,0,0.35)'; ctx.beginPath(); ctx.roundRect(37, 155, 334, 100, 12); ctx.fill()
      ctx.fillStyle = '#25150c'; ctx.beginPath(); ctx.roundRect(33, 148, 334, 100, 10); ctx.fill()
      ctx.strokeStyle = '#e9bd62'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(39, 154, 322, 88, 6); ctx.stroke()
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = '#ffdf97'; ctx.font = '800 35px Poppins, sans-serif'; ctx.fillText('Target reached', T / 2, 202)
      ctx.fillStyle = '#fff1d8'; ctx.font = '600 17px Poppins, sans-serif'; ctx.fillText('Go on for bigger ones', T / 2, 227)
      ctx.restore()
    }
    // A cloud before the sun: no move is left.
    if (look.dim) { ctx.fillStyle = `rgba(10,16,22,${look.dim * 0.5})`; ctx.beginPath(); ctx.roundRect(-RIM, -RIM, T + RIM * 2, T + RIM * 2, 11); ctx.fill() }
    feel.after(ctx)
  }

  const toggle = () => {
    if (mode === 'playing' && !look.ends) { held.key = null; setMode('paused') } else if (mode === 'paused') setMode('playing')
    wake()
  }
  const heard = [[area, 'pointerdown', press], [window, 'pointermove', drag], [window, 'pointerup', release], [window, 'pointercancel', release], [window, 'pagehide', keep], [document, 'visibilitychange', keep]]
  heard.forEach(([to, what, does]) => to.addEventListener(what, does, { passive: true }))
  return {
    begin, resume, key, toggle, undo: back, draw: wake,
    close() { keep(); cancelAnimationFrame(raf); clearTimeout(later); view.stop(); heard.forEach(([to, what, does]) => to.removeEventListener(what, does)) },
  }
}

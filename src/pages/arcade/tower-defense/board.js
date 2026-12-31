// The board of Tower Defense: loop, picture, sound and hands around the rules.
//
//   const board = makeBoard(canvas, host)     host.current = { cfg, onMode, onShow }
//   begin() toggle() pause() call() pick(type) upgrade() sell() close card: choose(null)
//   goOn()   after the win
//
// modes: ready (nobody comes before the first wave is called), playing, paused, won, over
import { glow, say } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { drawBug, freeze } from './bugs'
import { COLS, H, POINTS, ROWS, TILE, TOWERS, W, build, callWave, costOf, earlyGold, isFree, newGame, onMap, onRoad, refundOf, sell, step, towerAt, upgrade } from './engine'
import { FLAGS, LAMP, WINDOWS, drawCastle, drawLeaf, gateOf, holeOf, hourOf, lanternsOf, makeCanopy, paintForest, roadLine, trace } from './forest'
import { album, FLAT, oval } from './solid'
import { TOWER_ART } from './towers'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2, DIRS = 16, PACES = 6
const SHELL = { grunt: ['#ff8d74', '#c93632'], runner: ['#ffe08a', '#d9921c'], tank: ['#dfe8f1', '#7f90a4'], shielded: ['#b8fff0', '#8a5be0'], boss: ['#ff8a63', '#8c1a24', '#f3b54a'] }
const GOOD = [[4, 4], [8, 6], [11, 8]] // places beside two pieces of road
const FOOT = 10  // from the middle of a tile down to where a tower stands
const LIGHT = 7  // the light is drawn this many times smaller
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 }
const round = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), art = album(), steps = fixedSteps()
  let spots = null // where things of the place are on this picture
  const land = () => (spots ??= { gate: gateOf(view), hole: holeOf(view), lanterns: lanternsOf(view), road: roadLine(view) })
  const view = stageCanvas(canvas, W, H, { box: [-12, -28, W + 74, H + 46], turn: true, redraw: () => { spots = null; draw(); show(true) } })
  const night = document.createElement('canvas'), dim = night.getContext('2d')
  let canopy // the sun through the leaves, made with the other pictures (draw)
  let s, mode = 'ready', raf = 0, t = 0, day = 0, fast = 1, ended = 0, cheer = 0
  let type = 'arrow', chosen = null
  let aim = null       // the tile under the mouse, a finger or the arrow keys
  let press = null     // a finger that is down: it aims until it lets go
  let hits, blasts, bolts, marks, fallen, coins, lost, flags, alarm
  let shown = '', told = 0, scale = 0, held = {}, walked = 0, many = 1

  const rests = () => mode === 'paused' || mode === 'won'
  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const wipe = () => { hits = []; blasts = []; bolts = []; marks = []; fallen = []; coins = []; lost = 0; flags = 0; alarm = 0; feel.clear() }
  const begin = () => {
    s = newGame(host.current.cfg)
    chosen = null; day = 0; ended = cheer = 0
    wipe()
    setMode('ready')
    show(true)
  }

  /* ── What the frame around the board shows ───────── */
  const show = (now) => {
    if (!s) return
    const at = performance.now()
    if (!now && at - told < 100) return
    const next = {}
    for (const e of s.next.list) next[e.type] = (next[e.type] || 0) + 1
    let card = null
    if (chosen) {
      const [x, y] = view.place(chosen.x, chosen.y), up = y > (view.top + view.bottom) / 2
      card = {
        type: chosen.type, tier: chosen.tier, up, x: Math.round((x - view.left) / view.dot), y: Math.round((up ? view.bottom - y + 48 : y - view.top + 24) / view.dot),
        cost: chosen.tier < 2 ? costOf(s, chosen.type, chosen.tier + 1) : 0, back: refundOf(s, chosen),
      }
    }
    const best = s.over && s.towers.reduce((a, b) => (b.dealt > (a?.dealt ?? 0) ? b : a), null)
    const ui = {
      gold: Math.floor(s.gold), lives: Math.max(0, s.lives), wave: s.wave, on: s.on, wait: Math.ceil(s.rest), early: earlyGold(s), next, type, card, fast, towers: s.towers.length,
      costs: Object.keys(TOWERS).map((k) => costOf(s, k, 0)), won: s.won, beaten: s.over || cheer ? s.beaten : 0, star: best ? { type: best.type, dealt: Math.round(best.dealt) } : null,
    }
    const text = JSON.stringify(ui)
    if (text === shown) return
    shown = text; told = at
    host.current.onShow(ui)
  }

  /* ── What happened: seen and heard ───────────────── */
  const rang = {}
  const ring = (name, gap, play) => { const now = performance.now(); if (now - (rang[name] ?? -999) > gap) { rang[name] = now; play() } }
  const heard = {
    arrow: () => { sfx.noise({ dur: 0.05, gain: 0.05, filterFreq: 2600, sweep: -1500, filter: 'bandpass' }); sfx.beep({ freq: 230, type: 'triangle', dur: 0.07, gain: 0.05, sweep: -90 }) },
    cannon: () => { sfx.noise({ dur: 0.16, gain: 0.09, filterFreq: 1100, sweep: -900 }); sfx.beep({ freq: 120, type: 'sine', dur: 0.16, gain: 0.12, sweep: -60 }) },
    frost: () => [1760, 2350].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.16, gain: 0.022, sweep: -240, delay: i * 0.04 })),
    zap: () => { sfx.noise({ dur: 0.1, gain: 0.06, filterFreq: 5200, sweep: -2600, filter: 'bandpass' }); sfx.beep({ freq: 1500, type: 'sawtooth', dur: 0.07, gain: 0.018, sweep: -1100 }) },
    ice: () => { sfx.noise({ dur: 0.12, gain: 0.05, filterFreq: 6200, sweep: -2400, filter: 'highpass' }); sfx.beep({ freq: 2900, type: 'sine', dur: 0.12, gain: 0.02 }) },
    crunch: () => { sfx.noise({ dur: 0.07, gain: 0.07, filterFreq: 1500, sweep: -900 }); sfx.beep({ freq: 1180 + Math.random() * 160, type: 'triangle', dur: 0.09, gain: 0.045, delay: 0.03 }) },
    horn: () => [[196, 0], [294, 0.16]].forEach(([freq, delay]) => sfx.beep({ freq, type: 'triangle', dur: 0.42, gain: 0.09, delay })),
    drum: () => [0, 0.24, 0.48].forEach((delay) => { sfx.beep({ freq: 74, type: 'sine', dur: 0.24, gain: 0.2, sweep: -30, delay }); sfx.noise({ dur: 0.08, gain: 0.05, filterFreq: 300, delay }) }),
    bell: () => { sfx.beep({ freq: 392, type: 'triangle', dur: 0.5, gain: 0.09, sweep: -8 }); sfx.beep({ freq: 98, type: 'sine', dur: 0.3, gain: 0.16, sweep: -40 }) },
  }
  const high = (tower) => TOWER_ART[tower.type].top[tower.tier] + 4
  const flash = (x, y, r, color, life = 14) => { if (hits.length < 40) hits.push({ x, y, r, color, life, t: 0 }) }
  const mark = (x, y, r, kind) => { if (marks.length > 26) marks.shift(); marks.push({ x, y, r, kind, t: 0 }) }
  const on = {
    wave(n, early) {
      const [x, y] = land().hole
      alarm = 1
      heard.horn()
      if (n % 10 === 0) { heard.drum(); feel.knock(1.4) }
      if (early) { feel.say(x + 34, y - 34, `+${early}`, { color: '#ffd65a', size: 17 }); sfx.coin() }
    },
    comes(e) {
      const [x, y] = view.place(e.x, e.y)
      feel.sparks(x, y + 4, { color: ['#6b4a2c', '#a9814f'], n: e.type === 'boss' ? 26 : 5, speed: 1.6, size: 2.6, fall: 0.03, life: 26 })
      if (e.type === 'boss') { feel.knock(2.4); heard.drum(); feel.say(x + 60, y - 40, 'Stag beetle', { color: '#ffb28a', size: 22, life: 110 }) }
    },
    shot(tower) { tower.look.kick = 1; ring(tower.type, 45, heard[tower.type]); if (tower.type === 'cannon') { const [x, y] = view.place(tower.x, tower.y), a = tower.look.a; const px = x + Math.cos(a) * 17, py = y + FOOT - high(tower) - 5 + Math.sin(a) * 17 * FLAT; flash(px, py, 34, '#ffb347', 8); feel.sparks(px, py, { color: ['#e8e2d8', '#b9b2a8'], n: 5, speed: 1.6, size: 5, fall: -0.02, life: 26, dir: Math.atan2(Math.sin(a) * FLAT, Math.cos(a)), wide: 1 }) } },
    zap(tower, list) {
      tower.look.kick = 1
      ring('zap', 60, heard.zap)
      const from = view.place(tower.x, tower.y), points = [[from[0], from[1] + FOOT - high(tower) + 4], ...list.map((e) => { const [x, y] = view.place(e.x, e.y); return [x, y - e.size * 0.5] })]
      bolts.push({ points, t: 0, seed: t })
      list.forEach((e, i) => { if (e.look) e.look.hit = 1; const [x, y] = points[i + 1]; flash(x, y, 40, '#a77bff', 10); feel.sparks(x, y, { color: ['#efe4ff', '#a77bff'], n: 5, speed: 2.6, size: 1.6, life: 14 }) })
    },
    hit(p, met) {
      const [x, y] = view.place(p.x, p.y)
      if (met.look) met.look.hit = 1
      if (p.type === 'arrow') { feel.sparks(x, y - 4, { color: ['#fff3d0', ...SHELL[met.type]], n: 4, speed: 2, size: 1.7, life: 14 }); ring('tock', 60, sfx.tick); return }
      const r = p.splash * TILE
      if (p.type === 'cannon') {
        blasts.push({ x, y, r, t: 0, turn: t }); mark(x, y, r * 0.7, 'burnt'); flash(x, y, r * 2.6, '#ff9a3c', 18)
        feel.sparks(x, y, { color: ['#ffd27a', '#ff7a2e', '#5d4632'], n: 16, speed: 3.4, size: 2.8, fall: 0.12 }); feel.knock(0.7)
        ring('boom', 70, sfx.boom)
      } else {
        blasts.push({ x, y, r, t: 0, turn: t, ice: true }); mark(x, y, r * 0.8, 'ice'); flash(x, y, r * 2, '#7fe3ff', 16)
        feel.sparks(x, y - 4, { color: ['#ffffff', '#9fe9ff'], n: 10, speed: 2.4, size: 2, fall: 0.05, life: 24 })
        ring('ice', 80, heard.ice)
      }
    },
    beaten(e) {
      const [x, y] = view.place(e.x, e.y), look = e.look ?? { a: 0, x, y }, big = e.type === 'boss'
      fallen.push({ type: e.type, size: e.size, a: look.a, x: look.x, y: look.y, t: 0 })
      feel.sparks(x, y - 3, { color: SHELL[e.type], n: big ? 40 : 9, speed: big ? 4.4 : 2.6, size: big ? 4 : 2.8, fall: 0.1 })
      if (coins.length < 30) coins.push({ x: look.x, y: look.y - e.size, n: e.gold, t: 0, big })
      ring('crunch', 55, heard.crunch)
      if (big) { feel.knock(3); feel.hold(90); feel.ring(x, y, { color: '#ffd65a', r: 90, life: 34 }); sfx.win(); flash(x, y, 170, '#ffb347', 30) }
    },
    through(e, n) {
      const [x, y] = land().gate
      lost = 1
      feel.say(x - 6, y - 74, `−${n}`, { color: '#ff8f7d', size: 30, life: 70 })
      feel.sparks(x, y - 20, { color: ['#fff0d0', '#c9ad86', '#dc4634'], n: 16, speed: 3, size: 3, fall: 0.12 })
      flash(x, y - 20, 120, '#ff4d36', 26)
      feel.knock(n > 1 ? 3 : 1.6); sfx.buzz(n > 1 ? 90 : 35); ring('bell', 120, heard.bell)
    },
    clear(n, pay) {
      const [x, y] = land().gate
      flags = 1
      sfx.level()
      coins.push({ x: x - 14, y: y - 70, n: pay, t: 0, big: true })
      feel.ring(x, y - 30, { color: '#ffe3a6', r: 60, life: 30 })
    },
    goal() {
      const [x, y] = land().gate
      cheer = 1; chosen = null; aim = null
      sfx.win(); sfx.buzz(60)
      feel.say(view.left + view.w / 2, view.top + view.h * 0.4, `${s.cfg.goal} waves held`, { color: '#ffe3a6', size: 34, life: 100 })
      for (const dx of [-46, 0, 46]) feel.sparks(x + dx, y - 70, { color: ['#fff0b8', '#f3b54a', '#ff8d74', '#8fe0a0'], n: 18, speed: 4, size: 3, life: 70, fall: 0.05 })
    },
    over() { ended = 1; chosen = null; aim = null; sfx.death(); sfx.buzz(160); feel.knock(4) },
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── What the player does ────────────────────────── */
  const no = (x, y, words) => { sfx.beep({ freq: 170, type: 'triangle', dur: 0.1, gain: 0.08, sweep: -50 }); if (words) feel.say(x, y, words, { color: '#ffc1b0', size: 15 }) }
  const place = (c, r) => {
    const [x, y] = view.place((c + 0.5) * TILE, (r + 0.5) * TILE), cost = costOf(s, type, 0)
    if (onRoad(c, r)) return no(x, y - 14, 'Not on the road')
    if (s.gold < cost) return no(x, y - 14, `${cost - Math.floor(s.gold)} gold short`)
    const made = build(s, c, r, type)
    made.look = { a: -0.5, want: -0.5, kick: 0, born: 0, up: 1 }
    sfx.place(); sfx.beep({ freq: 520, type: 'triangle', dur: 0.12, gain: 0.05, delay: 0.05 }); sfx.buzz(12)
    feel.sparks(x, y + FOOT, { color: ['#b89a6a', '#7f9f41', '#6b4a2c'], n: 14, speed: 2.2, size: 2.8, fall: 0.06, life: 26 })
    feel.ring(x, y + 4, { color: '#fff1c2', r: 34 })
    show(true)
  }
  const choose = (tower) => { chosen = tower; if (tower) sfx.tick(); show(true) }
  const act = (c, r) => {
    if (rests() || s.over || !onMap(c, r)) return
    const here = towerAt(s, c, r)
    if (here) choose(here === chosen ? null : here)
    else if (chosen) choose(null) // beside the open card: only closes it
    else place(c, r)
  }
  const better = () => {
    if (!chosen || s.over || rests()) return
    const [x, y] = view.place(chosen.x, chosen.y)
    if (chosen.tier > 1) return
    if (!upgrade(s, chosen)) { no(x, y - 40, `${costOf(s, chosen.type, chosen.tier + 1) - Math.floor(s.gold)} gold short`); return }
    chosen.look.up = 0
    sfx.level(); sfx.buzz(20)
    feel.ring(x, y, { color: TOWERS[chosen.type].accent, r: 48, life: 28 }); flash(x, y - 10, 80, TOWERS[chosen.type].accent, 20)
    feel.sparks(x, y - 10, { color: ['#fff6d8', TOWERS[chosen.type].accent], n: 18, speed: 2.8, fall: 0.03 })
    show(true)
  }
  const away = () => {
    if (!chosen || s.over || rests()) return
    const [x, y] = view.place(chosen.x, chosen.y), back = sell(s, chosen)
    chosen = null
    sfx.coin()
    feel.say(x, y - 12, `+${back}`, { color: '#ffd65a', size: 19 })
    feel.sparks(x, y + 4, { color: ['#b89a6a', '#8a8377'], n: 16, speed: 2, size: 3.4, fall: 0.05 })
    show(true)
  }
  const call = () => { if (mode === 'ready' || mode === 'playing') { if (callWave(s, tell)) { setMode('playing'); show(true) } } }

  /* ── One frame ───────────────────────────────────── */
  const older = (list, n, life) => { for (const q of list) q.t += n; return list.filter((q) => q.t < (q.life ?? life)) }
  const move = (n) => {
    t += n
    for (const q of s.towers) {
      const k = q.look
      k.born += n; k.up = Math.min(1, k.up + n / 20); k.kick = k.kick < 0.02 ? 0 : k.kick * 0.86 ** n
      if (q.angle !== undefined) { const [x0, y0] = view.place(0, 0), [x1, y1] = view.place(Math.cos(q.angle), Math.sin(q.angle)); k.want = Math.atan2(y1 - y0, x1 - x0) }
      k.a += round(k.want - k.a) * (1 - 0.72 ** n)
    }
    for (const e of s.foes) {
      const a = POINTS[e.at], b = POINTS[e.at + 1], [ax, ay] = view.place(a.x, a.y), [bx, by] = view.place(b.x, b.y), want = Math.atan2(by - ay, bx - ax), [x, y] = view.place(e.x, e.y)
      const k = e.look ??= { a: want, x, y, pace: (e.id % PACES) / PACES, hit: 0, hp: 1, lane: ((e.id * 7) % 5 - 2) * 2.1 * (e.type === 'boss' ? 0 : 1) }
      k.a += round(want - k.a) * (1 - 0.86 ** n)
      const gx = x - Math.sin(k.a) * k.lane, gy = y + Math.cos(k.a) * k.lane, u = 1 - 0.7 ** n
      const far = Math.hypot(gx - k.x, gy - k.y) * u
      k.x += (gx - k.x) * u; k.y += (gy - k.y) * u
      k.pace = (k.pace + far / (e.size * 1.25)) % 1
      k.hit = k.hit < 0.04 ? 0 : k.hit * 0.8 ** n
      k.hp += (Math.max(0, e.hp / e.maxHp) - k.hp) * (1 - 0.8 ** n)
    }
    hits = older(hits, n); blasts = older(blasts, n, 34); bolts = older(bolts, n, 11); marks = older(marks, n, 300); fallen = older(fallen, n, 46); coins = older(coins, n, 56)
    lost = Math.max(0, lost - 0.02 * n); flags = Math.max(0, flags - 0.006 * n); alarm = Math.max(0, alarm - 0.012 * n)
    const left = s.queue.length + s.foes.length
    many = s.on ? Math.max(many, left) : 1
    const goal = s.wave ? (s.wave - 1 + (s.on ? 1 - left / many : 1)) / 10 : 0
    day += Math.max(-0.02, Math.min(0.0016 * n, goal - day))
  }
  // The arrows walk over the tiles of the picture, which lies on its side on
  // an upright phone. Held down they go on.
  const walk = () => {
    const dx = (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0), dy = (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0), [mx, my] = view.turned ? [-dy, dx] : [dx, dy]
    aim = aim ? { c: Math.max(0, Math.min(COLS - 1, aim.c + mx)), r: Math.max(0, Math.min(ROWS - 1, aim.r + my)), keys: true } : { c: 4, r: 4, keys: true }
  }
  const goOn = (n) => {
    if (!(held.ArrowRight || held.ArrowLeft || held.ArrowDown || held.ArrowUp)) { walked = 0; return }
    const was = walked
    walked += n
    if (walked > 16 && Math.floor(walked / 5) !== Math.floor(was / 5)) walk()
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const due = steps(now)
    if (rests() || !due) return
    const n = feel.steps(due)
    if (held[' '] && !s.on && s.rest < host.current.cfg.waveInterval - 0.6 && !s.over) call()
    goOn(due)
    if (n && !s.over) for (let i = 0; i < n * fast && !s.over; i++) step(s, tell)
    if (n) move(n)
    if (ended) { ended += due; if (ended > 75) setMode('over') }
    draw()
    show()
    if (cheer) { cheer += due; if (cheer > 110) { show(true); cheer = 0; if (!s.over) setMode('won') } }
  }

  /* ── The picture ─────────────────────────────────── */
  const bug = (e, x, y, a, pace, ice) => {
    const dir = ((Math.round((a / TAU) * DIRS) % DIRS) + DIRS) % DIRS, foot = Math.floor(pace * PACES) % PACES, w = e.size * 4.6
    art.put(ctx, x, y, `${e.type}-${dir}-${foot}${ice ? '-ice' : ''}`, w, w, [w / 2, w * 0.6], (g) => { drawBug(g, e.type, e.size, (dir / DIRS) * TAU, foot / PACES); if (ice) freeze(g, e.size) })
  }
  const shade = (x, y, r, hour) => art.put(ctx, x, y, `shade-${Math.round(r)}-${Math.round(hour.long * 5)}-${Math.round(hour.dark * 20)}`, r * 7, r * 3, [r * 2, r * 1.5], (g) => {
    g.save(); g.translate(r * 0.5 * hour.long, r * 0.1); g.rotate(0.16); g.scale(r * (0.95 + hour.long * 0.55), r * 0.62)
    const l = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    l.addColorStop(0, `rgba(8,18,8,${hour.dark * 1.5})`); l.addColorStop(0.55, `rgba(8,18,8,${hour.dark})`); l.addColorStop(1, 'rgba(8,18,8,0)')
    g.fillStyle = l; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore()
  })
  const body = (kind, tier, x, y, a, drawn, kick = 0) => {
    const { body: still, head, top } = TOWER_ART[kind]
    art.put(ctx, x, y, `${kind}-${tier}`, 56, 82, [28, 64], (g) => still(g, tier))
    if (!head) return
    const dir = ((Math.round((a / TAU) * 32) % 32) + 32) % 32, r = (dir / 32) * TAU, back = kind === 'cannon' ? kick * 5 : kick * 1.6
    art.put(ctx, x - Math.cos(r) * back, y - top[tier] - Math.sin(r) * back * FLAT, `${kind}-${tier}-${dir}-${drawn ? 1 : 0}`, 60, 56, [30, 34], (g) => head(g, tier, r, drawn))
  }
  const reach = (x, y, tiles, color) => {
    const r = tiles * TILE
    ctx.save()
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = `${color}1c`; ctx.fill()
    ctx.clip()
    // The piece of road it covers is what counts.
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.strokeStyle = `${color}5c`; ctx.lineWidth = 27; trace(ctx, land().road); ctx.stroke()
    ctx.restore()
    ctx.strokeStyle = 'rgba(20,14,8,0.4)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke()
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.setLineDash([7, 5]); ctx.lineDashOffset = calm.matches ? 0 : -t * 0.12
    ctx.stroke(); ctx.setLineDash([])
  }
  const corners = (x, y, r, color, w = 1.8) => {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'
    ctx.beginPath()
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(x + sx * r, y + sy * (r - 7)); ctx.lineTo(x + sx * r, y + sy * r); ctx.lineTo(x + sx * (r - 7), y + sy * r) }
    ctx.stroke()
  }
  const coin = (x, y, r) => art.put(ctx, x, y, `coin-${r}`, r * 2.6, r * 2.6, [r * 1.3, r * 1.3], (g) => {
    oval(g, 0, r * 0.14, r, r, '#8a4d0c'); oval(g, 0, 0, r, r, '#f4b52e'); oval(g, 0, 0, r * 0.74, r * 0.74, '#ffd65a')
    g.strokeStyle = '#c47d12'; g.lineWidth = r * 0.16; g.beginPath(); g.arc(0, 0, r * 0.72, 0, 7); g.stroke(); oval(g, -r * 0.3, -r * 0.34, r * 0.26, r * 0.16, '#fff8d8', -0.6)
  })
  const price = (x, y, cost) => {
    const poor = s.gold < cost, r = Math.max(5.5, 6.5 * view.dot)
    say(ctx, `${cost}`, x + r * 0.9, y, poor ? '#ffb3a3' : '#ffe08a', 15, 800)
    coin(x - ctx.measureText(`${cost}`).width / 2 - r * 0.5, y - r * 0.82, r)
  }

  const aimed = () => {
    if (!aim || s.over || chosen) return
    const { c, r } = aim, [x, y] = view.place((c + 0.5) * TILE, (r + 0.5) * TILE), here = towerAt(s, c, r)
    if (here) { corners(x, y, 17, '#fff3d0'); return }
    if (onRoad(c, r)) { if (aim.keys || press) corners(x, y, 17, '#ff9c86'); return }
    // The free tiles around, so one sees the grid only where one needs it.
    ctx.fillStyle = 'rgba(255,250,220,0.5)'
    for (let i = -2; i <= 3; i++) for (let j = -2; j <= 3; j++) {
      const [gx, gy] = view.place((c + i) * TILE, (r + j) * TILE), d = Math.hypot(gx - x, gy - y) / TILE
      if (d < 2.6) { ctx.globalAlpha = Math.max(0, 1 - d / 2.7); ctx.beginPath(); ctx.arc(gx, gy, 1.3, 0, TAU); ctx.fill() }
    }
    ctx.globalAlpha = 1
    const cost = costOf(s, type, 0), can = s.gold >= cost
    reach(x, y, TOWERS[type].tiers[0].range, TOWERS[type].accent)
    corners(x, y, 17, can ? '#ffffff' : '#ff9c86')
    ctx.globalAlpha = can ? 0.8 : 0.45
    body(type, 0, x, y + FOOT, -0.5, true)
    ctx.globalAlpha = 1
    price(x, y + 36 > view.bottom ? y - 48 : y + 34, cost)
  }

  const flying = (p) => {
    const all = Math.hypot(p.target.x - p.x0, p.target.y - p.y0) || 1, gone = Math.min(1, Math.hypot(p.x - p.x0, p.y - p.y0) / all)
    const [x, y] = view.place(p.x, p.y), from = high(p.by) - FOOT + 5, up = from + (6 - from) * gone + (p.type === 'cannon' ? Math.sin(Math.PI * gone) * 20 : 0)
    const [ox, oy] = view.place(0, 0), [vx, vy] = view.place(p.vx, p.vy), dx = vx - ox, dy = vy - oy, v = Math.hypot(dx, dy) || 1
    return { x, y, up, dx: dx / v, dy: dy / v - (from / all) * -0.6 * (p.type === 'arrow' ? 1 : 0), gone }
  }
  const shots = () => {
    for (const p of s.shots) {
      const { x, y, up, dx, dy } = flying(p), h = y - up
      if (p.type === 'arrow') {
        ctx.lineCap = 'round'
        for (const [w, long, color] of [[3.4, 26, 'rgba(255,236,190,0.28)'], [2.4, 13, '#4a2c14'], [1.4, 13, '#f7ecd2']]) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - dx * long, h - dy * long); ctx.lineTo(x, h); ctx.stroke() }
        ctx.fillStyle = '#e9f1f7'; ctx.beginPath(); ctx.moveTo(x + dx * 5, h + dy * 5); ctx.lineTo(x - dy * 2.4, h + dx * 2.4); ctx.lineTo(x + dy * 2.4, h - dx * 2.4); ctx.fill()
        ctx.strokeStyle = '#e4543c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - dx * 13, h - dy * 13); ctx.lineTo(x - dx * 10, h - dy * 10); ctx.stroke()
      } else if (p.type === 'cannon') {
        oval(ctx, x, y + 3, 5.4, 3, 'rgba(10,14,6,0.4)')
        for (let i = 1; i < 5; i++) { ctx.globalAlpha = 0.34 - i * 0.07; oval(ctx, x - dx * i * 6, h - dy * i * 6 + i * 0.8, 3.4 + i, 3.4 + i, '#cfc7bb') }
        ctx.globalAlpha = 1
        art.put(ctx, x, h, 'ball', 16, 16, [8, 8], (g) => { const l = g.createRadialGradient(-2, -2.6, 0.4, 0, 0, 6.4); l.addColorStop(0, '#c7cedb'); l.addColorStop(0.35, '#4a5262'); l.addColorStop(1, '#0b0d13'); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 5.6, 0, 7); g.fill() })
      } else {
        for (let i = 4; i > 0; i--) { ctx.globalAlpha = 0.5 - i * 0.1; oval(ctx, x - dx * i * 5, h - dy * i * 5, 4.6 - i * 0.6, 4.6 - i * 0.6, '#c9f6ff') }
        ctx.globalAlpha = 1
        ctx.save(); ctx.translate(x, h); ctx.rotate(Math.atan2(dy, dx))
        ctx.fillStyle = '#4fb8e6'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(0, 4.4); ctx.lineTo(-7, 0); ctx.lineTo(0, -4.4); ctx.fill()
        ctx.fillStyle = '#effdff'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(0, -4.4); ctx.lineTo(-7, 0); ctx.fill(); ctx.restore()
      }
    }
  }
  // Soft round pictures: fire, smoke, frost on the ground, a burnt place.
  const PUFFS = {
    fire: [[0, 'rgba(255,250,214,1)'], [0.3, 'rgba(255,205,96,0.95)'], [0.62, 'rgba(246,112,40,0.8)'], [1, 'rgba(160,36,20,0)']],
    smoke: [[0, 'rgba(150,140,130,0.85)'], [0.55, 'rgba(104,96,90,0.5)'], [1, 'rgba(70,64,62,0)']],
    burnt: [[0, 'rgba(18,10,6,0.62)'], [0.5, 'rgba(28,18,10,0.4)'], [1, 'rgba(40,28,14,0)']],
    ice: [[0, 'rgba(236,252,255,0.72)'], [0.55, 'rgba(186,234,252,0.42)'], [0.9, 'rgba(150,214,246,0.2)'], [1, 'rgba(150,214,246,0)']],
  }
  const puff = (x, y, r, kind) => {
    const p = art.keep(`puff-${kind}`, 72, 72, [36, 36], (g) => {
      const l = g.createRadialGradient(0, 0, 0, 0, 0, 35)
      PUFFS[kind].forEach(([at, c]) => l.addColorStop(at, c))
      g.fillStyle = l; g.beginPath(); g.arc(0, 0, 35, 0, 7); g.fill()
      if (kind !== 'ice') return
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.9; g.lineCap = 'round'; g.beginPath()
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, d = 15 + (i * 7) % 13, px = Math.cos(a) * d, py = Math.sin(a) * d; g.moveTo(px * 0.3, py * 0.3); g.lineTo(px, py); for (const w of [0.55, -0.55]) { g.moveTo(px * 0.66, py * 0.66); g.lineTo(px * 0.66 + Math.cos(a + w) * 5, py * 0.66 + Math.sin(a + w) * 5) } }
      g.stroke()
    })
    ctx.drawImage(p, x - r, y - r * 0.88, r * 2, r * 1.76)
  }
  const burst = (b) => {
    const u = b.t / 34, out = 1 - (1 - Math.min(1, u * 1.7)) ** 3
    if (b.ice) {
      ctx.globalAlpha = 1 - u
      ctx.strokeStyle = '#e4fbff'; ctx.lineWidth = 2.6 * (1 - u) + 0.6; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * out, 0, TAU); ctx.stroke()
      for (let i = 0; i < 10; i++) {
        const a = b.turn + (i / 10) * TAU, d = b.r * out * (0.55 + ((i * 7) % 5) / 12), px = b.x + Math.cos(a) * d, py = b.y + Math.sin(a) * d * 0.86, tall = 13 * (1 - u) * (0.6 + ((i * 3) % 4) / 5)
        ctx.fillStyle = '#58bfe8'; ctx.beginPath(); ctx.moveTo(px - 2.6, py); ctx.lineTo(px, py - tall); ctx.lineTo(px + 2.6, py); ctx.fill()
        ctx.fillStyle = '#f2feff'; ctx.beginPath(); ctx.moveTo(px - 2.6, py); ctx.lineTo(px, py - tall); ctx.lineTo(px, py); ctx.fill()
      }
      ctx.globalAlpha = 1
      return
    }
    for (let i = 0; i < 7; i++) { // smoke that rises, then the fire over it
      const a = b.turn + i * 0.9, d = b.r * 0.5 * out, rise = u * 20
      ctx.globalAlpha = (1 - u) * 0.9
      puff(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d * 0.7 - rise, 10 + u * 15, 'smoke')
    }
    if (u < 0.55) for (let i = 0; i < 4; i++) { ctx.globalAlpha = 1 - u / 0.55; const a = b.turn + i * 1.6, d = i ? b.r * 0.3 * out : 0; puff(b.x + Math.cos(a) * d, b.y - 5 + Math.sin(a) * d * 0.7 - u * 8, b.r * (i ? 0.5 : 0.8) * out, 'fire') }
    ctx.globalAlpha = 1
  }
  const bolt = (b) => {
    const left = 1 - b.t / 11
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'
    for (const [w, color, wild] of [[7, 'rgba(150,100,255,0.4)', 1], [3, '#c9a8ff', 1], [1.3, '#ffffff', 1], [1, 'rgba(226,210,255,0.8)', 2.4]]) {
      ctx.strokeStyle = color; ctx.lineWidth = w * (0.4 + left * 0.6); ctx.globalAlpha = left
      ctx.beginPath()
      b.points.forEach(([x, y], i) => {
        if (!i) { ctx.moveTo(x, y); return }
        const [px, py] = b.points[i - 1], far = Math.hypot(x - px, y - py), n = Math.max(3, Math.round(far / 11)), nx = -(y - py) / far, ny = (x - px) / far
        for (let j = 1; j < n; j++) { const v = Math.sin(j * 12.9 + b.seed + i * 7 + (calm.matches ? 0 : Math.floor(b.t / 2) * 5.1) + wild) * 7 * wild; ctx.lineTo(px + ((x - px) * j) / n + nx * v, py + ((y - py) * j) / n + ny * v) }
        ctx.lineTo(x, y)
      })
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  const castle = () => {
    const [x, y] = land().gate, k = view.turned ? 0.8 : 1, lit = Math.max(s.lives > 0 ? 1 : 0, Math.ceil((s.lives / 20) * WINDOWS)), shake = lost && !calm.matches ? Math.sin(t * 1.4) * lost * 2.6 : 0
    ctx.save()
    ctx.translate(x + shake, y); ctx.scale(k, k)
    FLAGS.forEach(([fx, fy], i) => {
      const wave = (u) => (calm.matches ? 0 : Math.sin(t * 0.09 + i * 2 - u * 3) * 2 * u), tall = 13 + flags * 5
      ctx.strokeStyle = '#4a3222'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(fx, fy + 3); ctx.lineTo(fx, fy - tall); ctx.stroke()
      ctx.fillStyle = s.lives > 0 ? '#ffd23f' : '#6b5a4a'
      ctx.beginPath(); ctx.moveTo(fx, fy - tall); ctx.quadraticCurveTo(fx + 7, fy - tall - 1 + wave(0.5), fx + 15, fy - tall + 3.6 + wave(1)); ctx.quadraticCurveTo(fx + 7, fy - tall + 7 + wave(0.6), fx, fy - tall + 7.6); ctx.fill()
      oval(ctx, fx, fy - tall - 0.8, 1.3, 1.3, '#fff0b0')
    })
    ctx.restore()
    art.put(ctx, x + shake, y, `castle-${lit}-${k}`, 100 * k, 96 * k, [50 * k, 82 * k], (g) => { g.scale(k, k); drawCastle(g, lit) })
  }

  // Dark over everything, with holes where something shines.
  const lamps = (hour) => {
    const list = [], add = (x, y, r, color, power) => list.push([x, y, r, color, power]), on = hour.lamps, flick = (i) => (calm.matches ? 1 : 0.92 + 0.08 * Math.sin(t * 0.13 + i * 2.1))
    if (on > 0.02) {
      land().lanterns.forEach(([x, y], i) => add(x, y - LAMP, 92, '#ffb45e', on * flick(i)))
      const [gx, gy] = land().gate
      if (s.lives > 0) { add(gx, gy - 14, 110, '#ffab52', on * flick(9)); add(gx, gy - 46, 60, '#ffc873', on) }
      for (const q of s.towers) { const [x, y] = view.place(q.x, q.y); add(x, y - 12, q.type === 'frost' ? 76 : q.type === 'lightning' ? 80 : 58, { arrow: '#ffc46b', cannon: '#ffb35a', frost: '#7fdcff', lightning: '#b48bff' }[q.type], on * 0.85) }
      for (const e of s.foes) if (e.look) add(e.look.x, e.look.y - 3, e.size * 4.2, '#c9cfff', on * 0.5) // moonlight on their backs
    }
    for (const p of s.shots) { const f = flying(p); add(f.x, f.y - f.up, p.type === 'arrow' ? 18 : 42, p.type === 'frost' ? '#7fe3ff' : '#ffb35a', 0.7) }
    for (const f of hits) add(f.x, f.y, f.r * 1.2, f.color, 1 - f.t / f.life)
    for (const b of bolts) for (const [x, y] of b.points) add(x, y, 60, '#a77bff', 1 - b.t / 11)
    if (alarm || s.queue.length) { const [x, y] = land().hole; add(x, y, 70, '#ff5a30', 0.45 + alarm * 0.55) }
    return list
  }
  const darken = (hour, list) => {
    const [r, g, b] = hour.light
    if (r > 253 && g > 250 && b > 240) return
    const w = Math.ceil(canvas.width / LIGHT), h = Math.ceil(canvas.height / LIGHT)
    if (night.width !== w || night.height !== h) { night.width = w; night.height = h }
    const kx = w / view.w, ky = h / view.h
    dim.setTransform(1, 0, 0, 1, 0, 0)
    dim.globalCompositeOperation = 'source-over'
    dim.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`; dim.fillRect(0, 0, w, h)
    dim.setTransform(kx, 0, 0, ky, -view.left * kx, -view.top * ky)
    dim.globalCompositeOperation = 'lighter'
    if (hour.lamps > 0.02 || r < 250) for (const [x, y, size, color, power] of list) glow(dim, x, y, size, color, Math.min(1, power))
    ctx.globalCompositeOperation = 'multiply'
    ctx.drawImage(night, view.left, view.top, view.w, view.h)
    ctx.globalCompositeOperation = 'source-over'
  }
  const air = (hour) => {
    const still = calm.matches, now = still ? 0 : t
    if (hour.sun > 0.03) { // sun through the leaves above
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = hour.sun * 0.36
      const w = view.w * 1.2, h = view.h * 1.2
      ctx.drawImage(canopy, view.left - view.w * 0.1 + Math.sin(now * 0.006) * view.w * 0.03, view.top - view.h * 0.1 + Math.cos(now * 0.0047) * view.h * 0.03, w, h)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      if (!still) for (let i = 0; i < 16; i++) {
        const x = view.left + ((i * 97.3 + now * (0.1 + (i % 4) * 0.03)) % (view.w + 20)) - 10, y = view.top + ((i * 61.7 + 9000 - now * 0.05 * (1 + (i % 3))) % view.h) + Math.sin(now * 0.02 + i) * 6
        ctx.globalAlpha = hour.sun * (0.35 + 0.25 * Math.sin(now * 0.03 + i * 2)); oval(ctx, x, y, 0.9 + (i % 3) * 0.3, 0.9 + (i % 3) * 0.3, '#fff6c8')
      }
      ctx.globalAlpha = 1
    }
    if (hour.lamps > 0.4) for (let i = 0; i < 18; i++) { // and at night the fireflies
      const x = view.left + view.w * (0.5 + 0.5 * Math.sin(i * 2.4 + now * 0.0031 * (1 + (i % 3) * 0.3))), y = view.top + view.h * (0.5 + 0.48 * Math.sin(i * 4.1 + now * 0.0024 * (1 + (i % 4) * 0.22))), on = Math.max(0, Math.sin(now * 0.035 + i * 1.7)) * (hour.lamps - 0.4) * 1.6
      if (on > 0.05) { glow(ctx, x, y, 9, '#d8ff7a', on * 0.8); oval(ctx, x, y, 0.9, 0.9, '#fbffd6') }
    }
    if (!still) for (let i = 0; i < 4; i++) { // a leaf comes down now and then
      const u = ((now + i * 310) % 1240) / 420
      if (u > 1) continue
      const n = Math.floor((now + i * 310) / 1240), x = view.left + view.w * ((n * 0.37 + i * 0.29) % 1) + Math.sin(u * 9) * 14, y = view.top - 10 + u * (view.h * (0.5 + ((n + i) % 3) * 0.2))
      ctx.save(); ctx.globalAlpha = Math.min(1, (1 - u) * 5); ctx.translate(x, y); ctx.rotate(Math.sin(u * 9) * 0.8 + i); art.put(ctx, 0, 0, `leaf-${i}`, 12, 10, [6, 5], (g) => drawLeaf(g, i)); ctx.restore()
    }
  }

  function draw() {
    if (!s) return
    const k = canvas.width / view.w
    if (k !== scale) { scale = k; canvas.dataset.k = k; art.scale(k); canopy = makeCanopy() } // also after the device took their memory (stageCanvas)
    const hour = hourOf(day)
    ctx.imageSmoothingQuality = 'high'
    view.stamp(ctx, 'forest', 'forest', (g) => paintForest(g, view))
    feel.before(ctx, view)

    for (const m of marks) { ctx.globalAlpha = Math.min(1, (300 - m.t) / 90); puff(m.x, m.y, m.r, m.kind) }
    ctx.globalAlpha = 1
    if (chosen) { const [x, y] = view.place(chosen.x, chosen.y); reach(x, y, TOWERS[chosen.type].tiers[chosen.tier].range, TOWERS[chosen.type].accent) }
    if (mode === 'ready' && !s.towers.length && !aim) GOOD.forEach(([c, r], i) => { const [x, y] = view.place((c + 0.5) * TILE, (r + 0.5) * TILE), u = calm.matches ? 0.5 : (t / 70 + i / 3) % 1; ctx.globalAlpha = 1; corners(x, y, 15, 'rgba(255,246,214,0.85)', 1.6); ctx.globalAlpha = 1 - u; ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6 + u * 16, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1 })
    aimed()

    // Everything that stands, from the back to the front.
    const stand = []
    for (const q of s.towers) { const [x, y] = view.place(q.x, q.y); stand.push([y + FOOT, () => {
      const l = q.look, grow = calm.matches ? 1 : spring(l.born / 18), up = calm.matches ? 1 : spring(l.up)
      shade(x, y + FOOT, 15 + q.tier, hour)
      if (grow < 1 || up !== 1) { ctx.save(); ctx.translate(x, y + FOOT); ctx.scale(2 - Math.min(2, grow * (0.6 + up * 0.4)) * 1, grow * (0.6 + up * 0.4)); body(q.type, q.tier, 0, 0, l.a, q.cd <= 0.12, l.kick); ctx.restore() } else body(q.type, q.tier, x, y + FOOT, l.a, q.cd < TOWERS[q.type].tiers[q.tier].fire * 0.45, l.kick)
      if (q.type === 'lightning' || q.type === 'frost') { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y + FOOT - high(q) + 2, 20 + l.kick * 24, q.type === 'frost' ? '#6fd6ff' : '#a77bff', (calm.matches ? 0.3 : 0.24 + 0.1 * Math.sin(t * 0.08 + q.c)) + l.kick * 0.5); ctx.globalCompositeOperation = 'source-over' }
      if (q === chosen) corners(x, y, 18, '#fff3d0')
    }]) }
    for (const e of s.foes) {
      const l = e.look
      if (!l) continue
      const cold = s.time < e.slowUntil
      stand.push([l.y, () => {
        shade(l.x, l.y + 1, e.size * 0.9, hour)
        bug(e, l.x, l.y, l.a, l.pace, cold)
        if (l.hit > 0.05) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = l.hit * (calm.matches ? 0.3 : 0.75); bug(e, l.x, l.y, l.a, l.pace, cold); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over' }
      }])
    }
    for (const f of fallen) stand.push([f.y - 4, () => { // on its back, legs in the air
      const u = f.t / 46, hop = calm.matches ? 0 : Math.sin(Math.min(1, u * 2.4) * Math.PI) * 13, over = calm.matches ? -0.85 : 1 - Math.min(1, u * 3) * 1.85
      ctx.save(); ctx.globalAlpha = Math.min(1, (1 - u) * 2.4); ctx.translate(f.x, f.y - hop - f.size * 0.3); ctx.rotate(u * 0.5); ctx.scale(1, over); bug(f, 0, 0, f.a, 0.3, false); ctx.restore()
    }])
    stand.push([land().gate[1] + 1, castle])
    stand.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]())

    shots()
    blasts.forEach(burst)
    air(hour)
    const list = lamps(hour)
    darken(hour, list)
    ctx.globalCompositeOperation = 'lighter'
    if (hour.lamps > 0.1) { for (const [x, y] of land().lanterns) glow(ctx, x, y - LAMP, 13, '#ffc46b', hour.lamps * 0.8) }
    if (!calm.matches) for (const f of hits) glow(ctx, f.x, f.y, f.r * 0.62, f.color, (1 - f.t / f.life) * 0.55)
    ctx.globalCompositeOperation = 'source-over'
    bolts.forEach(bolt)

    // How much is left of whom, only where something is gone.
    for (const e of s.foes) {
      const l = e.look, big = e.type === 'boss'
      if (!l || (l.hp > 0.995 && !big)) continue
      const w = big ? 46 : e.size * 2.3, h = Math.max(big ? 5 : 3.4, 3 * view.dot), y = l.y - e.size * (big ? 2 : 1.9) - 3
      ctx.fillStyle = 'rgba(12,8,6,0.8)'; ctx.beginPath(); ctx.roundRect(l.x - w / 2 - 1.2, y - 1.2, w + 2.4, h + 2.4, h); ctx.fill()
      ctx.fillStyle = l.hp > 0.5 ? '#8fdc5a' : l.hp > 0.25 ? '#ffc53d' : '#ff6b52'; ctx.beginPath(); ctx.roundRect(l.x - w / 2, y, Math.max(h, w * l.hp), h, h / 2); ctx.fill()
    }
    for (const c of coins) {
      const u = c.t / 56, y = c.y - (calm.matches ? 14 : 26 * (1 - (1 - u) ** 2)), r = c.big ? 11 : 6.4
      ctx.globalAlpha = Math.min(1, (1 - u) * 3)
      coin(c.x - r * 1.1, y - r * 0.7, r)
      say(ctx, `+${c.n}`, c.x + r * 1.6, y, '#ffe08a', c.big ? 26 : 14, 800)
    }
    ctx.globalAlpha = 1
    feel.after(ctx)
    if (lost && !calm.matches) { const g = ctx.createRadialGradient(view.left + view.w / 2, view.top + view.h / 2, Math.min(view.w, view.h) * 0.4, view.left + view.w / 2, view.top + view.h / 2, Math.max(view.w, view.h) * 0.62); g.addColorStop(0, 'rgba(200,30,20,0)'); g.addColorStop(1, `rgba(200,30,20,${lost * 0.42})`); ctx.fillStyle = g; ctx.fillRect(view.left, view.top, view.w, view.h) }
    if (ended) { ctx.fillStyle = `rgba(10,6,16,${Math.min(0.5, ended / 150)})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  /* ── Hands ───────────────────────────────────────── */
  const tileOf = (e) => { const [x, y] = view.at(e), c = Math.floor(x / TILE), r = Math.floor(y / TILE); return onMap(c, r) ? { c, r } : null }
  const onDown = (e) => { if (e.button) return; press = { id: e.pointerId, touch: e.pointerType !== 'mouse' }; canvas.setPointerCapture?.(e.pointerId); aim = tileOf(e) }
  const onMove = (e) => {
    if (press ? press.id !== e.pointerId : e.pointerType !== 'mouse') return
    aim = tileOf(e)
    canvas.style.cursor = aim && !s.over && (towerAt(s, aim.c, aim.r) || isFree(s, aim.c, aim.r)) ? 'pointer' : 'default'
  }
  // A finger aims while it is down and builds where it lets go.
  const onUp = (e) => {
    if (!press || press.id !== e.pointerId) return
    const { touch } = press, to = tileOf(e)
    press = null
    if (to) act(to.c, to.r)
    aim = touch ? null : to
  }
  const onCancel = () => { press = null; aim = null }
  const onLeave = () => { if (!press && !aim?.keys) aim = null }
  const typing = (e) => e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || document.querySelector('[role="dialog"]')
  const onKey = (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (e.type === 'keyup') { held[key] = false; return }
    if (typing(e)) return
    if (/^Arrow/.test(key) || key === ' ') e.preventDefault()
    if (e.repeat || (e.target.closest?.('button') && (key === ' ' || key === 'Enter'))) return
    held[key] = true
    if (rests() || s.over) return
    if (/^Arrow/.test(key)) walk()
    else if (key === 'Enter') { if (aim) act(aim.c, aim.r); else walk() }
    else if (key === ' ') call()
    else if (key === 'u') better()
    else if (key === 's') away()
    else if (key === 'f') { fast = fast === 1 ? 2 : 1; show(true) }
    else if (key === 'Escape') { choose(null); aim = null }
    else if (key >= '1' && key <= '4') pick(Object.keys(TOWERS)[key - 1])
  }
  const pick = (to) => { type = to; chosen = null; sfx.tick(); show(true) }
  const pause = () => { if (mode === 'playing') setMode('paused') }
  const hidden = () => { if (document.hidden) pause() }
  const ears = [[window, 'keydown', onKey], [window, 'keyup', onKey], [window, 'blur', () => { held = {} }], [document, 'visibilitychange', hidden], [canvas, 'pointerdown', onDown], [canvas, 'pointermove', onMove], [canvas, 'pointerup', onUp], [canvas, 'pointercancel', onCancel], [canvas, 'pointerleave', onLeave]]
  ears.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: what !== 'keydown' }))

  begin()
  raf = requestAnimationFrame(frame)
  return {
    begin, pause, call, pick, choose,
    upgrade: better,
    sell: away,
    speed: () => { fast = fast === 1 ? 2 : 1; show(true) },
    goOn: () => { if (mode === 'won') setMode('playing') },
    toggle: () => { if (mode === 'playing') setMode('paused'); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); view.stop(); ears.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}

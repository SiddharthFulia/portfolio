// The greenhouse as one sees it: the training on the shelves, the show in the large box,
// and what the net makes of it. All of it is laid out in the pixels of the page.
//
//   const board = makeBoard(canvas, host)     host.current = { cfg, speed, sight, onMode, onShow }
//   onShow = { panel, words }                 each is called only when it has something new
//   begin()  toggle()  skip()  watch(i or null: the best so far)  close()
//
// The show does not touch the training: it plays the best runs again, slow enough to follow.
import fillCanvas from '../../../components/arcade/fillCanvas'
import { getSfx } from '../../../components/arcade/sfx'
import { BOARD, HIDDEN, INPUT, look, mind, newSnake, newWorld, nextGeneration, pull, push, round, stepSnake, think, WAYS } from './engine'
import { layoutOf, paintBed, paintGlass, paintHouse, placeOf } from './house'
import { drawApple, drawPython, drawTiny } from './python'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const { sin, cos, PI, min, max, floor } = Math
const PACE = 7.5            // steps a second in the show
const DULL = 45             // steps without an apple until the show moves on
const FONT = 'Poppins, sans-serif'
const END = { wall: 'Ran into the wall', self: 'Bit its own tail', hunger: 'Went in circles', full: 'No room is left' }
const MOVE = ['up', 'right', 'down', 'left']
const soft = (k) => k * k * (3 - 2 * k)

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), shown = {}, pictures = new Map()
  let w, room = null, box = null, still = null, mode = 'playing', raf = 0, last = 0, due = 0, t = 0
  let show = null, tail = null, part = 0, wait = 0, ate = 0, own = null, born = 0, seen = null, hover = -1, news = null, tone = {}, pop = 0, turn = 0

  const kept = (key, size, paint) => {
    let c = pictures.get(key)
    if (!c) { if (pictures.size > 24) pictures.clear(); c = document.createElement('canvas'); c.width = c.height = max(1, Math.round(size * room.k)); const g = c.getContext('2d'); g.scale(c.width / size, c.height / size); paint(g); pictures.set(key, c) }
    return c
  }
  const again = (name, gap, play) => { if (t - (tone[name] ?? -9) > gap) { tone[name] = t; play() } }

  /* ── The show ────────────────────────────────────── */
  // In the large box: the one that was picked, or by turns the best run of all and that of the last generation.
  function raise() {
    const { best, latest } = w, run = own ?? (best.score && ((turn ^= 1) || best === latest) ? best : latest) ?? w.pop[0]
    show = newSnake(run.genome, host.current.cfg.foodCount, run.log)
    show.title = run.title ?? (run === best ? [`Best run so far, generation ${run.gen}`, `Best so far, gen ${run.gen}`] : run === latest ? [`Best of generation ${run.gen}`, `Best of gen ${run.gen}`] : ['Not trained yet'])
    show.best = run === best
    tail = show.body.at(-1); part = 0; wait = 0; born = t; ate = -9
  }
  function act() {
    const at = show.body.at(-1), got = stepSnake(show, host.current.cfg.visionDist)
    tail = got ? show.body.at(-1) : at
    if (got) { ate = t; again('ate', 0.2, sfx.coin) }
    if (show.alive && show.hungry > DULL) { show.alive = false; show.end = 'hunger' }
    if (!show.alive) { wait = show.score > 2 ? 1.5 : 0.9; if (show.end !== 'hunger') again('end', 0.5, sfx.place) }
    // A better one is there: it takes over as soon as this one has found nothing for a while.
    if (show.alive && !own && !show.best && news && show.hungry > 12) { turn = 0; wait = 0.01 }
  }

  /* ── The training ────────────────────────────────── */
  function next() {
    const { score, average, record } = nextGeneration(w, host.current.cfg)
    pop = t
    if (record) { news = { text: `New best: ${score} ${score === 1 ? 'apple' : 'apples'}`, until: t + 2.6 }; again('best', 0.8, score >= 20 ? sfx.win : sfx.level) } else again('next', 0.35, sfx.tick)
    tell('panel', { gen: w.gen, score, average, best: w.best.score })
  }
  const tell = (name, now) => { const text = JSON.stringify(now); if (text !== shown[name]) { shown[name] = text; host.current.onShow[name]?.(now) } }
  const setMode = (to) => { mode = to; host.current.onMode(to) }
  function begin() {
    w = newWorld(host.current.cfg)
    own = null; news = null; due = 0; tone = {}; t = 0; pop = 0; turn = 0; box = null
    raise(); seen = null
    tell('panel', { gen: 1, score: 0, average: 0, best: 0 }); tell('words', { own: false })
    setMode('playing')
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const dt = min(0.05, (now - last) / 1000)
    last = now
    if (mode === 'playing') {
      t += dt; due += dt
      const n = floor(due * 20 * host.current.speed)
      due -= n / (20 * host.current.speed)
      for (let i = 0; i < n; i++) if (!round(w, host.current.cfg)) { next(); break }
      if (wait > 0) { if ((wait -= dt) <= 0) raise() } else { part += dt * PACE; while (part >= 1 && show.alive) { part -= 1; act() } if (!show.alive) part = 1 }
      if (news && news.until < t) news = null
    } else if (shown.still === `${mode}${canvas.width}${hover}`) return
    shown.still = mode === 'playing' ? null : `${mode}${canvas.width}${hover}`
    draw()
  }

  /* ── The picture ─────────────────────────────────── */
  const words = (text, x, y, { size = 14, weight = 600, color = '#f3ead6', align = 'left', most } = {}) => { ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color; ctx.fillText(text, x, y, most) }
  // The first of these texts that has room.
  const fits = (list, most, size) => { ctx.font = `700 ${size}px ${FONT}`; return list.find((q) => ctx.measureText(q).width <= most) ?? list.at(-1) }
  const leaderOf = () => { let a = null; for (const s of w.pop) if (s.alive && (!a || s.score > a.score)) a = s; return a }

  function large() {
    const { x, y, size } = box.hero, u = size / BOARD, small = box.small
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, size, size); ctx.clip()
    ctx.drawImage(kept('bed', size, (g) => paintBed(g, size, BOARD)), x, y, size, size)
    ctx.translate(x, y)
    const at = ([c, r]) => [(c + 0.5) * u, (r + 0.5) * u], k = show.alive || !show.end ? min(1, part) : show.end === 'hunger' ? 1 : min(1, part), path = show.body.map(at)
    // Between two steps: the head is on its way into the new cell, the tail leaves its old one.
    const head = path[0], neck = path[1] ?? head
    path[0] = [neck[0] + (head[0] - neck[0]) * k, neck[1] + (head[1] - neck[1]) * k]
    if (tail) { const end = path.at(-1), from = at(tail); path.push([from[0] + (end[0] - from[0]) * k, from[1] + (end[1] - from[1]) * k]) }
    if (host.current.sight && show.alive) sight(path[0], u)
    for (const f of show.foods) if (f) { const [fx, fy] = at(f), up = calm.matches ? 1 : 1 + sin(t * 3 + f[0]) * 0.04; ctx.save(); ctx.translate(fx, fy); ctx.scale(up, up); const s = u * 1.4; ctx.drawImage(kept('apple', s, (g) => { g.translate(s / 2, s / 2); drawApple(g, u * 0.95) }), -s / 2, -s / 2, s, s); ctx.restore() }
    const grown = calm.matches ? 1 : min(1, (t - born) / 0.35)
    ctx.globalAlpha = grown
    drawPython(ctx, path.length > 1 ? path : [path[0], [path[0][0] - 1, path[0][1]]], u, { t: calm.matches ? 0 : t, alive: show.alive || show.end === 'hunger' })
    ctx.globalAlpha = 1
    const since = t - ate
    if (since < 0.5) { ctx.globalAlpha = 1 - since * 2; ctx.strokeStyle = '#ffe7a8'; ctx.lineWidth = u * 0.1; ctx.beginPath(); ctx.arc(...path[0], u * (0.5 + (calm.matches ? 0.4 : since * 2.2)), 0, 7); ctx.stroke(); ctx.globalAlpha = 1 }
    if (!show.alive && show.end) { // why this run is over
      const text = END[show.end], s = small ? 13 : 17; ctx.font = `700 ${s}px ${FONT}`; const wide = ctx.measureText(text).width + s * 1.8
      ctx.fillStyle = 'rgba(8,20,16,0.86)'; ctx.beginPath(); ctx.roundRect(size / 2 - wide / 2, size - s * 3.1, wide, s * 2.2, s * 0.8); ctx.fill(); words(text, size / 2, size - s * 1.65, { size: s, weight: 700, align: 'center' })
    }
    ctx.drawImage(kept('glass', size, (g) => paintGlass(g, size)), 0, 0, size, size)
    ctx.restore()
    const s = small ? 13 : 16, up = y - (small ? 9 : 14)
    words(fits(show.title, size - s * 5.2, s), x, up, { size: s, weight: 700, color: '#ffd98a', most: size - s * 5.2 }); words(`${show.score} eaten`, x + size, up, { size: s, weight: 700, align: 'right' })
  }
  // What it sees: a light line each way, a warm one to an apple, a pale one to its own body.
  function sight([hx, hy], u) {
    const { visionDist } = host.current.cfg, [cx, cy] = show.body[0], X = (cx + 0.5) * u, Y = (cy + 0.5) * u
    WAYS.forEach(([dx, dy]) => {
      let far = 1, food = 0, self = 0
      for (; far <= visionDist; far++) { const x = cx + dx * far, y = cy + dy * far; if (x < 0 || y < 0 || x >= BOARD || y >= BOARD) break; if (!food && show.foods.some((f) => f && f[0] === x && f[1] === y)) food = far; if (!self && show.body.some((q, i) => i && q[0] === x && q[1] === y)) self = far }
      const line = (n, color, wide, [x, y] = [X, Y]) => { const ex = x + dx * n * u, ey = y + dy * n * u, l = ctx.createLinearGradient(hx, hy, ex, ey); l.addColorStop(0, `${color}00`); l.addColorStop(0.25, `${color}aa`); l.addColorStop(1, color); ctx.strokeStyle = l; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke(); return [ex, ey] }
      ctx.lineCap = 'round'; ctx.globalAlpha = 0.3
      const [ex, ey] = line(far - 0.5, '#d9ffe6', max(1, u * 0.045), [hx, hy]); ctx.fillStyle = '#d9ffe6'; ctx.beginPath(); ctx.arc(ex, ey, max(1.6, u * 0.07), 0, 7); ctx.fill()
      if (self) { ctx.globalAlpha = 0.6; line(self, '#fff0b0', max(1.2, u * 0.07)) }
      if (food) { ctx.globalAlpha = 0.95; const [fx, fy] = line(food, '#ff8a6a', max(1.6, u * 0.1)); ctx.strokeStyle = '#ffb59c'; ctx.lineWidth = max(1.4, u * 0.06); ctx.beginPath(); ctx.arc(fx, fy, u * 0.58, 0, 7); ctx.stroke() }
      ctx.globalAlpha = 1
    })
  }

  function shelves() {
    const { crowd, small } = box, n = w.pop.length, lead = leaderOf(), up = crowd.y - (small ? 7 : 14), s = small ? 13 : 16, alive = w.pop.reduce((q, a) => q + a.alive, 0)
    if (!box.wide || crowd.size) { const tight = crowd.w < 240; words(`${tight ? 'Gen' : 'Generation'} ${w.gen}`, crowd.x, up, { size: s, weight: 700 }); words(`${alive} of ${n}${tight ? '' : ' still going'}`, crowd.x + crowd.w, up, { size: small ? 12.5 : 14, weight: 500, color: '#c9d6c6', align: 'right' }) }
    if (crowd.size < 12) return
    const q = crowd.size, u = q / BOARD, fresh = (t - pop) / 0.42, r = max(2, q * 0.05)
    const lit = kept('lit', q, (g) => { g.beginPath(); g.roundRect(0, 0, q, q, r); g.clip(); paintBed(g, q, BOARD); g.strokeStyle = '#d8a54a'; g.lineWidth = max(1.6, q * 0.03); g.beginPath(); g.roundRect(0, 0, q, q, r); g.stroke() })
    const dark = kept('dark', q, (g) => { g.beginPath(); g.roundRect(0, 0, q, q, r); g.clip(); paintBed(g, q, BOARD); g.fillStyle = 'rgba(9,20,18,0.7)'; g.fillRect(0, 0, q, q); g.strokeStyle = '#5c4d2c'; g.lineWidth = max(1.6, q * 0.03); g.beginPath(); g.roundRect(0, 0, q, q, r); g.stroke() })
    w.pop.forEach((a, i) => {
      const [x, y] = placeOf(box, n, i)
      ctx.drawImage(a.alive ? lit : dark, x, y, q, q)
      if (a.alive) for (const f of a.foods) if (f) { ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(x + (f[0] + 0.5) * u, y + (f[1] + 0.5) * u, max(1.8, u * 0.62), 0, 7); ctx.fill() }
      drawTiny(ctx, a.body, x, y, u, a.alive)
      if (fresh < 1 && !calm.matches && host.current.speed <= 8) egg(x + q / 2, y + q / 2, q * 0.17, fresh)
      if (a === lead || i === hover) { ctx.strokeStyle = i === hover ? '#ffffff' : '#ffe08a'; ctx.lineWidth = max(2, q * 0.045); ctx.beginPath(); ctx.roundRect(x - 1, y - 1, q + 2, q + 2, r + 1); ctx.stroke() }
      if (a === lead && a.score) { // how many the leader has eaten
        const s2 = max(12, min(15, q * 0.2)), text = String(a.score); ctx.font = `800 ${s2}px ${FONT}`; const wide = max(s2 * 1.4, ctx.measureText(text).width + s2 * 0.8)
        ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.roundRect(x + q - wide + 3, y - 4, wide, s2 * 1.35, s2 * 0.6); ctx.fill(); words(text, x + q - wide / 2 + 3, y - 4 + s2 * 1.05, { size: s2, weight: 800, color: '#2b1a08', align: 'center' })
      }
    })
  }
  function egg(x, y, r, k) {
    const open = soft(max(0, k * 1.6 - 0.5)) * r, half = (d) => { ctx.save(); ctx.translate(x, y + d * open * 0.8); ctx.rotate(d * open * 0.02); ctx.fillStyle = d < 0 ? '#fff3d6' : '#e5d3a8'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.8, r, 0, d < 0 ? PI : 0, d < 0 ? PI * 2 : PI); for (let i = 1; i < 6; i++) ctx.lineTo(r * 0.8 * (i % 6) / 3 * d - r * 0.8 * d, (i % 2 ? 0.16 : -0.1) * r); ctx.closePath(); ctx.fill(); ctx.restore() }
    ctx.globalAlpha = 1 - max(0, k - 0.6) * 2.5; half(1); half(-1); ctx.globalAlpha = 1
  }

  // The slate of the net: eight ways in, twelve cells, one of four moves out.
  function net() {
    const { x, y, w: wide, h } = box.net, small = box.small, s = small ? 12 : 14, top = y + s * 1.75
    if (show.alive || !seen) { const see = look(show, host.current.cfg.visionDist), move = think(show.genome, see), now = seen ??= { in: new Float32Array(INPUT), hid: new Float32Array(HIDDEN), move: 1 }; for (let i = 0; i < INPUT; i++) now.in[i] += (see[i] - now.in[i]) * 0.3; for (let i = 0; i < HIDDEN; i++) now.hid[i] += (mind.hidden[i] - now.hid[i]) * 0.3; now.move = move }
    const food = WAYS.findIndex((_, d) => seen.in[d * 3 + 1] > 0.5)
    words(!show.alive ? 'Its net' : food >= 0 ? `Sees an apple, goes ${MOVE[seen.move === (show.dir + 2) % 4 ? show.dir : seen.move]}` : 'Sees no apple', x + s * 0.9, y + s * 1.5, { size: s, weight: 700, color: food >= 0 && show.alive ? '#ffb59c' : '#f3ead6', most: wide - s * 1.8 })
    const low = y + h - s * 0.8, mid = (top + low) / 2 + 2, R = min((low - top) / 2, wide * 0.17), ox = x + s * 0.9 + R, hx = x + wide * 0.62, vx = x + wide - s - (small ? 10 : 16), tip = (d, r) => { const a = d * PI / 4 - PI / 2; return [ox + cos(a) * r, mid + sin(a) * r] }
    const cell = (i) => [hx, top + 4 + (low - top - 8) * (i / (HIDDEN - 1))], out = (i) => [vx, top + (low - top) * (0.13 + i * 0.247)]
    ctx.lineCap = 'round'
    for (let i = 0; i < INPUT; i++) { // only what carries something now
      const from = tip(floor(i / 3), R)
      for (let j = 0; j < HIDDEN; j++) { const v = seen.in[i] * pull(show.genome, i, j), a = min(0.75, Math.abs(v) * 0.55); if (a < 0.09) continue; const [cx, cy] = cell(j); ctx.globalAlpha = a; ctx.strokeStyle = v > 0 ? '#ffb454' : '#58b8e8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...from); ctx.bezierCurveTo(from[0] + R * 0.8, from[1], cx - R, cy, cx, cy); ctx.stroke() }
    }
    for (let j = 0; j < HIDDEN; j++) for (let o = 0; o < 4; o++) { const v = seen.hid[j] * push(show.genome, j, o), a = min(0.85, Math.abs(v) * 0.6) * (o === seen.move ? 1 : 0.45); if (a < 0.07) continue; const [cx, cy] = cell(j), [ex, ey] = out(o); ctx.globalAlpha = a; ctx.strokeStyle = v > 0 ? '#ffb454' : '#58b8e8'; ctx.lineWidth = o === seen.move ? 1.6 : 1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.bezierCurveTo((cx + ex) / 2, cy, (cx + ex) / 2, ey, ex - 8, ey); ctx.stroke() }
    ctx.globalAlpha = 1
    for (let d = 0; d < 8; d++) { // near walls are long and pale, an apple is a red dot, its own body a yellow one
      const near = seen.in[d * 3], [ax, ay] = tip(d, R * 0.24), [bx, by] = tip(d, R * (0.3 + 0.62 * near)), dot = max(2.2, R * 0.1)
      ctx.strokeStyle = 'rgba(217,255,230,0.2)'; ctx.lineWidth = max(2, R * 0.09); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(...tip(d, R * 0.92)); ctx.stroke()
      ctx.strokeStyle = '#d9ffe6'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke()
      for (const [q, color] of [[1, '#ff6a50'], [2, '#ffd35a']]) if (seen.in[d * 3 + q] > 0.08) { ctx.globalAlpha = seen.in[d * 3 + q]; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(...tip(d, R * (q === 1 ? 0.98 : 0.72)), dot * 1.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
    }
    ctx.fillStyle = '#ffc23c'; ctx.beginPath(); ctx.arc(ox, mid, R * 0.17, 0, 7); ctx.fill()
    for (let j = 0; j < HIDDEN; j++) { const [cx, cy] = cell(j), v = seen.hid[j], r = min(5, (low - top) / 30); ctx.fillStyle = '#132320'; ctx.beginPath(); ctx.arc(cx, cy, r + 1.4, 0, 7); ctx.fill(); ctx.fillStyle = v > 0 ? `rgba(255,180,84,${0.25 + v * 0.75})` : `rgba(88,184,232,${0.25 - v * 0.75})`; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill() }
    for (let o = 0; o < 4; o++) { const [cx, cy] = out(o), on = o === seen.move, r = min(small ? 9 : 14, (low - top) * 0.115); ctx.fillStyle = on ? '#ffc23c' : 'rgba(217,255,230,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.save(); ctx.translate(cx, cy); ctx.rotate((o - 1) * PI / 2); ctx.strokeStyle = on ? '#2b1a08' : '#a9bdae'; ctx.lineWidth = max(1.6, r * 0.2); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-r * 0.45, 0); ctx.lineTo(r * 0.45, 0); ctx.moveTo(r * 0.1, -r * 0.36); ctx.lineTo(r * 0.46, 0); ctx.lineTo(r * 0.1, r * 0.36); ctx.stroke(); ctx.restore() }
  }
  // The slate of the progress: a bar of apples for the best of each generation, a line for all.
  function chart() {
    const { x, y, w: wide, h } = box.chart, small = box.small, s = small ? 12 : 14, list = w.history, most = max(3, ...list), pad = s * 0.9, foot = y + h - (small ? 9 : 26), top = y + s * 2.3, across = wide - pad * 2, d = across / max(12, list.length)
    words(small ? 'Best of each' : 'Best of each generation', x + pad, y + s * 1.5, { size: s, weight: 700, most: wide - pad * 2 - (list.length ? s * 2.2 : 0) })
    ctx.strokeStyle = 'rgba(217,255,230,0.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + pad, foot + 0.5); ctx.lineTo(x + wide - pad, foot + 0.5); ctx.stroke()
    if (!list.length) { words('After the first', x + wide / 2, (top + foot) / 2 + 5, { size: s, weight: 500, color: '#a9bdae', align: 'center', most: across }); return }
    const high = (v) => (foot - top) * (v / most), now = calm.matches ? 1 : min(1, (t - pop) / 0.3)
    list.forEach((v, i) => { const tall = max(2, high(v) * (i === list.length - 1 ? soft(now) : 1)), bw = max(2, min(d * 0.72, 22)), bx = x + pad + d * i + (d - bw) / 2, top2 = v === max(...list); ctx.fillStyle = top2 ? '#ff7a5c' : '#c8893a'; ctx.beginPath(); ctx.roundRect(bx, foot - tall, bw, tall, [min(4, bw / 2), min(4, bw / 2), 0, 0]); ctx.fill() })
    if (w.averages.length > 1) { for (const [lw, c] of [[4, '#132320'], [2, '#d9ffe6']]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.beginPath(); w.averages.forEach((v, i) => { const px = x + pad + d * (i + 0.5), py = foot - high(v); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py) }); ctx.stroke() } }
    words(String(max(...list)), x + wide - pad, y + s * 1.5, { size: s, weight: 800, color: '#ff9a7c', align: 'right' })
    if (!small) { ctx.strokeStyle = '#d9ffe6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + pad, y + h - 11); ctx.lineTo(x + pad + 16, y + h - 11); ctx.stroke(); words('average of all', x + pad + 23, y + h - 7, { size: 12, weight: 500, color: '#c9d6c6' }) }
  }

  function draw() {
    if (!room || !w) return
    if (!box || box.n !== w.pop.length) { box = { ...layoutOf(room.w, room.h, w.pop.length), n: w.pop.length }; pictures.clear(); still = document.createElement('canvas'); still.width = canvas.width; still.height = canvas.height; const g = still.getContext('2d'); g.scale(canvas.width / room.w, canvas.height / room.h); paintHouse(g, room.w, room.h, box) }
    ctx.drawImage(still, 0, 0, room.w, room.h)
    large(); shelves(); net(); chart()
    if (news) { const { x, y, size } = box.hero, s = box.small ? 15 : 22, k = calm.matches ? 1 : min(1, (2.6 - (news.until - t)) / 0.2); ctx.font = `800 ${s}px ${FONT}`; const wide = ctx.measureText(news.text).width + s * 2; ctx.globalAlpha = min(1, (news.until - t) * 3) * k; ctx.fillStyle = '#ffc23c'; ctx.beginPath(); ctx.roundRect(x + size / 2 - wide / 2, y + s * 0.8, wide, s * 2, s); ctx.fill(); words(news.text, x + size / 2, y + s * 2.15, { size: s, weight: 800, color: '#2b1a08', align: 'center' }); ctx.globalAlpha = 1 }
  }

  /* ── Hands ───────────────────────────────────────── */
  const boxAt = (e) => { if (!box) return -1; const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) * room.w / r.width, y = (e.clientY - r.top) * room.h / r.height, q = box.crowd.size, more = q < 40 ? 4 : 2; for (let i = 0; i < w.pop.length; i++) { const [bx, by] = placeOf(box, w.pop.length, i); if (x > bx - more && x < bx + q + more && y > by - more && y < by + q + more) return i } return -1 }
  function watch(i) {
    own = i === null ? null : { genome: w.pop[i].genome, log: [...w.pop[i].log], title: [`Snake ${i + 1} of generation ${w.gen}`, `Snake ${i + 1}, gen ${w.gen}`] }
    raise(); sfx.pop(); tell('words', { own: Boolean(own) })
  }
  const onMove = (e) => { if (e.pointerType !== 'mouse') return; hover = boxAt(e); canvas.style.cursor = hover >= 0 ? 'pointer' : 'default' }
  const onDown = (e) => { if (e.button || mode !== 'playing') return; const i = boxAt(e); if (i >= 0) watch(i) }
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target.closest?.('[role="slider"]') || document.querySelector('[role="dialog"]') || mode !== 'playing') return
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key, way = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -(box?.crowd.cols ?? 1), ArrowDown: box?.crowd.cols ?? 1 }[key]
    if (way) { e.preventDefault(); const n = w.pop.length; hover = hover < 0 ? 0 : hover + way >= 0 && hover + way < n ? hover + way : hover } else if (key === 'Enter' && hover >= 0 && !e.repeat && !e.target.closest?.('button')) watch(hover); else if (key === 'n') skip(); else if (key === 'b' && own && !e.repeat) watch(null)
  }
  const skip = () => { if (mode !== 'playing') return; for (const s of w.pop) s.alive = false; next() }
  const leave = () => { if (document.hidden && mode === 'playing') setMode('paused') }
  const ears = [[window, 'keydown', onKey], [document, 'visibilitychange', leave], [canvas, 'pointermove', onMove], [canvas, 'pointerdown', onDown], [canvas, 'pointerleave', () => { hover = -1 }]]
  ears.forEach(([on, name, does]) => on.addEventListener(name, does))
  begin()
  const stop = fillCanvas(canvas, (a, b, k) => { room = { w: a, h: b, k }; box = null; draw() })
  raf = requestAnimationFrame((now) => { last = now; frame(now) })
  return {
    begin, skip, watch,
    toggle: () => setMode(mode === 'playing' ? 'paused' : 'playing'),
    close() { cancelAnimationFrame(raf); stop(); ears.forEach(([on, name, does]) => on.removeEventListener(name, does)) },
  }
}

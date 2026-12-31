// The mine as one sees it: loop, picture, sound and hands around the rules.
//
//   const board = makeBoard(canvas, host)     host.current = { cfg, onShow }
//   onShow = { panel, rooms, words }          each is called only when it has something new
//   press(id)  let go with release()          from the button of a room: buys, and goes on buying
//   buyOne(id)  rise()  begin()  undo()  enter()  hold(on)  close()
import { glow } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import fillCanvas from '../../../components/arcade/fillCanvas'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import { getSfx } from '../../../components/arcade/sfx'
import { ACHIEVEMENTS, buy, costOf, fmt, gainAt, gainNow, newMine, opened, perSecond, prestige, rate, reached, spell, swing, tick, TIERS } from './engine'
import { COATS, drawMiner, drawPusher, METALS, TIP } from './people'
import { drawCage, drawCracks, drawLandLive, drawSky, drawTrain, drawWay, hourOf, houseOf, lampsOf, nugget, paintHall, paintHeap, paintLand, paintRock, planOf } from './place'
import { drawCart, liveRoom, oreOf, paintRoom } from './rooms'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const KEY = 'sid-idle-miner-v1'
const DAY = 240          // seconds from one morning to the next
const AGAIN = 0.24       // a held rock is struck again after so long
const CART = 10          // strikes that fill the cart
const LEVELS = 9         // pictures of one stroke
const TIER = Object.fromEntries(TIERS.map((t) => [t.id, t]))
const BUY_KEYS = '1234567890-='
const luck = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }
const ease = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k) }

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), steps = fixedSteps(), shown = {}
  let plan = null, k = 1, view = null, still = null, pictures = new Map(), papers = new Map()
  let mine, was = null, fresh = false, held = false, t = 0, raf = 0, last = 0, told = 0, saved = 0, awake = false
  let press = null, struck = -9, hit = true, dug = 0, fill = 0, cartIn = 1, gone = [], flying = [], news = null, light = {}, heap = 0, drip = 3, haul = 0

  /* ── Pictures that are painted once ──────────────── */
  const paper = (x0, y0, w, h, scale, paint) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * scale)); c.height = Math.max(1, Math.ceil(h * scale)); const g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale); paint(g); return { c, x0, y0, w: c.width / scale, h: c.height / scale } }
  const lay = (g, p) => g.drawImage(p.c, p.x0, p.y0, p.w, p.h)
  const kept = (key, make) => { let p = pictures.get(key); if (!p) { p = make(); pictures.set(key, p) } return p }
  const stand = (g, p, x, y, size, flip) => { g.save(); g.translate(x, y); g.scale(flip ? -size : size, size); lay(g, p); g.restore() }
  const tool = {
    man(metal, coat, u, x, y, size, flip) { const n = Math.round(u * (LEVELS - 1)), s = plan.rooms[0].s * 0.5 * k; stand(ctx, kept(`man-${metal}-${coat}-${n}`, () => paper(-66, -136, 146, 140, s, (g) => drawMiner(g, { swing: n / (LEVELS - 1), metal, coat: COATS[coat] }))), x, y, size, flip) },
    pusher(step, coat, x, y, size, flip) { const n = ((Math.round(step / 0.524) % 12) + 12) % 12, s = plan.rooms[0].s * 0.5 * k; stand(ctx, kept(`push-${coat}-${n}`, () => paper(-34, -104, 74, 108, s, (g) => drawPusher(g, n * 0.524, COATS[coat]))), x, y, size, flip) },
    pic(name, [x, y, w, h], paint) { lay(ctx, kept(name, () => paper(x, y, w, h, plan.rooms[0].s * k, paint))) },
  }
  const stop = fillCanvas(canvas, (w, h, scale) => { plan = planOf(w, h, TIERS.length); k = scale; canvas.dataset.k = k; view = { left: 0, top: 0, right: w, bottom: h, w, h, dot: 1 }; still = null; pictures = new Map(); papers = new Map(); if (mine) { draw(); show(true) } })

  /* ── Keeping it ──────────────────────────────────── */
  const read = () => { try { const raw = JSON.parse(localStorage.getItem(KEY)); return raw && typeof raw === 'object' ? raw : null } catch { return null } }
  const keep = () => { saved = t; if (!fresh) try { localStorage.setItem(KEY, JSON.stringify({ ...mine, lastTs: Date.now() })) } catch { /* private window */ } }
  const start = (m) => { mine = m; press = null; news = null; gone = []; flying = []; fill = 0; dug = 0; light = {}; feel.clear(); heap = heapNow(); show(true) }
  const begin = () => { was = fresh ? was : mine; fresh = true; start(newMine(host.current.cfg.startGold)) }
  const undo = () => { if (!was) return; const m = was; was = null; fresh = false; start(m) }
  const settle = () => { fresh = false; was = null }

  /* ── What the frame around the mine shows ────────── */
  const open = (i) => i === 0 || mine.owned[TIERS[i].id] > 0 || mine.owned[TIERS[i - 1].id] > 0
  const heapNow = () => Math.max(0, Math.min(14, Math.round(Math.log10(mine.gold + 1) * 1.05)))
  const words = () => {
    const { cfg } = host.current, none = !mine.totalBought && !mine.prestiges, first = costOf(TIERS[0], 0, cfg.costMult), gain = gainNow(mine, cfg)
    const say = news && t < news.until ? news : none && mine.gold >= first ? { text: 'Enough for the Wooden Pickaxe: press its room' } : none && mine.totalClicks < 6 ? { text: 'Press the rock to dig, or hold it' } : null
    return { say: say?.text ?? null, star: say?.star, rise: gain ? mine.prestigeMult + gain : 0, undo: Boolean(was) && fresh }
  }
  const tell = (what, now) => { const text = JSON.stringify(now); if (text !== shown[what]) { shown[what] = text; host.current.onShow[what]?.(now) } }
  const show = (now) => {
    const at = performance.now()
    if ((!now && at - told < 200) || !plan) return
    told = at
    const { cfg } = host.current, cps = perSecond(mine)
    tell('panel', { gold: fmt(mine.gold), cps: rate(cps), total: fmt(mine.totalEarned), mult: mine.prestigeMult, prestiges: mine.prestiges, gain: gainNow(mine, cfg), at: fmt(gainAt(mine, cfg)), way: Math.min(1, Math.round((mine.totalEarned / gainAt(mine, cfg)) * 50) / 50), unlocked: mine.unlocked })
    const top = TIERS.findLastIndex((q, i) => open(i) && mine.gold >= costOf(q, mine.owned[q.id] || 0, cfg.costMult))
    tell('rooms', TIERS.map((q, i) => {
      if (!open(i)) return null
      const r = plan.rooms[i], have = mine.owned[q.id] || 0, cost = costOf(q, have, cfg.costMult), can = mine.gold >= cost
      return { id: q.id, x: r.x, y: r.y, w: r.w, h: r.h, lab: r.lab, name: r.w >= 200 ? q.name : q.short, long: q.name, have, price: fmt(cost), adds: rate(q.cps * mine.prestigeMult), can, best: i === top, wait: can || !cps ? null : spell((cost - mine.gold) / cps), part: can ? 1 : Math.round((mine.gold / cost) * 40) / 40 }
    }))
    tell('words', words())
  }

  /* ── What one does ───────────────────────────────── */
  const where = () => [plan.man.x + TIP[0] * plan.man.k, plan.man.y + TIP[1] * plan.man.k]
  const clink = (loud) => { const up = luck(dug, 4) * 260; sfx.beep({ freq: 1500 + up, type: 'triangle', dur: 0.07, gain: 0.05 * loud, sweep: -500 }); sfx.beep({ freq: 150, type: 'sine', dur: 0.09, gain: 0.13 * loud, sweep: -70 }); sfx.noise({ dur: 0.06, gain: 0.1 * loud, filterFreq: 2600, sweep: -1500 }) }
  const strike = () => {
    settle(); awake = true
    const gold = swing(mine)
    struck = t; hit = false; dug += 1
    flying.push({ at: t + 0.07, n: dug })
    const [x, y] = where(), up = plan.man.k * 20
    feel.say(x - 6 + luck(dug, 1) * 36, y - up - luck(dug, 2) * up * 1.4, `+${fmt(gold)}`, { color: '#ffe27a', size: Math.max(17, plan.man.k * 15), life: 52 })
    clink(1); sfx.buzz(8); goals(); show(true)
  }
  const chip = (strong) => {
    const [x, y] = where(), n = plan.man.k
    feel.sparks(x, y, { color: ['#ffd45c', '#fff2b8', '#c48f78'], n: strong ? 13 : 5, speed: 2 + n * 1.3, size: 1.6 + n * 1.2, fall: 0.16, life: 30, dir: -2.3, wide: 2.2 })
    if (strong) { feel.ring(x, y, { color: '#ffe9a8', r: 22 * n + 8, width: 2.4, life: 14 }); feel.knock(0.35) }
  }
  const bought = (id, first) => {
    const i = TIERS.findIndex((q) => q.id === id), r = plan.rooms[i], x = r.x + r.w / 2, y = r.y + r.h * 0.5
    light[id] = t
    feel.sparks(x, y, { color: ['#ffd45c', '#fff2b8', oreOf(id)], n: first ? 26 : 9, speed: first ? 4 : 2.4, size: 2.6, fall: 0.08 })
    feel.ring(x, y, { color: '#ffe9a8', r: r.h * (first ? 0.9 : 0.5), width: first ? 5 : 3 })
    feel.say(x, r.y + r.h * 0.6, `+${rate(TIER[id].cps * mine.prestigeMult)} a second`, { color: '#fff2b8', size: 16, life: 60 })
    sfx.coin(); if (first) { feel.knock(1); [0, 0.11, 0.22].forEach((delay) => { sfx.noise({ dur: 0.05, gain: 0.12, filterFreq: 1500, delay }); sfx.beep({ freq: 210, type: 'triangle', dur: 0.07, gain: 0.09, delay }) }) }
    sfx.buzz(12)
  }
  const buyOne = (id) => {
    awake = true
    const i = TIERS.findIndex((q) => q.id === id)
    if (i < 0 || !open(i)) return false
    const first = !mine.owned[id], none = !mine.totalBought && !mine.prestiges
    if (!buy(mine, id, host.current.cfg)) return false
    settle(); bought(id, first)
    if (none) news = { text: 'It digs by itself now, also while you are away', until: t + 6 }
    goals(); keep(); show(true)
    return true
  }
  const refuse = (id) => {
    const cost = costOf(TIER[id], mine.owned[id] || 0, host.current.cfg.costMult), cps = perSecond(mine), wait = cps ? spell((cost - mine.gold) / cps) : null
    sfx.beep({ freq: 190, type: 'sine', dur: 0.12, gain: 0.07, sweep: -50 })
    news = { text: `${TIER[id].name} costs ${fmt(cost)}, ${fmt(Math.max(1, cost - mine.gold))} are missing${wait ? `. Ready in ${wait}` : ''}`, until: t + 3.4 }; show(true)
  }
  const goals = () => { const got = reached(mine, Date.now()); if (!got.length) return; const g = got.at(-1), all = ACHIEVEMENTS.every((a) => mine.unlocked[a.id]); news = { text: all ? 'All nine goals. You have made it, dig on for as long as you like' : `${g.name}: ${g.desc.charAt(0).toLowerCase()}${g.desc.slice(1)}`, until: t + (all ? 12 : 4.5), star: true }; if (awake) sfx.level() }
  const rise = () => {
    const gain = prestige(mine, host.current.cfg)
    if (!gain) return
    settle(); light = {}; fill = 0; gone = []; flying = []
    feel.clear(); feel.knock(3); for (const r of plan.rooms) feel.sparks(r.x + r.w / 2, r.y + r.h / 2, { color: ['#ffd45c', '#a77c8c', '#7a5a78'], n: 12, speed: 3.4, size: 3, fall: 0.14 })
    sfx.boom(); [392, 523, 659, 784, 1047].forEach((freq, i) => sfx.beep({ freq, type: 'triangle', dur: 0.4, gain: 0.07, delay: 0.3 + i * 0.1 }))
    news = { text: `A new mountain. Everything counts ×${mine.prestigeMult} from now on`, until: t + 6 }
    const after = news; goals(); news = after; keep(); show(true)
  }

  /* ── Time ────────────────────────────────────────── */
  const live = (dt) => {
    if (press) {
      if (press.id === 'rock') { if (t - press.next > 0) { press.next = t + AGAIN; strike() } } else if (t - press.next > 0) { press.next = t + Math.max(0.07, 0.2 - (press.n = (press.n || 0) + 1) * 0.01); if (!buyOne(press.id)) press = null }
    }
    if (!hit && t - struck > 0.07) { hit = true; chip(true) }
    const cps = perSecond(mine)
    if (cps > 0 && !calm.matches && t - struck > 1.7) { struck = t; hit = true; flying.push({ at: t + 0.07, n: ++dug, soft: true }) }
    for (const f of flying) if (!f.on && t >= f.at) { f.on = true; if (f.soft) chip(false) }
    for (let i = flying.length - 1; i >= 0; i--) if (t > flying[i].at + 0.5) { flying.splice(i, 1); fill += 1; if (awake && !flying[i]?.soft) sfx.noise({ dur: 0.03, gain: 0.03, filterFreq: 3000 }) }
    if (fill >= CART) { fill = 0; gone.push(t); cartIn = 0; if (awake) sfx.noise({ dur: 1.1, gain: 0.05, filterFreq: 240, sweep: 160 }) }
    if (gone.length && t - gone[0] > 6) gone.shift()
    cartIn = Math.min(1, cartIn + dt * 1.4)
    heap += (heapNow() - heap) * Math.min(1, dt * 5)
    haul += dt * (cps > 0 ? Math.min(3, 0.6 + Math.log10(cps + 1) * 0.22) : 0)
    drip -= dt; if (drip < 0) { drip = 4 + Math.random() * 7; if (awake) { const freq = 900 + Math.random() * 700; [0, 0.16, 0.31].forEach((delay, i) => sfx.beep({ freq, type: 'sine', dur: 0.12, gain: 0.022 / (1 + i * 1.6), sweep: 260, delay })) } }
    if (t - saved > 2) keep()
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const real = last ? Math.max(0, (now - last) / 1000) : 0; last = now
    const got = tick(mine, real)
    if (real > 60 && got > 1) news = { text: `While you were away the mine dug ${fmt(got)} gold`, until: t + 9 }
    goals()
    for (let n = Math.min(4, feel.steps(steps(now))); n > 0; n--) { t += 1 / 60; live(1 / 60) }
    draw(); show()
  }

  /* ── The picture ─────────────────────────────────── */
  const surface = (run, cps) => {
    const hour = hourOf(calm.matches ? 0.5 : t / DAY + 0.16), { w, sky } = plan
    drawSky(ctx, plan, hour, run); lay(ctx, still.land)
    ctx.globalCompositeOperation = 'multiply'; const l = ctx.createLinearGradient(0, sky * 0.05, 0, sky * 0.5); l.addColorStop(0, '#fff'); l.addColorStop(1, hour.land); ctx.fillStyle = l; ctx.fillRect(-12, sky * 0.05, w + 24, sky); ctx.globalCompositeOperation = 'source-over'
    drawLandLive(ctx, plan, hour, calm.matches ? 0 : haul, cps > 0 ? 1.6 : 0)
    if (cps <= 0) return
    // The train: 4 s in, 5 s there, 4 s out, then a while nothing.
    const p = calm.matches ? 6 : t % 24, house = houseOf(plan), size = sky / 250, halt = house.x + house.w + 14 * size, far = w + 30 - halt, off = p < 4 ? 1 - ease(p / 4) : p < 9 ? 0 : p < 13 ? ease((p - 9) / 4) : 1
    if (off < 1) { ctx.save(); ctx.translate(halt + off * far, sky); ctx.scale(size, size); lay(ctx, kept(p > 6.5 ? 'train-full' : 'train', () => paper(-6, -44, 170, 46, size * k, (g) => drawTrain(g, p > 6.5)))); ctx.restore(); for (let i = 0; i < 4; i++) { const u = (run * 0.7 + i / 4) % 1; ctx.fillStyle = `rgba(244,232,238,${(1 - u) * 0.5})`; ctx.beginPath(); ctx.arc(halt + off * far + (12 + u * 26) * size, sky - (40 + u * 40) * size, (4 + u * 8) * size, 0, 7); ctx.fill() } }
  }
  const room = (i, run) => {
    const { id } = TIERS[i], n = mine.owned[id] || 0, r = plan.rooms[i], since = t - (light[id] ?? -9), key = `${id}-${n > 0}`
    let p = papers.get(key)
    if (!p) { p = paper(r.x - 3, r.y - 3, r.w + 6, r.h + 6, k, (g) => { g.translate(r.ox, r.oy); g.scale(r.s, r.s); paintRoom(g, id, r.R); if (!n) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(26,14,38,0.7)'; g.fillRect(-r.R.hw - 4, -r.R.H - 4, r.R.hw * 2 + 8, r.R.H + 12) } }); papers.set(key, p) }
    lay(ctx, p)
    if (n) {
      ctx.save(); ctx.translate(r.ox, r.oy); ctx.scale(r.s, r.s); ctx.beginPath(); ctx.rect(-r.R.hw + 1.4, -r.R.H + 2, r.R.hw * 2 - 2.8, r.R.H + 2.4); ctx.clip()
      liveRoom(ctx, id, r.R, run + i * 0.37, n, tool); ctx.restore()
      if (since < 0.7) { ctx.fillStyle = `rgba(255,232,170,${(1 - since / 0.7) * 0.55})`; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.fill() }
    }
  }
  const ways = (run, cps) => { // a cart on every level where something is dug
    const { cols, rows, rooms, shaft } = plan
    for (let row = 0; row < rows; row++) {
      let far = -1, runs = false; for (let c = 0; c < cols; c++) if (open(row * cols + c) && (row * cols + c === 0 || far >= row * cols || c === 0)) { far = row * cols + c; if (mine.owned[TIERS[far].id]) runs = true }
      if (far >= 0) drawWay(ctx, plan, row * cols, far)
      ways[row] = runs && cps > 0 ? { far, run: (run * 26 + row * 170) % (rooms[far].x + rooms[far].w - shaft.x + 260) } : null
    }
  }
  const carts = () => {
    for (let row = 0; row < plan.rows; row++) {
      const way = ways[row]; if (!way || calm.matches) continue
      const r = plan.rooms[way.far], x = r.x + r.w * 0.8 - way.run, s = r.s * 0.62; if (x < plan.shaft.cx) continue
      ctx.save(); ctx.globalAlpha = Math.min(1, way.run / 14); ctx.translate(x, r.y + r.h - 1); ctx.scale(s, s); lay(ctx, kept('cart-way', () => paper(-20, -26, 40, 28, s * k, (g) => drawCart(g, '#f6b92f', '#fff0a6')))); ctx.restore()
    }
  }
  const hall = (run, cps) => {
    const { w, h, man, floor, rail } = plan, high = h - plan.hall, size = high / 105, cx = man.x + 34 * man.k, best = [...TIERS].reverse().find((q) => METALS[q.id] && mine.owned[q.id])?.id ?? 'wooden', [tx, ty] = where()
    ctx.globalCompositeOperation = 'lighter'; lampsOf(plan).forEach((x, i) => glow(ctx, x + high * 0.075, floor - high * 0.42, high * 0.3 + Math.sin(run * 6 + i) * 1.5, '#ffb45c', 0.5)); ctx.globalCompositeOperation = 'source-over'
    const level = Math.round(heap); ctx.save(); ctx.translate(plan.heap.x, plan.heap.y); ctx.scale(plan.heap.r / 100, plan.heap.r / 100); lay(ctx, kept(`heap-${level}`, () => paper(-116, -100, 232, 116, (plan.heap.r / 100) * k, (g) => paintHeap(g, level)))); ctx.restore()
    drawCracks(ctx, tx + 3, ty, man.k * 54, Math.min(1, fill / CART + 0.001))
    // The stroke: down in 70 ms, a moment in the rock, then up again.
    const s = t - struck, u = calm.matches ? (s < 0.2 ? 1 : 0.1) : s < 0.07 ? 0.1 + 0.9 * (s / 0.07) ** 2 : s < 0.13 ? 1 : 0.1 + 0.9 * (1 - ease((s - 0.13) / 0.32)), breath = Math.sin(run * 2) * 0.012
    ctx.fillStyle = 'rgba(16,6,24,0.45)'; ctx.beginPath(); ctx.ellipse(man.x - 4 * man.k, man.y, 36 * man.k, 4.4 * man.k, 0, 0, 7); ctx.fill()
    ctx.save(); ctx.translate(man.x, man.y); ctx.scale(man.k, man.k * (1 + breath)); drawMiner(ctx, { swing: u, metal: best }); ctx.restore()
    ctx.globalCompositeOperation = 'lighter'; if (s < 0.3) glow(ctx, tx, ty, man.k * 60, '#ffd98a', (1 - s / 0.3) * 0.8); glow(ctx, man.x + 40 * man.k, man.y - 82 * man.k, man.k * 34, '#fff0c0', 0.24); ctx.globalCompositeOperation = 'source-over'
    const cart = (x, full) => { ctx.save(); ctx.translate(x, rail + 2); ctx.scale(size, size); lay(ctx, kept(`cart-${full}`, () => paper(-20, -26, 40, 28, size * k, (g) => drawCart(g, '#f6b92f', '#fff0a6', full / 5)))); ctx.restore() }
    for (const at of gone) { const q = t - at, x = cx - q * q * w * 0.12; if (x > plan.shaft.cx) cart(x, 5) }
    cart(cx + (1 - ease(cartIn)) * (w - cx + 60), Math.ceil((fill / CART) * 5))
    for (const f of flying) { const q = (t - f.at) / 0.5; if (q < 0 || calm.matches) continue; const x = tx + (cx - tx) * q, y = ty + (rail - 16 * size - ty) * q - Math.sin(q * Math.PI) * man.k * 46; ctx.save(); ctx.translate(x, y); ctx.rotate(q * 7 + f.n); lay(ctx, kept('bit', () => paper(-9, -9, 18, 18, k * Math.max(1, man.k), (g) => nugget(g, 0, 0, 6)))); ctx.restore() }
    const p = haul * 0.16 % 1, up = p < 0.44 ? ease(p / 0.44) : p < 0.52 ? 1 : p < 0.94 ? 1 - ease((p - 0.52) / 0.42) : 0; drawCage(ctx, plan, cps > 0 && !calm.matches ? up : 0, p < 0.5)
  }
  function draw() {
    if (!mine || !plan) return
    const run = calm.matches ? 2.3 : t, cps = perSecond(mine), { w, h, sky } = plan
    still ??= { land: paper(-12, 0, w + 24, sky + 2, k, (g) => paintLand(g, plan)), rock: paper(-12, sky - 2, w + 24, h - sky + 14, k, (g) => { paintRock(g, plan); paintHall(g, plan) }) }
    feel.before(ctx, view)
    surface(run, cps); lay(ctx, still.rock); ways(run, cps)
    TIERS.forEach((_, i) => { if (open(i)) room(i, run) })
    carts(); hall(run, cps)
    feel.after(ctx)
  }

  /* ── Hands ───────────────────────────────────────── */
  const onDown = (e) => { if (e.button || press || held) return; canvas.setPointerCapture?.(e.pointerId); press = { id: 'rock', by: e.pointerId, next: t + 0.36 }; strike() }
  const onUp = (e) => { if (press?.by === e.pointerId) press = null }
  const typing = (e) => e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target.closest?.('[role="slider"]') || document.querySelector('[role="dialog"]')
  const onKey = (e) => {
    if (e.type === 'keyup') { if (press?.key === e.key) press = null; return }
    if (typing(e) || held) return
    const onButton = e.target.closest?.('button'), dig = e.key === ' ' || e.key === 'Enter'
    if (dig && onButton) return
    if (e.key === ' ') e.preventDefault()
    if (e.repeat || press) return
    if (dig) { press = { id: 'rock', key: e.key, next: t + 0.36 }; strike(); return }
    const i = BUY_KEYS.indexOf(e.key)
    if (i >= 0 && open(i)) { const { id } = TIERS[i]; if (buyOne(id)) press = { id, key: e.key, next: t + 0.42 }; else refuse(id) }
  }
  const letGo = () => { press = null }
  const hidden = () => { letGo(); if (document.hidden) keep() }
  const ears = [[window, 'keydown', onKey], [window, 'keyup', onKey], [window, 'blur', letGo], [document, 'visibilitychange', hidden], [window, 'pagehide', keep], [canvas, 'pointerdown', onDown], [canvas, 'pointerup', onUp], [canvas, 'pointercancel', onUp]]
  ears.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: what !== 'keydown' }))

  const raw = read()
  fresh = !raw
  if (raw) { const { mine: m, away, gone: s } = opened(raw, host.current.cfg, Date.now()); start(m); if (s >= 60 && away > 1) news = { text: `In ${spell(s)} away from here the mine dug ${fmt(away)} gold`, until: 10 } } else start(newMine(host.current.cfg.startGold))
  show(true)
  raf = requestAnimationFrame(frame)
  return {
    begin, undo, rise, buyOne: (id) => { if (!buyOne(id)) refuse(id) },
    press: (id) => { if (buyOne(id)) press = { id, next: t + 0.42 }; else refuse(id) },
    release: () => { if (press && press.id !== 'rock') press = null },
    // Another difficulty keeps the mine; only an untouched one gets the new gold to start with.
    enter: () => { if (!mine.totalClicks && !mine.totalBought && !mine.prestiges) mine.gold = host.current.cfg.startGold; show(true) },
    hold: (on) => { held = on; letGo() },
    close() { keep(); cancelAnimationFrame(raf); stop(); ears.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}

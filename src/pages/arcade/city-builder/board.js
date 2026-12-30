// The board of City Builder: loop, picture, sound and hands around the rules.
//
//   const board = makeBoard(canvas, host)     host.current = { cfg, mode, onMode, onShow }
//   begin() a new city   enter() the one that is kept for this mode   back() the one before begin()
//   pick(tool) tax(percent) toggle() close()
//
// A city is kept in the browser, one for every difficulty.
import { glow, say } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { album } from '../tower-defense/solid'
import { around, bank, byRoad, COLS, fits, H, HELP, HOMES, isZone, lacks, ledger, newCity, onMap, pack, POWER, put, reached, REACH, ROAD, ROWS, RUBBLE, SHOPS, stageOf, step, TILE, toolOf, TOOLS, turbines, unpack, W, wanted, WATER, WORKS, GRASS } from './engine'
import { drawBlades, drawHouse, drawLot, drawRubble, drawTree, drawTurbine, drawYard, HIGH, SMOKE } from './houses'
import { drawLamp, drawRoad, hourOf, LAMP, paintLand, riverAt, riverLine } from './land'
import { drawBird, drawBoat, drawPerson, drawWheels } from './movers'
import makeTraffic from './traffic'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const DAY = 150      // seconds
const LIGHT = 6      // the light is drawn this many times smaller
const keyOf = (mode) => `codex.city-builder.city.${mode}`
// What a place is called with so many people in it.
export const NAMES = [[0, 'Open land'], [1, 'Hamlet'], [80, 'Village'], [250, 'Small town'], [600, 'Town'], [1200, 'City'], [2500, 'Large city'], [5000, 'Metropolis']]
const rankOf = (people) => NAMES.findLastIndex(([n]) => people >= n)
const NOUN = { [HOMES]: ['house', 'houses'], [SHOPS]: ['shop', 'shops'], [WORKS]: ['factory', 'factories'], [ROAD]: ['road', 'roads'], [POWER]: ['wind turbine', 'wind turbines'] }
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 }
const luck = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), art = album(), steps = fixedSteps(), traffic = makeTraffic()
  let spots = [], rows = [] // the middle of every tile on the picture, and the tiles from back to front
  let river = []
  const layout = () => {
    spots = Array.from({ length: COLS * ROWS }, (_, i) => view.place((i % COLS + 0.5) * TILE, (Math.floor(i / COLS) + 0.5) * TILE))
    const byRow = new Map()
    spots.forEach(([, y], i) => { if (!byRow.has(y)) byRow.set(y, []); byRow.get(y).push(i) })
    rows = [...byRow.entries()].sort((a, b) => a[0] - b[0]).map(([y, list]) => ({ y, list: list.sort((a, b) => spots[a][0] - spots[b][0]) }))
    river = riverLine(view)
    everything()
  }
  // Most of the town stands still from one frame to the next, so it is painted
  // into pictures: the ground, every row of houses, the shadows and the windows.
  // `town` counts what has changed at all, `ground` what lies flat.
  let town = 0, ground = 0, moving = new Set()
  const rowOf = new Map()
  const everything = () => { town += 1; ground += 1; for (const row of rows) { row.old = true; for (const i of row.list) rowOf.set(i, row) } }
  const changed = (i, flat = true) => { town += 1; if (flat) ground += 1; moving.add(i); if (rowOf.has(i)) rowOf.get(i).old = true; const front = view.turned ? i - 1 : i + COLS; if (rowOf.has(front)) rowOf.get(front).old = true }
  const view = stageCanvas(canvas, W, H, { box: [-14, -26, W + 30, H + 36], turn: true, redraw: () => { layout(); draw(); show(true) } })
  const night = document.createElement('canvas'), dim = night.getContext('2d'), shine = document.createElement('canvas')
  let shineOf = ''
  let s, mode = 'playing', raf = 0, t = 0, scale = 0, was = null, fresh = true
  let tool = 'road', tax = 7
  let aim = null, press = null, held = {}, walked = 0
  let grown, hidden, waiting, fires, fell, news, rank, lights = [], shown = '', told = 0, saved = 0, need = new Uint8Array(COLS * ROWS), want = {}, looked = 0
  let banner = null, said = '', saidAt = 0
  let slow = 0, slowAt = 0 // the town as shadows and lamps know it, a moment late while it grows
  let clouds = 0, flock = { at: 9, x: 0, y: 0 }
  const boats = [{ kind: 'sail', y: 60, v: 5.2 }, { kind: 'barge', y: 330, v: -4 }, { kind: 'sail', y: 420, v: 3.6 }]
  const trees = Uint8Array.from({ length: COLS * ROWS }, (_, i) => {
    const c = i % COLS, r = Math.floor(i / COLS), off = Math.abs(c + 0.5 - (bank(r) + 1.5))
    const wood = Math.sin(c * 0.42 + 1.3) * Math.cos(r * 0.5 - 0.6) + Math.sin(c * 0.19 - r * 0.33) * 0.7
    return off > 1.8 && luck(i, 5) < (wood > 0.8 ? 0.62 : 0.1) ? 1 + Math.floor(luck(i, 6) * 8) : 0
  })

  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const start = (city, percent) => {
    s = city
    tax = percent
    grown = new Float32Array(COLS * ROWS).fill(-1e6)
    hidden = new Uint8Array(COLS * ROWS)
    waiting = []; fires = []; fell = []; news = null; banner = null
    rank = rankOf(s.people || s.most)
    looked = 0; moving.clear(); everything()
    traffic.clear(); feel.clear()
    setMode('playing')
    show(true)
  }
  const read = () => { try { const kept = JSON.parse(localStorage.getItem(keyOf(host.current.mode))); const city = unpack(kept); return city && [city, Math.max(0, Math.min(20, Number(kept.tax ?? 7)))] } catch { return null } }
  const keep = () => { if (s.over || fresh) return; try { localStorage.setItem(keyOf(host.current.mode), JSON.stringify({ ...pack(s), tax })) } catch { /* private window */ } }
  const begin = () => { was = !fresh && !s.over ? { ...pack(s), tax } : null; fresh = true; start(newCity(host.current.cfg.startFunds), tax) }
  const back = () => { if (!was) return; const kept = was; was = null; fresh = false; start(unpack(kept), kept.tax) }
  const enter = () => { was = null; const kept = read(); fresh = !kept; if (kept) start(...kept); else start(newCity(host.current.cfg.startFunds), tax) }

  /* ── What the frame around the board shows ───────── */
  const lookOver = () => { want = wanted(s); for (let i = 0; i < need.length; i++) need[i] = isZone(s.map[i]) ? { road: 1, power: 2, others: 3 }[lacks(s, i, want)] ?? 0 : 0 }
  const advice = () => {
    const n = [0, 0, 0, 0, 0, 0, 0, 0]
    let noRoad = 0, noPower = 0, grows = 0
    for (let i = 0; i < s.map.length; i++) { n[s.map[i]] += 1; if (need[i] === 1) noRoad += 1; else if (need[i] === 2) noPower += 1; else if (!need[i] && isZone(s.map[i]) && s.density[i] < 2.99) grows += 1 }
    if (news && t < news.until) return news.text
    if (s.funds < 0) return 'The city is in debt. At −$3,000 it is bankrupt'
    if (!n[ROAD]) return 'Lay a road first: drag over the land and let go'
    if (!n[HOMES]) return 'Now homes beside the road'
    if (!n[SHOPS] && !n[WORKS]) return 'Homes need shops and industry beside the road'
    if (!n[POWER]) return 'Now a wind turbine that touches the road or a house'
    if (!s.people) return grows ? 'The first houses are being built' : 'Everything needs a road beside it, and power'
    if (noRoad) return noRoad === 1 ? 'One place has no road beside it' : `${noRoad} places have no road beside them`
    if (noPower) return noPower === 1 ? 'One place has no power' : `${noPower} places have no power`
    if (!grows) return n[HOMES] && s.people / (n[HOMES] * 20) > 2.6 ? 'Everything is full. Add homes, then shops and industry' : 'The homes wait for more shops and industry'
    return null
  }
  // What the signs on the map say as well is not repeated for ever.
  const word = () => {
    const text = advice()
    if (text !== said) { said = text; saidAt = t }
    return s.people && s.funds >= 0 && t - saidAt > 9 ? null : text
  }
  const planOf = () => {
    if (!press?.from || !aim) return null
    const { from } = press, a = from, b = aim, cells = []
    if (tool === 'power' || (a.c === b.c && a.r === b.r)) cells.push([b.c, b.r])
    else if (tool === 'road') { // the long way first, then round the corner
      const dc = Math.sign(b.c - a.c), dr = Math.sign(b.r - a.r), flat = Math.abs(b.c - a.c) >= Math.abs(b.r - a.r)
      let { c, r } = a
      cells.push([c, r])
      const go = (level) => { if (level) while (c !== b.c) { c += dc; cells.push([c, r]) } else while (r !== b.r) { r += dr; cells.push([c, r]) } }
      go(flat); go(!flat)
    } else for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++) for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) cells.push([c, r])
    const { cost } = toolOf(tool), good = cells.map(([c, r]) => r * COLS + c).filter((i) => fits(s, tool, i)), can = tool === 'clear' ? good.length : Math.min(good.length, Math.max(0, Math.floor(s.funds / cost)))
    return { all: cells.map(([c, r]) => r * COLS + c), good: good.slice(0, can), short: good.length > can, cost: can * cost, whole: good.length * cost }
  }
  let powerFor = ''
  let power = null
  const newPower = (i) => { // what a turbine here would bring power to
    const key = `${i}-${ground}`
    if (key !== powerFor) { powerFor = key; const all = reached(s, [i]); power = []; all.forEach((on, j) => { if (on && !s.powered[j] && j !== i) power.push(j) }) }
    return power
  }
  const tipOf = () => {
    if (!aim || s.over) return null
    const plan = planOf(), i = aim.r * COLS + aim.c, kind = s.map[i], { cost, makes } = toolOf(tool)
    let title = '', text = '', bad = false
    if (plan && plan.all.length > 1) {
      title = plan.good.length ? `$${plan.cost.toLocaleString()}` : 'Nothing to do here'
      text = !plan.good.length ? '' : tool === 'clear' ? `Clears ${plan.good.length} places` : `${plan.good.length} ${NOUN[makes][plan.good.length === 1 ? 0 : 1]}`
      if (plan.short) { text = `Money for ${plan.good.length} of ${Math.round(plan.whole / cost)}`; bad = true } else if (isZone(makes)) { const off = plan.good.filter((j) => !byRoad(s, j)).length; if (off) { text += `, ${off} without a road`; bad = true } }
    } else if (fits(s, tool, i)) {
      title = `$${cost}`
      if (tool !== 'clear' && s.funds < cost) { text = 'Not enough money'; bad = true }
      else if (tool === 'clear') text = kind === RUBBLE ? 'Clears the rubble' : `Tears down the ${NOUN[kind][0]}`
      else if (tool === 'power') { const n = newPower(i).length, joins = around(i).some((j) => s.map[j] === ROAD || s.map[j] === POWER || isZone(s.map[j])); text = n ? `Power for ${n} more ${n === 1 ? 'place' : 'places'}` : joins ? 'All here has power already' : 'Has to touch a road or a building'; bad = !joins }
      else if (isZone(makes)) { bad = !byRoad(s, i); text = bad ? 'Needs a road beside it' : 'Beside a road' }
    } else if (kind === WATER) { title = 'River'; text = 'Nothing can be built here' }
    else if (isZone(kind)) {
      const d = s.density[i], lack = need[i]
      title = kind === HOMES ? (d > 0.05 ? `${Math.floor(d * 20)} people live here` : 'Homes') : kind === SHOPS ? 'Shops' : 'Industry'
      text = ['Growing', 'No road beside it', 'No power here', kind === HOMES ? 'Waits for shops and industry' : 'Waits for more homes'][lack]
      if (!lack && d > 2.98) text = 'As large as it gets'
      bad = lack === 1 || lack === 2
    } else if (kind === POWER) { title = 'Wind turbine'; text = `Reaches ${REACH} tiles along roads and houses` } else if (kind === GRASS) return null
    else { title = kind === ROAD ? 'Road' : 'Rubble'; text = kind === ROAD ? '' : 'Clear it, or build on it' }
    const [x, y] = spots[i], high = y > (view.top + view.bottom) / 2
    return { title, text, bad, up: high, touch: Boolean(press?.touch), x: Math.round((x - view.left) / view.dot), y: Math.round((high ? view.bottom - y + 26 : y - view.top + 20) / view.dot) }
  }
  const show = (now) => {
    if (!s || !spots.length) return
    const at = performance.now()
    if (!now && at - told < 90) return
    if (now || t - looked > 0.5) { looked = t; lookOver() }
    const { income, upkeep } = ledger(s, tax), at0 = rankOf(s.people), next = NAMES[Math.max(2, at0 + 1)]
    const ui = {
      people: s.people, most: s.most, funds: Math.floor(s.funds), year: Math.floor(s.time / 30) + 1, net: income - upkeep, income, upkeep, over: s.over, tool, tax,
      want: [HOMES, SHOPS, WORKS].map((k) => (s.map.some(isZone) ? Math.ceil(want[k] - 0.4) : 0)),
      name: NAMES[at0][1], next: next ? { name: next[1], at: next[0], part: Math.round(((s.people - NAMES[at0][0]) / (next[0] - NAMES[at0][0])) * 50) / 50 } : null,
      advice: s.over ? null : word(), tip: tipOf(), undo: Boolean(was) && fresh,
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
    road: (k) => { sfx.noise({ dur: 0.07, gain: 0.07, filterFreq: 420 + k * 26, sweep: -160 }); sfx.beep({ freq: 150 + k * 7, type: 'sine', dur: 0.06, gain: 0.07 }) },
    power: () => { sfx.noise({ dur: 0.5, gain: 0.05, filterFreq: 500, sweep: 900, filter: 'bandpass' }); sfx.beep({ freq: 330, type: 'triangle', dur: 0.3, gain: 0.05, sweep: 160, delay: 0.05 }) },
    lot: (k) => { sfx.beep({ freq: [392, 440, 494, 587, 659][k % 5], type: 'triangle', dur: 0.09, gain: 0.06 }); sfx.noise({ dur: 0.03, gain: 0.05, filterFreq: 1900 }) },
    clear: () => { sfx.noise({ dur: 0.16, gain: 0.11, filterFreq: 900, sweep: -600 }); sfx.beep({ freq: 92, type: 'sine', dur: 0.14, gain: 0.1, sweep: -30 }) },
    hammer: () => [0, 0.09].forEach((delay) => sfx.beep({ freq: 880 + Math.random() * 120, type: 'square', dur: 0.025, gain: 0.012, delay })),
    up: () => [523, 659].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.12, gain: 0.03, delay: i * 0.07 })),
    pay: () => [1318, 1760].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.1, gain: 0.03, delay: i * 0.06 })),
    grand: () => [523, 659, 784, 1046].forEach((freq, i) => { sfx.beep({ freq, type: 'triangle', dur: i === 3 ? 0.6 : 0.16, gain: 0.08, delay: i * 0.12 }); sfx.beep({ freq: freq / 2, type: 'sine', dur: 0.2, gain: 0.05, delay: i * 0.12 }) }),
    siren: () => [0, 0.36, 0.72, 1.08].forEach((delay, i) => sfx.beep({ freq: i % 2 ? 622 : 784, type: 'triangle', dur: 0.34, gain: 0.05, delay })),
  }
  const centre = () => { let x = 0, y = 0, n = 0; s.map.forEach((kind, i) => { if (kind === HOMES) { x += spots[i][0]; y += spots[i][1]; n += 1 } }); return n ? [x / n, y / n] : [(view.left + view.right) / 2, (view.top + view.bottom) / 2] }
  const dust = (i, n = 8, color = ['#e9d9b6', '#cdb489']) => feel.sparks(spots[i][0], spots[i][1] + 6, { color, n, speed: 1.3, size: 3.4, fall: -0.015, life: 30 })
  const tellNews = (text) => { news = { text, until: t + 7 } }
  const on = {
    grew(i, stage) {
      grown[i] = t
      changed(i, stage === 2)
      dust(i, 9)
      ring('hammer', 90, heard.hammer)
      if (stage > 2) ring('up', 240, heard.up)
    },
    tax(income, upkeep) {
      const net = income - upkeep, [x, y] = centre()
      if (!net) return
      feel.say(x, y - 26, `${net > 0 ? '+' : '−'}$${Math.abs(net).toLocaleString()}`, { color: net > 0 ? '#ffe08a' : '#ffb3a3', size: 18, life: 80 })
      if (net > 0) ring('pay', 400, heard.pay)
    },
    help() {
      const [x, y] = centre()
      feel.say(x, y - 26, `+$${HELP.toLocaleString()}`, { color: '#ffe08a', size: 24, life: 110 })
      heard.grand()
      tellNews(`The state helps, this one time: $${HELP.toLocaleString()}`)
    },
    fire(i, { kind, density }) {
      changed(i)
      fires.push({ i, kind, stage: stageOf(density), at: t })
      traffic.fire(s, i)
      sfx.boom(); heard.siren(); sfx.buzz(60)
      feel.knock(1.4)
      tellNews(`Fire: one ${NOUN[kind][0]} burned down`)
    },
    quake(list) {
      for (const i of list) { changed(i); dust(i, 16, ['#d9cdbb', '#a9947c', '#c98f74']); fell.push({ i, at: t }) }
      for (let n = 0; n < 5; n++) sfx.noise({ dur: 0.34, gain: 0.13, filterFreq: 140, sweep: -50, delay: n * 0.19 })
      sfx.buzz(200)
      feel.knock(4)
      tellNews(!list.length ? 'An earthquake. Nothing fell' : `Earthquake: ${list.length} ${list.length === 1 ? 'place lies' : 'places lie'} in rubble`)
    },
    over() { sfx.death(); sfx.buzz(160); try { localStorage.removeItem(keyOf(host.current.mode)) } catch { /* private window */ } setMode('over') },
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── What the player does ────────────────────────── */
  const no = (i, words) => { ring('no', 160, () => sfx.beep({ freq: 170, type: 'triangle', dur: 0.1, gain: 0.08, sweep: -50 })); if (words) feel.say(spots[i][0], spots[i][1] - 12, words, { color: '#ffc1b0', size: 15 }) }
  const build = (cells) => {
    const { cost } = toolOf(tool)
    let n = 0
    for (const i of cells) {
      if (!put(s, tool, i)) continue
      waiting.push({ i, at: t + n * Math.min(0.035, 0.7 / cells.length), n, tool })
      hidden[i] = 1
      changed(i)
      fires = fires.filter((f) => f.i !== i)
      n += 1
    }
    if (!n) return false
    fresh = false
    if (n > 1) { const [x, y] = spots[cells.at(-1)]; feel.say(x, y - 14, `−$${(n * cost).toLocaleString()}`, { color: '#fff3d0', size: 16 }) }
    reached(s, turbines(s), s.powered)
    show(true)
    return true
  }
  const act = (plan) => {
    if (mode !== 'playing' || !plan) return
    if (plan.good.length) { build(plan.good); return }
    const i = plan.all.at(-1)
    if (plan.short) no(i, 'Not enough money')
    else if (plan.all.length > 1 || s.map[i] === WATER) no(i)
  }
  // The tiles of a stroke come up one after the other.
  const comeUp = () => {
    if (!waiting.length || waiting[0].at > t) return
    waiting = waiting.filter((q) => {
      if (q.at > t) return true
      hidden[q.i] = 0
      grown[q.i] = t
      changed(q.i)
      const [x, y] = spots[q.i], id = q.tool
      ring(`put-${id}`, 34, () => (heard[id] ?? heard.lot)(q.n))
      if (id === 'clear') dust(q.i, 7, ['#d9cdbb', '#b39a7c'])
      else if (id === 'power') { dust(q.i, 8); feel.ring(x, y, { color: '#ffe08a', r: 44, life: 30 }) } else feel.ring(x, y, { color: '#fff6d8', r: 15, life: 14, width: 2 })
      return false
    })
    sfx.buzz(6)
  }

  /* ── One frame ───────────────────────────────────── */
  // The arrows walk over the tiles of the picture, which lies on its side on
  // an upright phone. Held down they go on, and with Enter held they build.
  const walk = () => {
    const dx = (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0), dy = (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0), [mx, my] = view.turned ? [-dy, dx] : [dx, dy]
    aim = aim ? { c: Math.max(0, Math.min(COLS - 1, aim.c + mx)), r: Math.max(0, Math.min(ROWS - 1, aim.r + my)), keys: true } : { c: 12, r: 11, keys: true }
    if (held.Enter && fits(s, tool, aim.r * COLS + aim.c)) build([aim.r * COLS + aim.c])
    show(true)
  }
  const goOn = (n) => {
    if (!(held.ArrowRight || held.ArrowLeft || held.ArrowDown || held.ArrowUp)) { walked = 0; return }
    const before = walked
    walked += n
    if (walked > 16 && Math.floor(walked / 4) !== Math.floor(before / 4)) walk()
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const due = steps(now)
    if (mode === 'paused' || !due) return
    const n = feel.steps(due), hour = hourOf(clock())
    if (mode === 'playing') {
      goOn(due)
      for (let i = 0; i < n; i++) { t += 1 / 60; step(s, 1 / 60, { tax, cfg: host.current.cfg }, tell) }
      comeUp()
      if (rankOf(s.people) > rank) { rank = rankOf(s.people); if (rank > 1) { const [x, y] = centre(); heard.grand(); banner = { text: NAMES[rank][1], x, y: y - 46, at: t }; feel.sparks(x, y - 40, { color: ['#ffd65a', '#f2766b', '#7fd0c4', '#ffffff'], n: 60, speed: 4.6, size: 3, fall: 0.05, life: 70 }); tellNews(`${s.people} people: ${/^[aeiou]/i.test(NAMES[rank][1]) ? 'an' : 'a'} ${NAMES[rank][1].toLowerCase()} now${rank === NAMES.length - 1 ? '. You have made it, there is nothing larger' : ''}`) } }
      if (t - saved > 5) { saved = t; keep() }
    } else t += n / 60
    if (n) {
      traffic.step(s, n / 60, hour.lamps)
      for (const b of boats) { b.y += (b.v * n) / 60; if (b.y > H + 70) b.y = -70; if (b.y < -70) b.y = H + 70 }
      clouds += n / 60
      flock.at -= n / 60
      if (flock.at < -22) flock = { at: 8 + luck(t, 1) * 14, x: 0, y: luck(t, 2) }
      fires = fires.filter((f) => t - f.at < 9 && s.map[f.i] === RUBBLE)
      fell = fell.filter((f) => t - f.at < 0.6)
      for (const i of moving) if (!hidden[i] && sizeOf(i) === 1) { moving.delete(i); town += 1; rowOf.get(i).old = true }
      if (slow !== town && t - slowAt > 0.4) { slow = town; slowAt = t }
    }
    draw()
    show()
  }
  const clock = () => (0.08 + t / DAY) % 1

  /* ── The picture ─────────────────────────────────── */
  const isRoad = (c, r) => (onMap(c, r) && s.map[r * COLS + c] === ROAD && !hidden[r * COLS + c] ? 1 : 0)
  const armsOf = (i) => { const c = i % COLS, r = Math.floor(i / COLS), [a, b, d, e] = [isRoad(c, r - 1), isRoad(c + 1, r), isRoad(c, r + 1), isRoad(c - 1, r)]; return view.turned ? [b, d, e, a] : [a, b, d, e] }
  const tile = (g, i, name, paint) => art.put(g, ...spots[i], name, 24, 24, [12, 12], paint)
  const lampOf = (i, arms = armsOf(i)) => ((i % COLS * 2 + Math.floor(i / COLS) * 3) % 5 || arms.filter(Boolean).length > 2 ? null : arms[1] || arms[3] ? [spots[i][0], spots[i][1] - 7.4] : [spots[i][0] - 7.4, spots[i][1] + 3])
  const flat = (g) => {
    lights = []
    for (const { list } of rows) for (const i of list) {
      const kind = s.map[i]
      if (hidden[i] || kind === GRASS || kind === WATER) continue
      if (kind === ROAD) {
        const arms = armsOf(i), lamp = lampOf(i, arms)
        tile(g, i, `road-${arms.join('')}`, (q) => drawRoad(q, arms))
        if (lamp) lights.push(lamp)
      } else if (kind === RUBBLE) tile(g, i, 'rubble', drawRubble)
      else if (isZone(kind)) { if (stageOf(s.density[i]) < 2) tile(g, i, `lot-${kind}`, (q) => drawLot(q, kind)); else { const n = Math.floor(luck(i, 3) * 3); tile(g, i, `yard-${kind}-${n}`, (q) => drawYard(q, kind, n)) } }
    }
  }
  const water = (hour) => {
    ctx.lineCap = 'round'
    if (calm.matches) return
    ctx.strokeStyle = `rgba(236,252,250,${0.2 + hour.sun * 0.4})`; ctx.lineWidth = 0.9
    ctx.beginPath()
    for (let n = 0; n < 34; n++) { // light on the waves
      const y = ((n * 61.7 + t * 6) % (H + 120)) - 60, on = Math.sin(t * 1.4 + n * 2.3)
      if (on < 0) continue
      const [x0, y0] = riverAt(view, y), off = (luck(n, 4) - 0.5) * 30, len = 1.6 + on * 3, [x, y1] = view.turned ? [x0, y0 + off] : [x0 + off, y0]
      ctx.moveTo(x - len, y1); ctx.quadraticCurveTo(x, y1 - 1.1, x + len, y1)
    }
    ctx.stroke()
  }
  const sizeOf = (i) => { const age = (t - grown[i]) / 0.45; return calm.matches || age > 1 ? 1 : Math.max(0.1, spring(age)) }
  const shadows = (g, hour) => {
    g.fillStyle = `rgba(52,58,60,${hour.dark})`
    g.beginPath()
    s.map.forEach((kind, i) => {
      if (!isZone(kind) || hidden[i]) return
      const stage = stageOf(s.density[i])
      if (stage < 2) return
      const [x, y] = spots[i], far = Math.min(30, HIGH[kind][stage - 2] * roomOf(i) * hour.long * 0.8)
      g.moveTo(x - 6, y + 8); g.lineTo(x + 6.6, y + 8.4); g.lineTo(x + 7 + far, y + 6 - far * 0.18); g.lineTo(x + 8 + far, y - 1 - far * 0.18); g.lineTo(x + 9, y + 1); g.closePath()
    })
    g.fill('nonzero')
  }
  const PUFFS = {
    smoke: [[0, 'rgba(244,240,238,0.85)'], [0.6, 'rgba(214,208,212,0.4)'], [1, 'rgba(200,196,204,0)']],
    soot: [[0, 'rgba(84,74,80,0.85)'], [0.6, 'rgba(70,62,70,0.45)'], [1, 'rgba(60,54,62,0)']],
    fire: [[0, 'rgba(255,250,214,1)'], [0.3, 'rgba(255,205,96,0.95)'], [0.62, 'rgba(246,112,40,0.8)'], [1, 'rgba(200,50,20,0)']],
    cloud: [[0, 'rgba(40,60,80,0.8)'], [0.55, 'rgba(40,60,80,0.55)'], [1, 'rgba(40,60,80,0)']],
  }
  const puff = (x, y, r, kind) => ctx.drawImage(art.keep(`puff-${kind}`, 72, 72, [36, 36], (g) => { const l = g.createRadialGradient(0, 0, 0, 0, 0, 35); PUFFS[kind].forEach(([at, c]) => l.addColorStop(at, c)); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 35, 0, 7); g.fill() }), x - r, y - r, r * 2, r * 2)
  const house = (g, x, y, kind, stage, which, k = 1, dark = false) => art.put(g, x, y + 8, `house-${kind}-${stage}-${which}-${k}${dark ? '-lit' : ''}`, 30 * k, 62 * k, [13 * k, 59 * k], (q) => { q.scale(k, k); q.translate(0, -8); drawHouse(q, kind, stage, which, dark) })
  // A house with open land behind it is built a size larger.
  const roomOf = (i) => { const c = i % COLS, r = Math.floor(i / COLS), [bc, br] = view.turned ? [c + 1, r] : [c, r - 1]; return !onMap(bc, br) || s.map[br * COLS + bc] === GRASS ? 1.28 : 1 }
  const whichOf = (i) => Math.floor(luck(i, 8) * 3)
  const UP = [0, 0, 18, 27, 41] // how far a house of each stage goes up from the middle of its tile
  const stands = (i) => { const stage = isZone(s.map[i]) ? stageOf(s.density[i]) : 0; return stage > 1 ? stage : 0 }
  // One row of the picture, with all in it that does not move. Only where there
  // is something, and on whole pixels, or it would be a little soft.
  const paintRow = (row) => {
    const things = []
    let x0 = Infinity, x1 = -Infinity, up = 0
    const add = (x, high, paint) => { things.push(paint); x0 = Math.min(x0, x - 16); x1 = Math.max(x1, x + 18); up = Math.max(up, high) }
    row.old = false
    row.mills = []; row.works = []
    for (const i of row.list) {
      const kind = s.map[i], [x, y] = spots[i], stage = stands(i), lamp = kind === ROAD && !hidden[i] && lampOf(i)
      if (kind === GRASS && trees[i]) add(x, 22, (g) => art.put(g, x + (luck(i, 1) - 0.5) * 5, y + (luck(i, 2) - 0.5) * 4, `tree-${trees[i]}`, 32, 30, [15, 19], (q) => drawTree(q, trees[i] - 1)))
      else if (lamp) add(x, 22, (g) => art.put(g, ...lamp, 'lamp', 10, 18, [4, 15], drawLamp))
      else if (hidden[i]) continue
      else if (kind === POWER) { row.mills.push(i); add(x, 28, (g) => art.put(g, x, y, 'turbine', 24, 38, [10, 27], drawTurbine)) }
      else if (stage) { if (kind === WORKS) row.works.push(i); if (!moving.has(i)) add(x, UP[stage] * 1.35, (g) => house(g, x, y, kind, stage, whichOf(i), roomOf(i))) }
    }
    row.c ??= document.createElement('canvas')
    row.w = things.length ? 1 : 0
    if (!things.length) return
    const k = scale, whole = (v, from) => from + Math.floor((v - from) * k) / k
    row.x = whole(Math.max(view.left, x0), view.left); row.top = whole(row.y - up - 1, view.top)
    row.c.width = Math.ceil((Math.min(view.right, x1) - row.x) * k); row.c.height = Math.ceil((row.y + 13 - row.top) * k)
    row.w = row.c.width / k; row.h = row.c.height / k
    const g = row.c.getContext('2d')
    g.setTransform(k, 0, 0, k, -row.x * k, -row.top * k)
    for (const paint of things) paint(g)
  }
  const standing = (row, hour) => {
    if (row.old) paintRow(row)
    if (row.w) ctx.drawImage(row.c, row.x, row.top, row.w, row.h)
    if (moving.size) for (const i of row.list) { // it springs up
      const stage = moving.has(i) && !hidden[i] ? stands(i) : 0
      if (!stage) continue
      const size = sizeOf(i)
      ctx.save(); ctx.translate(spots[i][0], spots[i][1] + 8); ctx.scale(2 - Math.max(0.8, Math.min(1.1, size)), size); house(ctx, 0, -8, s.map[i], stage, whichOf(i), roomOf(i)); ctx.restore()
    }
    for (const i of row.mills) { ctx.save(); ctx.translate(...spots[i]); drawBlades(ctx, calm.matches ? 0.4 : t * 1.7 + i * 1.3); ctx.restore() }
    if (!calm.matches) for (const i of row.works) if (s.powered[i]) for (const [sx, sy] of SMOKE[stands(i) - 2]?.[whichOf(i)] ?? []) for (let n = 0; n < 2; n++) {
      const u = (t * 0.2 + luck(i, 7) + n / 2) % 1, k = roomOf(i)
      ctx.globalAlpha = (1 - u) * 0.8 * Math.min(1, u * 8) * (1 - hour.lamps * 0.4)
      puff(spots[i][0] + sx * k + u * u * 13, spots[i][1] + 8 + (sy - 8) * k - 1 - u * 17, 1.8 + u * 6, 'smoke')
    }
    ctx.globalAlpha = 1
  }
  const mover = (a) => {
    const [x, y] = view.place(a.x, a.y), [ox, oy] = view.place(0, 0), [vx, vy] = view.place(a.dx, a.dy)
    ctx.globalAlpha = Math.max(0, Math.min(1, a.seen))
    if (a.kind === 'walk') { drawPerson(ctx, x, y, a.color, calm.matches ? 0 : a.pace, vx - ox); ctx.globalAlpha = 1; return }
    const dir = ((Math.round((Math.atan2(vy - oy, vx - ox) / (Math.PI * 2)) * 24) % 24) + 24) % 24
    art.put(ctx, x, y, `${a.kind}-${a.color}-${dir}`, 20, 20, [10, 11], (g) => drawWheels(g, a.kind, a.color, (dir / 24) * Math.PI * 2))
    ctx.globalAlpha = 1
  }
  const burning = (f) => {
    const age = t - f.at, [x, y] = spots[f.i], big = Math.max(0, 1 - Math.max(0, age - 3) / 5), whole = Math.max(0, 1 - age / 4)
    if (whole > 0) { ctx.save(); ctx.translate(x, y + 8); ctx.scale(1, 0.3 + whole * 0.7); ctx.globalAlpha = Math.min(1, whole * 2); house(ctx, 0, -8, f.kind, f.stage, whichOf(f.i)); ctx.restore() }
    for (let n = 0; n < 7; n++) { const u = calm.matches ? 0.3 : (t * 0.5 + n / 7) % 1; ctx.globalAlpha = (1 - u) * (0.3 + big * 0.55); puff(x + Math.sin(n * 2.4 + t) * 4 + u * 16, y - 8 - u * 34, 4 + u * 11, 'soot') }
    if (big > 0) for (let n = 0; n < 6; n++) { const u = calm.matches ? 0.4 : (t * 1.5 + n / 6) % 1; ctx.globalAlpha = (1 - u) * big; puff(x + Math.sin(n * 1.9) * 6, y + 3 - u * 17 * big, (6.4 - u * 3.6) * (0.5 + big * 0.5), 'fire') }
    ctx.globalAlpha = 1
  }

  /* ── Light ───────────────────────────────────────── */
  const windows = (g) => { // what is lit at night, with the houses in front cut out
    for (const { list } of rows) for (const i of list) {
      const kind = s.map[i], stage = stageOf(s.density[i])
      if (!isZone(kind) || stage < 2 || hidden[i]) continue
      g.globalCompositeOperation = 'destination-out'
      house(g, ...spots[i], kind, stage, whichOf(i), roomOf(i))
      g.globalCompositeOperation = 'source-over'
      if (s.powered[i]) house(g, ...spots[i], kind, stage, whichOf(i), roomOf(i), true)
    }
  }
  const darken = (hour) => {
    const [r, g, b] = hour.light, w = Math.ceil(canvas.width / LIGHT), h = Math.ceil(canvas.height / LIGHT)
    if (r > 253 && g > 252 && b > 246) return
    if (night.width !== w || night.height !== h) { night.width = shine.width = w; night.height = shine.height = h; shineOf = '' }
    const kx = w / view.w, ky = h / view.h
    const lay = (q) => q.setTransform(kx, 0, 0, ky, -view.left * kx, -view.top * ky)
    if (hour.lamps > 0.02 && shineOf !== slow) { // the lamps of the town change only when it does
      shineOf = slow
      const q = shine.getContext('2d')
      q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); lay(q)
      q.globalCompositeOperation = 'lighter'
      for (const [x, y] of lights) glow(q, x, y - 1, 38, '#ffa24e', 0.5)
      s.map.forEach((kind, i) => { if (isZone(kind) && s.powered[i] && stageOf(s.density[i]) > 1) glow(q, spots[i][0], spots[i][1], 26, kind === SHOPS ? '#ffbf7e' : '#ff9d50', 0.42) })
    }
    dim.setTransform(1, 0, 0, 1, 0, 0)
    dim.globalCompositeOperation = 'source-over'
    dim.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`; dim.fillRect(0, 0, w, h)
    dim.globalCompositeOperation = 'lighter'
    if (hour.lamps > 0.02) {
      dim.globalAlpha = hour.lamps; dim.drawImage(shine, 0, 0); dim.globalAlpha = 1
      lay(dim)
      for (const a of traffic.all) if (a.kind !== 'walk' && a.seen > 0) { const [x, y] = view.place(a.x + a.dx * 12, a.y + a.dy * 12); glow(dim, x, y, 15, '#fff0c0', hour.lamps * a.seen * 0.8) }
    }
    lay(dim)
    for (const f of fires) glow(dim, ...spots[f.i], 70, '#ff8a3c', Math.max(0, 1 - (t - f.at) / 8))
    ctx.globalCompositeOperation = 'multiply'
    ctx.drawImage(night, view.left, view.top, view.w, view.h)
    ctx.globalCompositeOperation = 'source-over'
  }
  const air = (hour) => {
    if (hour.sun > 0.05 && !calm.matches) for (let n = 0; n < 4; n++) { // shadows of clouds
      const span = view.w + 420, x = view.left - 210 + ((clouds * (5 + n) + n * span * 0.29) % span), y = view.top + view.h * (0.12 + 0.25 * n) + Math.sin(n * 3) * 30
      ctx.globalAlpha = hour.sun * 0.17
      for (const [dx, dy, r] of [[0, 0, 90], [70, 14, 70], [-64, 18, 62]]) ctx.drawImage(art.keep('puff-cloud', 72, 72, [36, 36], (g) => { const l = g.createRadialGradient(0, 0, 0, 0, 0, 35); PUFFS.cloud.forEach(([at, c]) => l.addColorStop(at, c)); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 35, 0, 7); g.fill() }), x + dx - r, y + dy - r * 0.55, r * 2, r * 1.1)
      ctx.globalAlpha = 1
    }
    if (flock.at < 0 && hour.lamps < 0.5 && !calm.matches) for (let n = 0; n < 7; n++) {
      const u = -flock.at / 22, x = view.left - 40 + u * (view.w + 120) - Math.abs(n - 3) * 9, y = view.top + view.h * (0.15 + flock.y * 0.5) + (n - 3) * 7 + Math.sin(t + n) * 2 + u * 40
      ctx.globalAlpha = hour.dark; ctx.fillStyle = '#2d3a3a'; ctx.beginPath(); ctx.ellipse(x + 16, y + 34, 2.6, 0.9, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1
      drawBird(ctx, x, y, Math.sin(t * 9 + n * 1.7))
    }
  }

  /* ── What the hand is about to do ────────────────── */
  const plate = (i, fill, edge, grow = 0) => { const [x, y] = spots[i]; ctx.beginPath(); ctx.roundRect(x - 9.4 - grow, y - 9.4 - grow, 18.8 + grow * 2, 18.8 + grow * 2, 3.4); if (fill) { ctx.fillStyle = fill; ctx.fill() } if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.2; ctx.stroke() } }
  const ghost = (i) => {
    const { makes } = toolOf(tool), [x, y] = spots[i]
    if (tool === 'power') { art.put(ctx, x, y, 'turbine', 24, 38, [10, 27], drawTurbine); ctx.save(); ctx.translate(x, y); drawBlades(ctx, 0.4); ctx.restore() }
    else if (tool === 'road') tile(ctx, i, 'road-here', (g) => drawRoad(g, [0, 1, 0, 1]))
    else if (isZone(makes)) tile(ctx, i, `lot-${makes}`, (g) => drawLot(g, makes))
  }
  const aimed = () => {
    if (!aim || s.over || mode !== 'playing') return
    const plan = planOf(), i = aim.r * COLS + aim.c, many = plan && plan.all.length > 1
    const [x, y] = spots[i]
    if (!many) { // the places around, so one sees the grid only where one needs it
      ctx.fillStyle = 'rgba(255,255,240,0.75)'
      for (let a = -2; a <= 3; a++) for (let b = -2; b <= 3; b++) { const d = Math.hypot(a - 0.5, b - 0.5); if (d < 2.9) { ctx.globalAlpha = 1 - d / 3; ctx.beginPath(); ctx.arc(x + (a - 0.5) * TILE, y + (b - 0.5) * TILE, 1.1, 0, 7); ctx.fill() } }
      ctx.globalAlpha = 1
    }
    if (tool === 'power' && fits(s, tool, i)) for (const j of newPower(i)) plate(j, 'rgba(255,214,90,0.4)', 'rgba(255,240,190,0.9)', -1)
    if (many) {
      const good = new Set(plan.good)
      for (const j of plan.all) {
        if (good.has(j)) { if (tool === 'clear') plate(j, 'rgba(240,90,64,0.42)', '#ffd9cc'); else { ctx.globalAlpha = 0.82; ghost(j); ctx.globalAlpha = 1; plate(j, 'rgba(255,255,240,0.16)', 'rgba(255,255,240,0.9)') } } else if (fits(s, tool, j)) plate(j, 'rgba(240,90,64,0.3)', '#ffb3a3')
      }
      return
    }
    const ok = fits(s, tool, i)
    if (ok && tool !== 'clear') { ctx.globalAlpha = 0.72; ghost(i); ctx.globalAlpha = 1 }
    plate(i, ok ? (tool === 'clear' ? 'rgba(240,90,64,0.36)' : null) : 'rgba(255,255,255,0.12)', ok ? (tool === 'clear' ? '#ffd9cc' : '#ffffff') : 'rgba(255,255,255,0.75)', 0.6)
  }
  // A place without a road or power says so.
  const marks = () => {
    const r = Math.max(5.2, 7.5 * view.dot), shown = [] // on a small picture one sign speaks for its neighbours
    for (let i = 0; i < need.length; i++) {
      if (!need[i] || need[i] > 2 || hidden[i] || !isZone(s.map[i])) continue
      const stage = stageOf(s.density[i]), [x, y0] = spots[i], y = y0 - (stage > 1 ? HIGH[s.map[i]][stage - 2] * roomOf(i) : 4) + (calm.matches ? 0 : Math.sin(t * 3 + i) * 0.8)
      if (shown.some(([k, sx, sy]) => k === need[i] && Math.hypot(sx - x, sy - y0) < r * 2.1)) continue
      shown.push([need[i], x, y0])
      art.put(ctx, x, y, `need-${need[i]}-${Math.round(r * 10)}`, r * 2.6, r * 2.6, [r * 1.3, r * 1.3], (g) => {
        g.scale(r / 6, r / 6)
        g.fillStyle = 'rgba(30,24,40,0.45)'; g.beginPath(); g.arc(0, 0.9, 6, 0, 7); g.fill()
        g.fillStyle = need[i] === 2 ? '#ffcf3f' : '#ff8d6b'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill()
        g.strokeStyle = '#fff8e2'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 5.6, 0, 7); g.stroke()
        g.fillStyle = '#33263a'; g.beginPath()
        if (need[i] === 2) { g.moveTo(1.2, -4.2); g.lineTo(-2.6, 0.7); g.lineTo(-0.2, 0.7); g.lineTo(-1.2, 4.2); g.lineTo(2.6, -0.8); g.lineTo(0.2, -0.8) } else { g.moveTo(-1.2, -3.8); g.lineTo(1.2, -3.8); g.lineTo(3, 3.8); g.lineTo(-3, 3.8) }
        g.fill()
        if (need[i] === 1) { g.fillStyle = '#ff8d6b'; for (const q of [-2.6, 0, 2.2]) g.fillRect(-0.35, q, 0.7, 1.4) }
      })
    }
  }
  // Under a finger a tile is too small to see: a glass beside it shows it large.
  const glass = () => {
    if (!press?.touch || !aim || TILE / view.dot > 26) return
    const [x, y] = spots[aim.r * COLS + aim.c], d = view.dot, R = 58 * d, zoom = 2.7
    const up = y - R * 2 > view.top, cx = Math.max(view.left + R + 6 * d, Math.min(view.right - R - 6 * d, up ? x : x + (x > (view.left + view.right) / 2 ? -1 : 1) * R * 1.9)), cy = Math.max(view.top + R + 6 * d, up ? y - R - 34 * d : y)
    const k = canvas.width / view.w, r = R / zoom
    ctx.save()
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.save(); ctx.clip()
    ctx.fillStyle = '#a5c46c'; ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
    ctx.drawImage(canvas, (x - r - view.left) * k, (y - r - view.top) * k, r * 2 * k, r * 2 * k, cx - R, cy - R, R * 2, R * 2)
    ctx.restore()
    ctx.strokeStyle = 'rgba(30,30,44,0.5)'; ctx.lineWidth = 6 * d; ctx.stroke()
    ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 3 * d; ctx.stroke()
    ctx.restore()
  }

  function draw() {
    if (!s) return
    if (!spots.length) layout()
    const k = canvas.width / view.w
    if (k !== scale) { scale = k; canvas.dataset.k = k; art.scale(k) }
    const hour = hourOf(clock())
    ctx.imageSmoothingQuality = 'high'
    view.stamp(ctx, 'land', 'land', (g) => paintLand(g, view))
    feel.before(ctx, view)
    water(hour)
    for (const b of boats) {
      const [x, y] = riverAt(view, b.y), [x1, y1] = riverAt(view, b.y + Math.sign(b.v) * 6)
      drawBoat(ctx, b.kind, x + (view.turned ? 0 : Math.sign(b.v) * 7), y + (view.turned ? -Math.sign(b.v) * 7 : 0), Math.atan2(y1 - y, x1 - x), calm.matches ? 0 : t, hour.lamps)
    }
    view.stamp(ctx, 'flat', ground, flat)
    const at = Math.round(clock() * 90)
    view.stamp(ctx, 'shadows', `${slow}-${at}`, (g) => shadows(g, hourOf(at / 90)))
    // From the back to the front, and who walks or drives between the houses.
    const going = new Map()
    for (const a of traffic.all) { if (a.seen <= 0) continue; const y = view.place(a.x, a.y)[1], n = Math.floor(y / TILE); if (!going.has(n)) going.set(n, []); going.get(n).push(a) }
    for (const row of rows) {
      standing(row, hour)
      for (const a of going.get(Math.floor(row.y / TILE)) ?? []) mover(a)
    }
    for (const f of fell) { const u = (t - f.at) / 0.6; ctx.globalAlpha = 1 - u; puff(spots[f.i][0], spots[f.i][1], 8 + u * 14, 'smoke'); ctx.globalAlpha = 1 }
    fires.forEach(burning)
    air(hour)
    darken(hour)
    if (hour.lamps > 0.02) {
      ctx.globalAlpha = hour.lamps
      view.stamp(ctx, 'windows', slow, windows)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'lighter'
      for (const [x, y] of lights) glow(ctx, x, y - LAMP, 9, '#ffd08a', hour.lamps * 0.75)
      ctx.globalCompositeOperation = 'source-over'
    }
    marks()
    aimed()
    if (banner) {
      const u = (t - banner.at) / 2.4
      if (u >= 1) banner = null
      else { ctx.globalAlpha = Math.min(1, (1 - u) * 4); say(ctx, banner.text, banner.x, banner.y - (calm.matches ? 0 : u * 12), '#fff3c9', 36 * (calm.matches ? 1 : Math.min(1, 0.6 + u * 5)), 800); ctx.globalAlpha = 1 }
    }
    feel.after(ctx)
    glass()
    if (s.over) { ctx.fillStyle = 'rgba(20,16,34,0.45)'; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  /* ── Hands ───────────────────────────────────────── */
  const tileOf = (e) => { const [x, y] = view.at(e), c = Math.floor(x / TILE), r = Math.floor(y / TILE); return onMap(c, r) ? { c, r } : null }
  const near = (e) => { const [x, y] = view.at(e); return { c: Math.max(0, Math.min(COLS - 1, Math.floor(x / TILE))), r: Math.max(0, Math.min(ROWS - 1, Math.floor(y / TILE))) } }
  // A finger that rests a moment may still look for its first place.
  const settle = () => { if (press?.touch && !press.moved) press.free = true }
  const onDown = (e) => {
    if (e.button || press || mode !== 'playing') return
    aim = tileOf(e)
    if (!aim) return
    press = { id: e.pointerId, touch: e.pointerType !== 'mouse', from: aim, at: [e.clientX, e.clientY], timer: setTimeout(settle, 260) }
    canvas.setPointerCapture?.(e.pointerId)
    show(true)
  }
  const onMove = (e) => {
    if (press ? press.id !== e.pointerId : e.pointerType !== 'mouse') return
    aim = press ? near(e) : tileOf(e)
    if (press) { if (Math.hypot(e.clientX - press.at[0], e.clientY - press.at[1]) > 7) press.moved = true; if (press.free) press.from = aim }
    show()
  }
  const onUp = (e) => {
    if (press?.id !== e.pointerId) return
    const plan = planOf(), { touch, timer, from } = press, looks = touch && plan?.all.length === 1 && !plan.good.length && s.map[from.r * COLS + from.c] !== GRASS
    clearTimeout(timer)
    press = null
    act(plan)
    // A tap on a house only asks about it: the answer stays for a while.
    if (touch) { const tap = aim; if (looks) setTimeout(() => { if (aim === tap && !press) { aim = null; show(true) } }, 2600); else aim = null }
    show(true)
  }
  const drop = () => { clearTimeout(press?.timer); press = null; aim = null; show(true) }
  const onLeave = (e) => { if (e.pointerType === 'mouse' && !press && !aim?.keys) { aim = null; show(true) } }
  const typing = (e) => e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target.closest?.('[role="slider"]') || document.querySelector('[role="dialog"]')
  const onKey = (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (e.type === 'keyup') { held[key] = false; return }
    if (typing(e)) return
    if (/^Arrow/.test(key)) e.preventDefault()
    if (e.repeat || (e.target.closest?.('button') && key === 'Enter')) return
    held[key] = true
    if (mode !== 'playing') return
    if (/^Arrow/.test(key)) walk()
    else if (key === 'Enter') { if (!aim) walk(); else act({ all: [aim.r * COLS + aim.c], good: [aim.r * COLS + aim.c].filter((i) => fits(s, tool, i) && (tool === 'clear' || s.funds >= toolOf(tool).cost)), short: s.funds < toolOf(tool).cost }) } else if (key === 'Escape') drop()
    else if (key === '-' || key === '+' || key === '=') setTax(tax + (key === '-' ? -1 : 1))
    else if (key >= '1' && key <= '6') pick(TOOLS[key - 1].id)
  }
  const pick = (id) => { tool = id; sfx.tick(); show(true) }
  const setTax = (v) => { tax = Math.max(0, Math.min(20, v)); ring('tax', 40, sfx.tick); show(true) }
  const leave = () => { keep(); if (document.hidden && mode === 'playing') setMode('paused') }
  const ears = [[window, 'keydown', onKey], [window, 'keyup', onKey], [window, 'blur', () => { held = {} }], [document, 'visibilitychange', leave], [window, 'pagehide', keep], [canvas, 'pointerdown', onDown], [canvas, 'pointermove', onMove], [canvas, 'pointerup', onUp], [canvas, 'pointercancel', drop], [canvas, 'pointerleave', onLeave]]
  ears.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: what !== 'keydown' }))

  layout()
  enter()
  raf = requestAnimationFrame(frame)
  return {
    begin, enter, back, pick, tax: setTax,
    toggle: () => { if (mode === 'playing') { keep(); setMode('paused') } else if (mode === 'paused') setMode('playing') },
    close() { keep(); clearTimeout(press?.timer); cancelAnimationFrame(raf); view.stop(); ears.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}

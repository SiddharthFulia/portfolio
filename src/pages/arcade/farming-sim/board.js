// The farm as one sees it: loop, picture, sound and hands around the rules.
//
//   const board = makeBoard(canvas, host)     host.current = { cfg, onMode, onShow }
//   onShow = { panel, dock, words }           each is called only when it has something new
//   begin() a new farm   back() the one before it   pick(seed or 'clear')
//   sell()  sleep() to the end of the winter   toggle()  close()
//
// One press gives a bed what it needs next, and holding goes on.
import { glow, say } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { album } from '../tower-defense/solid'
import { drawFruit, drawRow, ROWS_OF, TALL } from './crops'
import { BEDS, clear, COLS, CROP_IDS, CROPS, DAY_HOURS, dayOf, GIFT, gift, hourPasses, hoursLeft, NAMES, newFarm, newName, nextFor, opened, ROWS, seasonOf, SEASONS, sell, work, worth, yearOf } from './engine'
import { bedAt, bedBox, drawSails, HORIZON, LANE, lightOf, paintBed, paintLand, paintNight, paintSky, place, planOf, POND, spotsOf } from './land'
import { drawCloud, drawDuck, drawGull, drawHen, drawTool, drawTractor } from './movers'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const KEY = 'sid-farming-sim-v1'
const DEAREST = Math.max(...CROP_IDS.map((id) => CROPS[id].seed))
const AGAIN = 0.34      // seconds until a held hand does the next thing
const SLEEP = 16        // how much faster a night in winter goes by
const DULL = { sun: 0, cloud: 0.55, rain: 0.85 }
const luck = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.6 * u ** 3 + 1.6 * u ** 2 }
const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
const kindOf = (c) => { const w = c.clientWidth, h = c.clientHeight; return w < h * 1.12 ? 'tall' : h < 380 ? 'low' : h < 520 ? 'mid' : 'wide' }

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), art = album(), steps = fixedSteps()
  let kind, plan, view, spots, scale = 0
  let farm, mode = 'playing', seed = 'tomato', t = 0, part = 0, raf = 0, was = null, fresh = false, asleep = false, touched = 0, saved = 0
  let aim = null, press = null, held = {}, walked = 0, acted = 0
  const shown = {}
  let grown = [], told = 0, news = null, run = 0, ranAt = 0
  let hands = [], flying = [], load = [], dull = 0, wind = 0
  let truck = { x: 0, v: 0, at: 'home', roll: 0 }, bow = -99 // the rainbow
  let hens = [], gulls = { at: 7, y: 0 }, tune = 3
  let land = null, ahead = null, fade = null, ground = null, queue = [], sown = 0, parked = {}, awake = false
  const beds = new Map()

  /* ── The picture of the place, painted ahead of time ─ */
  const sheet = (season) => {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height
    const g = c.getContext('2d'), kx = canvas.width / view.w, ky = canvas.height / view.h
    g.setTransform(kx, 0, 0, ky, -view.left * kx, -view.top * ky)
    return { c, season, job: paintLand(g, view, plan, season), done: false }
  }
  const finish = (s) => { while (!s.done) s.done = s.job.next().done }
  const lookOf = (bed) => (bed.kind === 'grass' ? 'grass' : bed.kind !== 'tilled' && bed.wetness > 0 ? 'wet' : 'dry')
  const bedPicture = (i, look, season) => {
    const key = `${season}-${look}-${i}`
    let b = beds.get(key)
    if (!b) {
      const [x0, y0, x1, y1] = bedBox(plan, i), k = scale, x = view.left + Math.floor((x0 - view.left) * k) / k, y = view.top + Math.floor((y0 - view.top) * k) / k
      const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x) * k); c.height = Math.ceil((y1 - y) * k)
      const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -x * k, -y * k)
      paintBed(g, plan, i, look, season)
      b = { c, x, y, w: c.width / k, h: c.height / k }
      beds.set(key, b)
    }
    return b
  }
  // Land and beds in one picture, made anew when a bed looks different.
  const wetOf = (b) => (lookOf(b) === 'wet' ? Math.ceil(Math.min(1, 0.25 + b.wetness * 1.6) * 6) : 0)
  const laid = (season) => {
    const now = season + farm.tiles.map((b) => (b.kind === 'grass' ? 'g' : wetOf(b))).join('')
    if (ground?.now === now) return ground.c
    ground ??= { c: document.createElement('canvas') }
    ground.now = now
    if (ground.c.width !== canvas.width || ground.c.height !== canvas.height) { ground.c.width = canvas.width; ground.c.height = canvas.height }
    const g = ground.c.getContext('2d'), kx = canvas.width / view.w, ky = canvas.height / view.h
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(land.c, 0, 0)
    g.setTransform(kx, 0, 0, ky, -view.left * kx, -view.top * ky)
    farm.tiles.forEach((b, i) => {
      const put = (look, a) => { const p = bedPicture(i, look, season); g.globalAlpha = a; g.drawImage(p.c, p.x, p.y, p.w, p.h); g.globalAlpha = 1 }
      if (lookOf(b) !== 'wet') { put(lookOf(b), 1); return }
      const a = wetOf(b) / 6
      if (a < 1) put('dry', 1)
      put('wet', a)
    })
    return ground.c
  }
  // Plants that will be seen soon are painted before, one in a frame.
  const soon = () => {
    if (!queue.length && t > sown) {
      sown = t + 0.5
      const winter = seasonOf(farm.hour).id === 'winter'
      const want = new Set(farm.tiles.flatMap((b, i) => (b.kind === 'planted' ? [`${b.seedId}|${Math.min(3, b.stage + 1)}|${i % 2}`] : seed === 'clear' ? [] : [`${seed}|0|${i % 2}`])))
      if (!winter) for (const w of want) { const [id, stage, odd] = w.split('|'); for (let k = 0; k < ROWS_OF[id]; k++) queue.push([id, +stage, k, +odd, false]) }
    }
    const next = queue.pop()
    if (next) rowPicture(...next)
  }
  const prepare = () => { // the next season, a little in every frame
    const next = SEASONS[(SEASONS.indexOf(seasonOf(farm.hour)) + 1) % 4].id
    if (ahead?.season !== next) { ahead = sheet(next); ahead.bed = 0 }
    if (!ahead.done) ahead.done = ahead.job.next().done
    else if (ahead.bed < BEDS) { bedPicture(ahead.bed, lookOf(farm.tiles[ahead.bed]), next); ahead.bed += 1 }
  }
  const layout = () => {
    if (kindOf(canvas) !== kind) { kind = kindOf(canvas); plan = planOf(kind); view?.stop(); view = stageCanvas(canvas, 1000, 600, { box: plan.box, redraw: () => { layout(); draw() } }) }
    scale = canvas.width / view.w
    canvas.dataset.k = scale
    art.scale(scale)
    spots = spotsOf(view, plan)
    land = ahead = ground = null; beds.clear(); rows.clear(); queue = []; parked.key = null
    if (truck.at === 'home') truck.x = home()
    const [x, y, w, h] = yard()
    hens = Array.from({ length: spots.wide ? 5 : 3 }, (_, i) => ({ x: x + luck(i, 1) * w, y: y + luck(i, 2) * h, to: null, wait: 1 + i, step: 0, dir: i % 2 ? 1 : -1, peck: 0, color: ['white', 'brown', 'white', 'black', 'brown'][i] }))
  }
  const home = () => (spots.wide ? 868 : 786)
  const yard = () => (spots.wide ? [104, 276, 100, 62] : plan.kind === 'tall' ? [230, 698, 540, 22] : [560, 190, 10, 4])

  /* ── Keeping it ──────────────────────────────────── */
  const read = () => { try { return opened(JSON.parse(localStorage.getItem(KEY))) } catch { return null } }
  const keep = () => { if (fresh) return; saved = t; try { localStorage.setItem(KEY, JSON.stringify({ ...farm, lastTs: Date.now() })) } catch { /* private window */ } }
  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const start = (f) => {
    farm = f; part = 0; asleep = false; aim = null; hands = []; flying = []; news = null; fade = null
    grown = farm.tiles.map(() => -9)
    load = basket()
    dull = DULL[farm.weather]
    if (land && land.season !== seasonOf(farm.hour).id) land = null
    if (seed === 'clear' || !grows(seed)) seed = CROP_IDS.find((id) => offered(id) && grows(id)) ?? 'tomato'
    feel.clear(); setMode('playing'); show(true)
  }
  const begin = () => { was = fresh ? was : farm; fresh = true; start(newFarm(host.current.cfg.startFunds)) }
  const back = () => { if (!was) return; const f = was; was = null; fresh = false; start(f) }
  // Another difficulty keeps the farm. Only an untouched one gets its new gold.
  const enter = () => { if (farm.tiles.every((b) => b.kind === 'grass') && !worth(farm) && farm.seeds.tomato === 5 && farm.seeds.wheat === 5) farm.gold = host.current.cfg.startFunds; if (!offered(seed)) seed = 'tomato'; setMode('playing'); show(true) }

  /* ── What the frame around the field shows ───────── */
  const offered = (id) => CROP_IDS.indexOf(id) < host.current.cfg.cropCount || farm.seeds[id] > 0
  const grows = (id) => CROPS[id].seasons.includes(seasonOf(farm.hour).id)
  const basket = () => CROP_IDS.flatMap((id) => Array(farm.inventory[id] || 0).fill(id))
  const learning = () => !farm.year && farm.hour < DAY_HOURS * 5
  const advice = () => {
    if (asleep) return 'The farm sleeps until spring'
    if (news && t < news.until) return news.text
    const has = (test) => farm.tiles.some(test)
    if (seasonOf(farm.hour).id === 'winter') return null
    if (seed !== 'clear' && !grows(seed)) return `${CROPS[seed].name} does not grow in ${seasonOf(farm.hour).name.toLowerCase()}: pick another seed`
    if (!learning()) return null
    if (has((b) => b.stage >= 3)) return 'Ripe. Press the bed to harvest'
    if (worth(farm)) return 'The harvest lies in the trailer. Sell it'
    if (has((b) => b.kind === 'planted')) return null
    if (has((b) => b.kind === 'watered')) return 'Now it takes the seed that is picked below'
    if (has((b) => b.kind === 'tilled')) return 'Press it again to water the soil'
    return 'Press a bed to hoe it. Hold to go on, or draw over many'
  }
  const tipOf = () => {
    if (!aim || mode !== 'playing') return null
    const bed = farm.tiles[aim.i], next = nextFor(farm, aim.i, seed === 'clear' ? 'tomato' : seed), c = CROPS[next.crop], name = c?.name.toLowerCase()
    let title, text = '', bad = false
    if (seed === 'clear') { title = bed.kind === 'grass' ? 'Grass' : 'Turn it into grass'; if (bed.kind === 'planted') { text = `The ${CROPS[bed.seedId].name.toLowerCase()} is lost`; bad = true } } else if (next.does === 'hoe') title = 'Hoe the grass'
    else if (next.does === 'water') { title = c ? `Water the ${name}` : 'Water the soil'; if (c && !(bed.wetness > 0)) { text = 'Dry: it has stopped growing'; bad = true } else if (c) text = 'Soon dry' } else if (next.does === 'plant') { title = `Plant ${name}`; text = `${next.cost ? `${next.cost} gold` : `${farm.seeds[seed]} ${farm.seeds[seed] === 1 ? 'seed' : 'seeds'} left`}, sells for ${c.sell}` } else if (next.does === 'harvest') { title = `Harvest the ${name}`; text = `Sells for ${c.sell}` } else if (next.why === 'grows') { const h = hoursLeft(farm, bed); title = c.name; text = h === Infinity ? 'Waits for spring' : `Ripe in ${h} h` } else { bad = true; title = next.why === 'gold' ? 'Not enough gold' : `No ${name} in ${seasonOf(farm.hour).name.toLowerCase()}`; text = next.why === 'gold' ? `A seed costs ${c.seed}` : `It grows in ${listed(c.seasons)}` }
    const [x, y] = place(plan, (aim.i % COLS) + 0.5, Math.floor(aim.i / COLS) + 1.02), low = Math.floor(aim.i / COLS) > 3, top = place(plan, 0, Math.floor(aim.i / COLS))[1] - 62
    return { title, text, bad, up: low, touch: Boolean(aim.touch), x: Math.round((x - view.left) / view.dot), y: Math.round((low ? view.bottom - top : y - view.top + 4) / view.dot) }
  }
  const tell = (what, now) => { const text = JSON.stringify(now); if (text !== shown[what]) { shown[what] = text; host.current.onShow[what]?.(now) } }
  const show = (now) => {
    const at = performance.now()
    if (!now && at - told < 90) return
    told = at
    const season = seasonOf(farm.hour), basket = CROP_IDS.filter((id) => farm.inventory[id] > 0).map((id) => [id, farm.inventory[id]])
    tell('panel', { gold: farm.gold, season: season.id, day: dayOf(farm.hour), weather: farm.weather, rank: farm.rank })
    tell('dock', { season: season.id, purse: Math.min(DEAREST, farm.gold), seed, seeds: farm.seeds, basket, worth: worth(farm) })
    tell('words', { advice: mode === 'playing' ? advice() : null, tip: tipOf(), undo: Boolean(was) && fresh, winter: season.id === 'winter' && !asleep })
  }

  /* ── What one does ───────────────────────────────── */
  const rang = {}
  const ring = (name, gap, play) => { if (!awake) return; const now = performance.now(); if (now - (rang[name] ?? -999) > gap) { rang[name] = now; play() } }
  const heard = {
    hoe: () => { sfx.noise({ dur: 0.12, gain: 0.13, filterFreq: 900, sweep: -640 }); sfx.beep({ freq: 120, type: 'sine', dur: 0.1, gain: 0.12, sweep: -50 }) },
    water: () => { sfx.noise({ dur: 0.34, gain: 0.06, filterFreq: 1500, sweep: 900, filter: 'bandpass', filterQ: 1.2 }); [0.05, 0.12, 0.2].forEach((delay, i) => sfx.beep({ freq: 760 + i * 180, type: 'sine', dur: 0.05, gain: 0.02, sweep: 240, delay })) },
    plant: () => [0, 0.06, 0.12].forEach((delay, i) => sfx.beep({ freq: 330 + i * 60, type: 'sine', dur: 0.05, gain: 0.07, sweep: -90, delay })),
    harvest: (n) => { sfx.climb(n); sfx.noise({ dur: 0.05, gain: 0.07, filterFreq: 2400, sweep: -1400 }) },
    clear: () => { sfx.noise({ dur: 0.16, gain: 0.11, filterFreq: 700, sweep: -420 }) },
    land: () => sfx.beep({ freq: 170, type: 'sine', dur: 0.07, gain: 0.08, sweep: -60 }),
  }
  const middle = (i, v = 0.6) => place(plan, (i % COLS) + 0.5, Math.floor(i / COLS) + v)
  const CLODS = ['#a87443', '#6d4527', '#c18f5a']
  const act = (i, first) => {
    if (mode !== 'playing' || asleep) return false
    const season = seasonOf(farm.hour), bed = farm.tiles[i], [x, y, s] = middle(i)
    let does
    if (seed === 'clear') { if (!clear(farm, i)) return false; does = 'clear' } else {
      const next = work(farm, i, seed)
      does = next.does
      if (!does) { if (first && next.why !== 'grows') { sfx.beep({ freq: 170, type: 'triangle', dur: 0.12, gain: 0.05, sweep: -40 }) } show(true); return false }
      if (next.cost) feel.say(x, y - 44 * s, `−${next.cost}`, { color: '#ffd65a', size: 17 })
    }
    fresh = false; was = null; touched += 1
    acted = t
    hands.push({ does, i, at: t })
    if (does === 'harvest') {
      run = t - ranAt < 1.6 ? run + 1 : 0; ranAt = t
      const many = 3, id = bed.seedId
      for (let n = 0; n < many; n++) flying.push({ id, x: x + (n - 1) * 22 * s, y: y - TALL[id] * 0.5 * s, at: t + n * 0.05, last: n === many - 1 })
      feel.sparks(x, y - 26 * s, { color: ['#ffe9a0', '#ffd65a', '#fff6d8'], n: 14, speed: 2.6, size: 2.6, fall: 0.05 })
    } else if (does === 'hoe' || does === 'clear') feel.sparks(x, y, { color: season.id === 'winter' ? ['#fff', '#cddcea', '#a87443'] : CLODS, n: 12, speed: 2.4, size: 3.6 * s, fall: 0.13, dir: -1.57, wide: 2.2 })
    else if (does === 'plant') { grown[i] = t; feel.sparks(x, y - 6, { color: ['#e8cf9a', '#c9a05c'], n: 7, speed: 1.4, size: 2.4, fall: 0.1, dir: -1.57, wide: 2 }) }
    heard[does](run)
    sfx.buzz(does === 'harvest' ? 10 : 5)
    show(true)
    return true
  }
  const tellNews = (text) => { news = { text, until: t + 9 } }
  const rise = () => {
    const name = newName(farm)
    if (!name) return
    const [x, y] = [(view.left + view.right) / 2, (view.top + view.bottom) / 2 - 40], last = farm.rank === NAMES.length - 1
    tellNews(last ? 'An estate. You have made it, there is nothing larger' : `${NAMES[farm.rank][0].toLocaleString()} gold: ${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()} now`)
    feel.say(x, y, name, { color: '#fff3c4', size: 40, life: 150 })
    feel.sparks(x, y, { color: ['#ffd65a', '#f2766b', '#8fd07a', '#ffffff'], n: last ? 90 : 50, speed: 4.6, size: 3, fall: 0.05, life: 70 })
    ;[523, 659, 784, 1047, ...(last ? [1319, 1568] : [])].forEach((freq, i) => sfx.beep({ freq, type: 'triangle', dur: 0.4, gain: 0.07, delay: 0.3 + i * 0.12 }))
  }
  const goSell = () => {
    if (mode !== 'playing') return
    const by = { ...farm.inventory }, gold = sell(farm)
    if (!gold) return
    farm.year = farm.year?.n === yearOf(farm.hour) ? farm.year : { n: yearOf(farm.hour), gold: 0, by: {} }
    farm.year.gold += gold
    for (const id in by) farm.year.by[id] = (farm.year.by[id] || 0) + by[id] * CROPS[id].sell
    const x = truck.at === 'home' ? truck.x - 50 : home() - 50
    feel.say(x, LANE - 34, `+${gold}`, { color: '#ffd65a', size: 27, life: 80 })
    feel.sparks(x, LANE - 24, { color: ['#ffd65a', '#fff0b4', '#e5a528'], n: Math.min(40, 12 + gold / 8), speed: 3.6, size: 3.4, fall: 0.12, dir: -1.57, wide: 1.9 })
    feel.knock(0.6)
    ;[0, 0.07, 0.14, 0.21].slice(0, gold > 60 ? 4 : 2).forEach((delay, i) => sfx.beep({ freq: [988, 1175, 1319, 1568][i], type: 'triangle', dur: 0.14, gain: 0.06, delay }))
    if (truck.at === 'home') { truck.at = 'out'; truck.v = 0; for (let i = 0; i < 9; i++) sfx.beep({ freq: 74 + i * 3, type: 'sawtooth', dur: 0.05, gain: 0.05, delay: 0.1 + i * (0.12 - i * 0.006) }) } else load = []
    flying = []
    rise(); keep(); show(true)
  }
  const pick = (id) => { awake = true; seed = id; sfx.tick(); show(true) }
  const sleep = () => { if (seasonOf(farm.hour).id === 'winter' && mode === 'playing') { asleep = true; aim = null; show(true) } }

  /* ── Time ────────────────────────────────────────── */
  const anHour = () => {
    const before = farm.tiles, from = seasonOf(farm.hour), wet = farm.weather
    const day = hourPasses(farm, host.current.cfg), to = seasonOf(farm.hour)
    farm.tiles.forEach((b, i) => {
      if (b.kind !== 'planted' || b.stage === before[i].stage) return
      grown[i] = t + luck(i, farm.hour) * 0.25
      if (b.stage === 3) { const [x, y, s] = middle(i); feel.sparks(x, y - TALL[b.seedId] * 0.6 * s, { color: ['#fff6cf', '#ffe07a'], n: 8, speed: 1.6, size: 2.2, fall: 0.01, life: 44 }); ring('ripe', 160, () => [1047, 1319].forEach((freq, k) => sfx.beep({ freq, type: 'sine', dur: 0.14, gain: 0.025, delay: k * 0.07 }))) }
    })
    const given = gift(farm, host.current.cfg.cropCount)
    if (given) { seed = given; tellNews(`A neighbour brings you ${GIFT} ${CROPS[given].name.toLowerCase()} seeds`); ring('gift', 0, () => [659, 880].forEach((freq, i) => sfx.beep({ freq, type: 'triangle', dur: 0.2, gain: 0.05, delay: i * 0.1 }))) }
    if (!day) return
    if (wet === 'rain' && farm.weather === 'sun' && to.id !== 'winter') bow = t
    if (to === from) return
    if (!calm.matches) { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); fade = { c, at: t } }
    for (const key of [...beds.keys()]) if (!key.startsWith(to.id)) beds.delete(key)
    const now = CROP_IDS.filter((id) => offered(id) && grows(id)).map((id) => CROPS[id].many)
    let text = `${to.name}. Sow ${listed(now)}`
    if (to.id === 'winter') { const y = farm.year, top = y && Object.entries(y.by).sort((a, b) => b[1] - a[1])[0]; text = y?.n === yearOf(farm.hour) ? `Winter. The year brought ${y.gold.toLocaleString()} gold, most of it with ${CROPS[top[0]].many}` : 'Winter. Nothing grows until spring' }
    if (to.id === 'spring') asleep = false
    news = { text, until: t + 9 }
    ring('season', 0, () => [523, 659, 784].forEach((freq, i) => sfx.beep({ freq, type: 'triangle', dur: 0.3, gain: 0.05, delay: i * 0.12 })))
    if (seed !== 'clear' && !grows(seed)) seed = CROP_IDS.filter((id) => offered(id) && grows(id)).sort((a, b) => (farm.seeds[b] > 0) - (farm.seeds[a] > 0))[0] ?? seed
    if (!fresh) keep()
  }
  const walk = () => {
    if (!aim) { aim = { i: 14, keys: true }; walked = t; show(true); return }
    const dc = (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0), dr = (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0)
    const c = Math.max(0, Math.min(COLS - 1, (aim.i % COLS) + dc)), r = Math.max(0, Math.min(ROWS - 1, Math.floor(aim.i / COLS) + dr)), i = r * COLS + c
    walked = t
    if (i === aim.i) return
    aim = { i, keys: true }
    if (held.Enter || held[' ']) act(i); else sfx.tick()
    show(true)
  }
  const live = (dt) => {
    wind += dt * (farm.weather === 'sun' ? 1 : 1.5)
    dull += (DULL[farm.weather] - dull) * Math.min(1, dt * 1.6)
    hands = hands.filter((h) => t - h.at < 0.55)
    for (const f of flying) if (!f.down && t - f.at > 0.62) { f.down = true; if (truck.at !== 'out') load.push(f.id); if (f.last) { truck.bump = t; heard.land() } }
    flying = flying.filter((f) => !f.down)
    // The load is what the basket holds, three to a bed, as long as there is room.
    if (truck.at === 'out') { truck.v = Math.min(330, truck.v + 190 * dt); truck.x += truck.v * dt; truck.roll += (truck.v * dt) / 11; if (truck.x > view.right + 120) { truck.at = 'back'; truck.x = view.left - 60; load = basket() } } else if (truck.at === 'back') { const left = home() - truck.x; truck.v = Math.max(26, Math.min(300, left * 2.2)); truck.x += truck.v * dt; truck.roll += (truck.v * dt) / 11; if (left < 1) { truck.at = 'home'; truck.x = home() } }
    if (calm.matches && truck.at !== 'home') { truck.at = 'home'; truck.x = home(); load = basket() }
    if (!calm.matches) for (const h of hens) {
      h.wait -= dt
      if (h.to) { const dx = h.to[0] - h.x, dy = h.to[1] - h.y, far = Math.hypot(dx, dy); if (far < 1.5) { h.to = null; h.wait = 1 + Math.random() * 3 } else { h.x += (dx / far) * 17 * dt; h.y += (dy / far) * 17 * dt; h.step += dt * 13; h.dir = Math.sign(dx) || 1 } h.peck *= 0.8 } else if (h.wait < 0) { const [x, y, w, d] = yard(); h.to = [x + Math.random() * w, y + Math.random() * d] } else h.peck = Math.max(0, Math.sin(h.wait * 9)) * (h.wait % 2 > 0.8 ? 1 : 0)
    }
    gulls.at -= dt; if (gulls.at < -24) gulls = { at: 9 + Math.random() * 16, y: Math.random() }
    tune -= dt
    if (tune < 0 && awake) {
      const night = lightOf(clock(), 'sun').night
      if (farm.weather === 'rain' && seasonOf(farm.hour).id !== 'winter') { tune = 0.85; sfx.noise({ dur: 1.5, gain: 0.012, filterFreq: 1900, filterQ: 0.4 }) } else if (night > 0.6) { tune = 2.6 + Math.random() * 2; for (let i = 0; i < 3; i++) sfx.beep({ freq: 3900, type: 'sine', dur: 0.03, gain: 0.006, delay: i * 0.07 }) } else { tune = 4 + Math.random() * 6; const f = 1900 + Math.random() * 900; for (let i = 0; i < 2 + Math.random() * 3; i++) sfx.beep({ freq: f + i * 130, type: 'sine', dur: 0.07, gain: 0.009, sweep: 420, delay: i * 0.12 }) }
    }
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const n = Math.min(4, feel.steps(steps(now)))
    if (n > 0 && mode === 'playing') {
      const dt = n / 60, long = host.current.cfg.dayLength / DAY_HOURS
      t += dt
      part += dt * (asleep ? SLEEP : 1)
      while (part >= long) { part -= long; anHour() }
      if (Object.keys(held).some((k) => /^Arrow/.test(k) && held[k]) && t - walked > 0.17) walk()
      if (aim && (held.Enter || held[' '] || press) && t - acted > AGAIN && t - (press?.on ?? 0) > AGAIN) { acted = t; act(aim.i) }
      live(dt)
      if (aim?.until && t > aim.until) aim = null
      if (dayOf(farm.hour) >= 4 || asleep) prepare()
      else soon()
      if (touched && t - saved > 0.6) { touched = 0; keep() } else if (t - saved > 5) keep()
    }
    draw()
    show()
  }
  const clock = () => (calm.matches ? 0.26 : ((farm.hour % DAY_HOURS) + Math.min(1, part / (host.current.cfg.dayLength / DAY_HOURS))) / DAY_HOURS)

  /* ── The picture ─────────────────────────────────── */
  const at = (x, y, k, paint) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); paint(ctx); ctx.restore() }
  const clouds = () => {
    const many = 2 + Math.round(dull * 6)
    for (let n = 0; n < many; n++) {
      const k = 0.5 + luck(n, 3) * 0.7, span = view.w + 260, x = view.left - 130 + ((luck(n, 1) * span + (calm.matches ? 0 : wind) * (3 + k * 5)) % span), y = view.top + (HORIZON - view.top) * (0.12 + luck(n, 2) * 0.5)
      ctx.globalAlpha = n < 2 ? 0.9 : Math.min(1, Math.max(0, dull * 6 - n + 2.5)) * 0.92
      at(x, y, k, (g) => art.put(g, 0, 0, `cloud-${n % 3}`, 150, 74, [75, 42], (q) => drawCloud(q, n % 3)))
    }
    ctx.globalAlpha = 1
  }
  const inTrailer = (g) => { // the last of the harvest lies on top
    const list = load.slice(-22)
    list.forEach((id, n) => { const row = Math.floor(n / 8), k = 0.62; art.put(g, -74 + ((n % 8) + (row % 2) * 0.5) * 6.2 + luck(n, 4) * 2, -25 - row * 5.4 + luck(n, 5) * 2, `load-${id}`, 30 * k, 30 * k, [15 * k, 15 * k], (q) => { q.scale(k, k); drawFruit(q, id) }) })
  }
  const rows = new Map()
  const rowPicture = (id, stage, k, odd, snow) => {
    const key = `${id}-${stage}-${k}-${odd}${snow}`
    let p = rows.get(key)
    if (p) return p
    const tall = TALL[id], up = stage < 2 ? 26 : tall + 12, fine = scale * 1.1 // the front row is larger than 1
    p = { c: document.createElement('canvas'), up }
    p.c.width = Math.ceil(116 * fine); p.c.height = Math.ceil((up + 14) * fine)
    const g = p.c.getContext('2d'); g.setTransform(p.c.width / 116, 0, 0, p.c.height / (up + 14), p.c.width / 2, (up * p.c.height) / (up + 14))
    drawRow(g, id, stage, k + odd * 3)
    if (snow) { const l = g.createLinearGradient(0, -tall, 0, 0); l.addColorStop(0, 'rgba(255,255,255,0.85)'); l.addColorStop(0.7, 'rgba(240,247,255,0.12)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = l; g.fillRect(-60, -tall - 12, 120, tall + 30) }
    rows.set(key, p)
    return p
  }
  // Standing still the tractor is one picture, driving it is drawn.
  const drawing = () => {
    if (truck.at !== 'home') { drawTractor(ctx, truck.roll, inTrailer); return }
    const key = `tractor-${load.slice(-22).join()}`
    if (key !== parked.key) { parked.key = key; const c = parked.c ??= document.createElement('canvas'); c.width = Math.ceil(190 * scale); c.height = Math.ceil(90 * scale); const g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, 110 * scale, 72 * scale); drawTractor(g, 0.4, inTrailer) }
    ctx.drawImage(parked.c, -110, -72, 190, 90)
  }
  const hen = (c) => {
    const walk = c.to ? Math.floor(((c.step % 6.283) / 6.283) * 8) : 0, peck = Math.round(c.peck * 4)
    art.put(ctx, 0, 0, `hen-${c.color}-${walk}-${peck}`, 30, 26, [13, 21], (g) => drawHen(g, c.color, (walk / 8) * 6.283, peck / 4))
  }
  const plants = (r, snow) => {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, b = farm.tiles[i]
      if (b.kind !== 'planted') continue
      const id = b.seedId, n = ROWS_OF[id], age = t - grown[i], pop = age < 0 ? 0.92 : calm.matches ? 1 : 0.75 + 0.25 * spring(age / 0.5), tall = TALL[id]
      const sway = calm.matches ? 0 : (Math.sin(wind * 1.7 + c * 0.7 + r * 1.1) * 0.022 + Math.sin(wind * 0.6 - c * 0.35) * 0.03) * (b.stage < 2 ? 0.5 : 1) * (id === 'pumpkin' ? 0.25 : 1)
      const droop = b.wetness > 0 || snow ? 1 : 0.93
      if (b.stage === 3) { const [x, y, s] = middle(i, 0.62); glow(ctx, x, y - tall * 0.35 * s, 62 * s, '#ffe08a', 0.32 + (calm.matches ? 0 : Math.sin(t * 2.4 + i) * 0.1)) }
      for (let k = 0; k < n; k++) {
        const [x, y, s] = place(plan, c + 0.5, r + (n === 1 ? 0.7 : 0.4 + (k * 0.5) / (n - 1)))
        ctx.save()
        ctx.transform(s, 0, -sway * s, s * pop * droop, x, y)
        const p = rowPicture(id, b.stage, k, i % 2, snow)
        ctx.drawImage(p.c, -58, -p.up, 116, p.up + 14)
        ctx.restore()
      }
    }
  }
  const signs = () => {
    farm.tiles.forEach((b, i) => {
      if (b.kind !== 'planted') return
      const [x, y, s] = middle(i, 0.6)
      if (b.stage === 3) { // a glint that wanders over ripe plants
        if (calm.matches) return
        const u = (t * 0.55 + luck(i, 3)) % 1, n = Math.floor(t * 0.55 + luck(i, 3)), a = Math.sin(Math.min(1, u * 2.6) * Math.PI) * 4.6 * s
        if (u < 0.385) { const gx = x + (luck(i + n, 6) - 0.5) * 60 * s, gy = y - (0.25 + luck(i + n, 7) * 0.6) * TALL[b.seedId] * s; ctx.fillStyle = '#fffbe2'; ctx.beginPath(); for (let k = 0; k < 8; k++) { const d = k % 2 ? a * 0.22 : a * 1.5, w = (k / 8) * 6.283; ctx.lineTo(gx + Math.cos(w) * d, gy + Math.sin(w) * d) } ctx.fill() }
      } else if (!(b.wetness > 0) && seasonOf(farm.hour).id !== 'winter') {
        const r = Math.max(11 * s, 9 * view.dot), h = y - Math.min(TALL[b.seedId], b.stage < 2 ? 14 : 60) * s - r - (calm.matches ? 0 : Math.abs(Math.sin(t * 3.2 + i)) * 3.4)
        art.put(ctx, x, h, `thirst-${Math.round(r * 4)}`, r * 2.8, r * 2.8, [r * 1.4, r * 1.4], (g) => { g.scale(r / 10, r / 10); g.fillStyle = 'rgba(20,30,50,0.35)'; g.beginPath(); g.arc(0, 1.4, 10, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); const l = g.createLinearGradient(-4, -6, 4, 6); l.addColorStop(0, '#7fd0f4'); l.addColorStop(1, '#1f78b8'); g.fillStyle = l; g.beginPath(); g.moveTo(0, -7.4); g.bezierCurveTo(2.6, -3, 5.2, -0.6, 5.2, 2.2); g.arc(0, 2.2, 5.2, 0, Math.PI); g.bezierCurveTo(-5.2, -0.6, -2.6, -3, 0, -7.4); g.fill() })
      }
    })
  }
  const tool = (id, x, y, k, turn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(k, k); art.put(ctx, 0, 0, `tool-${id}`, 56, 56, [28, 41], (g) => drawTool(g, id)); ctx.restore() }
  const working = () => {
    for (const { does, i, at: from } of hands) {
      const u = (t - from) / 0.5, [x, y, s] = middle(i), out = u > 0.75 ? (1 - u) * 4 : 1
      if (u > 1) continue
      ctx.globalAlpha = Math.max(0, out)
      if (does === 'water') {
        tool('water', x + 26 * s, y - 34 * s, s * 1.25, -0.5 * Math.sin(Math.min(1, u * 1.6) * 1.57))
        ctx.strokeStyle = 'rgba(190,232,255,0.9)'; ctx.lineWidth = 1.5 * s; ctx.lineCap = 'round'; ctx.beginPath()
        if (!calm.matches) for (let n = 0; n < 16; n++) { const f = (u * 2.6 + luck(n, 2)) % 1, dx = -8 - luck(n, 3) * 40; ctx.moveTo(x + dx * s, y + (-46 + f * 44) * s); ctx.lineTo(x + (dx - 1.5) * s, y + (-40 + f * 44) * s) }
        ctx.stroke()
      } else if (does === 'hoe' || does === 'clear') { const swing = calm.matches ? 0 : Math.sin(Math.min(1, u * 2.2) * Math.PI); tool(does, x + 8 * s, y + (4 - swing * 26) * s, s * 1.35, swing * (does === 'hoe' ? 0.9 : 0.3)) } else if (does === 'plant') tool('plant', x + 12 * s, y - (34 - u * 6) * s, s * 1.2, -1.9 * Math.min(1, u * 3))
      ctx.globalAlpha = 1
    }
    for (const f of flying) {
      const u = Math.max(0, Math.min(1, (t - f.at) / 0.62)), to = [(truck.at === 'home' ? truck.x : home()) - 54, LANE - 24], e = u * u * (3 - 2 * u), x = f.x + (to[0] - f.x) * e, y = f.y + (to[1] - f.y) * e - Math.sin(u * Math.PI) * 74
      if (calm.matches) continue
      at(x, y, 1.5 - u * 0.75, (g) => { g.rotate(u * 5); art.put(g, 0, 0, `fly-${f.id}`, 30, 30, [15, 15], (q) => drawFruit(q, f.id)) })
    }
  }
  const aimed = () => {
    if (!aim || asleep) return
    const c = aim.i % COLS, r = Math.floor(aim.i / COLS), next = seed === 'clear' ? { does: farm.tiles[aim.i].kind === 'grass' ? null : 'clear' } : nextFor(farm, aim.i, seed), corner = [[0.03, 0.03], [0.97, 0.03], [0.97, 0.97], [0.03, 0.97]].map(([u, v]) => place(plan, c + u, r + v))
    const color = next.does === 'clear' ? '#ffb199' : next.does ? '#fff7d6' : next.why === 'grows' ? 'rgba(255,255,255,0.6)' : '#ffab97'
    for (const [w, k] of [[6, 'rgba(24,18,10,0.4)'], [3, color]]) { ctx.strokeStyle = k; ctx.lineWidth = Math.max(w, w * view.dot * 0.8); ctx.lineJoin = 'round'; ctx.beginPath(); corner.forEach(([x, y], n) => { const [px, py] = corner[(n + 3) % 4], [nx, ny] = corner[(n + 1) % 4]; ctx.moveTo(x + (px - x) * 0.24, y + (py - y) * 0.24); ctx.lineTo(x, y); ctx.lineTo(x + (nx - x) * 0.24, y + (ny - y) * 0.24) }); ctx.stroke() }
    if (!next.does || hands.some((h) => h.i === aim.i) || press) return
    const [x, y, s] = middle(aim.i, 0.42), b = farm.tiles[aim.i], up = b.kind === 'planted' ? Math.min(46, TALL[b.seedId]) * (b.stage < 2 ? 0.3 : 0.8) : 0
    ctx.globalAlpha = 0.96
    tool(next.does, x + 14 * s, y - (up + 8 - (calm.matches ? 0 : Math.sin(t * 3.4) * 2.4)) * s, s * 1.15, 0)
    if (next.does === 'plant') at(x - 15 * s, y - 16 * s, 0.95 * s, (g) => art.put(g, 0, 0, `fly-${seed}`, 30, 30, [15, 15], (q) => drawFruit(q, seed)))
    ctx.globalAlpha = 1
  }
  const falling = (snow) => {
    const much = Math.max(0, (dull - 0.55) / 0.3)
    if (farm.weather !== 'rain' && much < 0.05) return
    const w = view.w, h = view.h, many = Math.round(150 * Math.min(1, much)), run = calm.matches ? 0 : t
    ctx.lineCap = 'round'
    if (snow) { ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); for (let n = 0; n < many; n++) { const k = 0.5 + luck(n, 3), x = view.left + ((luck(n, 1) * w + Math.sin(run + n) * 14 + run * 12) % w), y = view.top + ((luck(n, 2) * h + run * 60 * k) % h); ctx.moveTo(x + k * 2.2, y); ctx.arc(x, y, k * 2.2, 0, 7) } ctx.fill(); return }
    ctx.strokeStyle = 'rgba(214,236,250,0.5)'; ctx.lineWidth = 1.3; ctx.beginPath()
    for (let n = 0; n < many; n++) { const k = 0.7 + luck(n, 3) * 0.6, y = view.top + ((luck(n, 2) * (h + 30) + run * 720 * k) % (h + 30)) - 15, x = view.left + ((luck(n, 1) * (w + 60) - (y - view.top) * 0.16 + w + 60) % (w + 60)) - 10; ctx.moveTo(x, y); ctx.lineTo(x - 2.7 * k, y + 17 * k) }
    ctx.stroke()
    ctx.strokeStyle = 'rgba(226,244,255,0.5)'; ctx.lineWidth = 0.9; ctx.beginPath()
    if (!calm.matches) for (let n = 0; n < many / 3; n++) { const beat = t * 2.6 + luck(n, 5), u = beat % 1, i = Math.floor(beat), x = view.left + luck(n + i * 7, 8) * w, y = LANE - 10 + luck(n + i * 3, 9) * (view.bottom - LANE); ctx.moveTo(x + 1 + u * 7, y); ctx.ellipse(x, y, 1 + u * 7, 0.5 + u * 2.6, 0, 0, 7) }
    ctx.stroke()
  }
  const lamps = (light) => {
    if (light.night < 0.05) return
    ctx.globalCompositeOperation = 'lighter'
    const n = light.night, [bx, by, bs] = spots.barn
    glow(ctx, bx - 10 * bs, by - 26 * bs, 74 * bs, '#ffb45c', n * 0.62); glow(ctx, bx - 10 * bs, by - 28 * bs, 13 * bs, '#fff0c4', n)
    glow(ctx, bx - 4 * bs, by + 14, 90 * bs, '#ff9f4a', n * 0.3)
    if (spots.house) { const [hx, hy, hs] = spots.house; for (const dx of [-13.5, 11.5]) { glow(ctx, hx + dx * hs, hy - 13 * hs, 24 * hs, '#ffc06a', n * 0.8); ctx.fillStyle = `rgba(255,222,140,${n})`; ctx.fillRect(hx + (dx - 3.4) * hs, hy - 17 * hs, 6.8 * hs, 7.8 * hs) } }
    glow(ctx, spots.mill[0], spots.mill[1] - 30 * spots.mill[2], 22, '#ffc06a', n * 0.8)
    if (truck.at !== 'home') { glow(ctx, truck.x + 34, LANE - 14, 26, '#fff0c4', n); glow(ctx, truck.x + 86, LANE - 2, 66, '#ffe0a0', n * 0.55) }
    if (/spring|summer/.test(seasonOf(farm.hour).id) && !calm.matches) for (let k = 0; k < 22; k++) { const x = view.left + ((luck(k, 1) * view.w + Math.sin(t * 0.4 + k) * 40) % view.w), y = LANE + 20 + luck(k, 2) * (view.bottom - LANE - 30) + Math.sin(t * 0.7 + k * 2) * 12; glow(ctx, x, y, 9, '#e9ff9a', n * Math.max(0, Math.sin(t * 1.6 + k * 1.7)) * (1 - dull)) }
    ctx.globalCompositeOperation = 'source-over'
  }
  const flits = (night) => { // butterflies, where it is warm
    if (calm.matches || dull > 0.7 || night > 0.4 || !/spring|summer/.test(seasonOf(farm.hour).id)) return
    for (let n = 0; n < 4; n++) {
      const a = t * 0.23 + n * 2.1, x = MIDX + Math.sin(a * 1.3 + n) * (250 + n * 40), y = 330 + Math.cos(a * 1.7 + n * 3) * 130 + Math.sin(t * 5 + n) * 5, open = Math.abs(Math.sin(t * 11 + n))
      ctx.fillStyle = ['#ffd65a', '#ff9d7a', '#fff6e8', '#a9b8ff'][n]
      ctx.beginPath(); ctx.ellipse(x - 3.4 * open, y - 1.6, 3.6 * open + 0.5, 4.4, -0.4, 0, 7); ctx.ellipse(x + 3.4 * open, y - 1.6, 3.6 * open + 0.5, 4.4, 0.4, 0, 7); ctx.fill()
      ctx.fillStyle = '#3a2a2a'; ctx.fillRect(x - 0.6, y - 4, 1.2, 6.4)
    }
  }
  const MIDX = 500
  function draw() {
    if (!farm) return
    const season = seasonOf(farm.hour).id, snow = season === 'winter', light = lightOf(clock(), farm.weather, dull)
    if (land?.season !== season) { land = ahead?.season === season ? ahead : sheet(season); finish(land); ahead = null }
    ctx.imageSmoothingQuality = 'high'
    feel.before(ctx, view)
    const sun = paintSky(ctx, view, light), [sx, sy] = sun
    if (t - bow < 14 && dull < 0.5) { const a = Math.min(1, (t - bow) / 3, (14 - t + bow) / 4) * 0.42 * (1 - light.night); ['#f2685c', '#f7a24a', '#ffe066', '#8fd06a', '#5fb4e4', '#9a7ad6'].forEach((c, n) => { ctx.globalAlpha = Math.max(0, a); ctx.strokeStyle = c; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.arc(330, 170, 190 - n * 4, Math.PI * 1.02, Math.PI * 1.9); ctx.stroke() }); ctx.globalAlpha = 1 }
    clouds()
    if (gulls.at < 0 && !calm.matches && dull < 0.7) for (let n = 0; n < 5; n++) at(view.left - 40 - gulls.at * 52 - Math.abs(n - 2) * 15 + n * 4, 30 + gulls.y * 40 + n * 8, 0.7, (g) => drawGull(g, t * 9 + n))
    ctx.drawImage(laid(season), view.left, view.top, view.w, view.h)
    if (!calm.matches && light.night < 0.7) for (let n = 0; n < 3; n++) { const span = view.w + 500, x = view.left - 250 + ((wind * (13 + n * 4) + n * span * 0.37) % span); ctx.globalAlpha = 0.13 * (1 - light.night); at(x, 240 + n * 130, 1, (g) => art.put(g, 0, 0, 'shade', 360, 130, [180, 65], (q) => { q.scale(1, 0.36); const l = q.createRadialGradient(0, 0, 20, 0, 0, 178); l.addColorStop(0, '#16301c'); l.addColorStop(1, 'rgba(22,48,28,0)'); q.fillStyle = l; q.fillRect(-180, -180, 360, 360) })); ctx.globalAlpha = 1 }
    at(spots.mill[0], spots.mill[1], 1, (g) => drawSails(g, calm.matches ? 0.5 : wind * 0.55, spots.mill[2]))
    if (spots.house && !calm.matches) for (let n = 0; n < 5; n++) { const [hx, hy, hs] = spots.house, u = (t * 0.16 + n / 5) % 1; ctx.fillStyle = `rgba(240,240,246,${(1 - u) * 0.4})`; ctx.beginPath(); ctx.arc(hx - 2 * hs + u * u * 34, hy - 53 * hs - u * 34, 2 + u * 7, 0, 7); ctx.fill() }
    if (spots.pond && !snow) for (let n = 0; n < 2; n++) { const a = (calm.matches ? 1 : t * (0.13 + n * 0.05)) + n * 2.6, dir = Math.cos(a + 1.57) > 0 ? 1 : -1; ctx.save(); ctx.translate(POND[0] + Math.cos(a) * POND[2] * 0.6, POND[1] + Math.sin(a) * POND[3] * 0.45); ctx.scale(dir * 0.95, 0.95); const bob = calm.matches ? 0 : Math.round(Math.sin(t * 2 + n) * 2) / 4; art.put(ctx, 0, 0, `duck${bob}`, 24, 20, [11, 14], (g) => drawDuck(g, bob)); ctx.restore() }
    const jump = truck.at === 'home' ? Math.max(0, 1 - (t - (truck.bump ?? -9)) / 0.25) * 2.4 : Math.sin(t * 34) * 0.5
    ctx.save(); ctx.translate(truck.x, LANE + 7 + (calm.matches ? 0 : jump)); drawing(); ctx.restore()
    if (truck.at !== 'home' && !calm.matches) for (let n = 0; n < 6; n++) { const u = (t * 1.6 + n / 6) % 1; ctx.fillStyle = `rgba(90,86,96,${(1 - u) * 0.35})`; ctx.beginPath(); ctx.arc(truck.x + 22 - u * 40, LANE - 32 - u * 24, 2 + u * 8, 0, 7); ctx.fill() }
    const h = [...hens].sort((a, b) => a.y - b.y)
    for (let r = 0; r < ROWS; r++) plants(r, snow)
    if (plan.kind === 'tall' || spots.wide) for (const c of h) { ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.dir * 1.25, 1.25); hen(c); ctx.restore() }
    flits(light.night)
    working()
    // The light of the hour over all of it, and the low sun as a warm haze.
    const [lr, lg, lb] = light.land
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${lr | 0},${lg | 0},${lb | 0})`; ctx.fillRect(view.left - 20, view.top - 20, view.w + 40, view.h + 40)
    ctx.globalCompositeOperation = 'source-over'
    const low = Math.max(0, 1 - Math.abs(light.t - 0.52) / 0.12) + Math.max(0, 1 - Math.abs(light.t - 0.02) / 0.06)
    if (low > 0.02 && dull < 0.8) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, sx, sy + 20, view.w * 0.62, '#ff9a44', low * 0.34 * (1 - dull)); ctx.globalCompositeOperation = 'source-over' }
    paintNight(ctx, view, light, sun)
    lamps(light)
    falling(snow)
    signs()
    aimed()
    feel.after(ctx)
    if (asleep) { ctx.fillStyle = 'rgba(10,16,44,0.3)'; ctx.fillRect(view.left, view.top, view.w, view.h); if (!calm.matches) for (let n = 0; n < 3; n++) { const u = (t * 0.4 + n / 3) % 1; ctx.globalAlpha = Math.sin(u * Math.PI); say(ctx, 'z', (spots.house ?? spots.barn)[0] + 20 + u * 26, 96 - u * 44, '#fff', 12 + u * 12, 800); ctx.globalAlpha = 1 } }
    if (fade) { const u = (t - fade.at) / 1.6; if (u >= 1) fade = null; else { ctx.globalAlpha = 1 - u; ctx.drawImage(fade.c, view.left, view.top, view.w, view.h); ctx.globalAlpha = 1 } }
  }

  /* ── Hands ───────────────────────────────────────── */
  const onDown = (e) => {
    awake = true
    if (e.button || press || mode !== 'playing') return
    const i = bedAt(plan, ...view.at(e))
    if (i < 0) return
    const touch = e.pointerType !== 'mouse'
    press = { id: e.pointerId, touch, on: t }
    canvas.setPointerCapture?.(e.pointerId)
    aim = { i, touch }
    act(i, true)
    show(true)
  }
  const onMove = (e) => {
    if (press ? press.id !== e.pointerId : e.pointerType !== 'mouse') return
    const i = bedAt(plan, ...view.at(e))
    if (i === aim?.i) return
    if (press) { if (i < 0) return; aim = { i, touch: press.touch }; press.on = t; act(i) } else aim = i < 0 ? null : { i }
    show(true)
  }
  const onUp = (e) => { if (press?.id !== e.pointerId) return; if (press.touch && aim) aim.until = t + 1.8; press = null; show(true) }
  const onLeave = (e) => { if (e.pointerType === 'mouse' && !press && !aim?.keys) { aim = null; show(true) } }
  const typing = (e) => e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target.closest?.('[role="slider"]') || document.querySelector('[role="dialog"]')
  const onKey = (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (e.type === 'keyup') { held[key] = false; return }
    if (typing(e)) return
    awake = true
    const onButton = e.target.closest?.('button')
    if (/^Arrow/.test(key) || (key === ' ' && !onButton)) e.preventDefault()
    if (e.repeat || (onButton && (key === 'Enter' || key === ' ')) || mode !== 'playing') return
    held[key] = true
    if (/^Arrow/.test(key)) walk()
    else if (key === 'Enter' || key === ' ') { if (!aim) walk(); else { aim.keys = true; aim.until = 0; act(aim.i, true) } } else if (key === 'Escape') { aim = null; show(true) } else if (key === 's') goSell()
    else if (key === 'x' || key === '0') pick(seed === 'clear' ? CROP_IDS.find((id) => offered(id) && grows(id)) ?? 'tomato' : 'clear')
    else if (key >= '1' && key <= '7') { const id = CROP_IDS.filter(offered)[key - 1]; if (id) pick(id) }
  }
  const hidden = () => { held = {}; if (document.hidden) { keep(); if (mode === 'playing') setMode('paused') } }
  const ears = [[window, 'keydown', onKey], [window, 'keyup', onKey], [window, 'blur', () => { held = {} }], [document, 'visibilitychange', hidden], [window, 'pagehide', keep], [canvas, 'pointerdown', onDown], [canvas, 'pointermove', onMove], [canvas, 'pointerup', onUp], [canvas, 'pointercancel', onUp], [canvas, 'pointerleave', onLeave]]
  ears.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: what !== 'keydown' }))

  layout()
  const kept = read()
  fresh = !kept
  start(kept ?? newFarm(host.current.cfg.startFunds))
  truck.x = home()
  raf = requestAnimationFrame(frame)
  return {
    begin, back, enter, pick, sell: goSell, sleep,
    toggle: () => { if (mode === 'playing') { keep(); held = {}; setMode('paused') } else if (mode === 'paused') setMode('playing') },
    close() { keep(); cancelAnimationFrame(raf); view.stop(); ears.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}

// The canyon as one sees it: loop, picture, sound and hands around the rules.
//
//   const board = makeBoard(canvas, host)     host.current = { cfg, onMode, onShow }
//   onShow = { panel, dock, words, end }      each is called only when it has something new
//   begin()  toggle()  close()   train(type)  pick(building or null)
//   choose('peasants' | 'soldiers' | 'all')   first the idle peasants, then all of them
//
// modes: playing, paused, won, over
import { glow, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { album, oval } from '../tower-defense/solid'
import { drawBird, drawNode, drawWeed, hourOf, luck, paintGround, paintRow } from './canyon'
import { build, BUILDINGS, canBuild, COLS, newBattle, order, people, ROWS, step, TILE, train, UNITS, waiting, what, whyNot } from './engine'
import { drawFolk, FRAMES } from './folk'
import { drawFire, drawFlag, drawHouse, drawRuin, FLAGS, LAMPS } from './houses'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const { sin, cos, PI, min, max, floor, hypot, abs } = Math
const W = COLS * TILE, H = ROWS * TILE, TAU = PI * 2
const DAY = 170                                   // seconds from one morning to the next
export const NAMES = { peasant: 'Peasant', sword: 'Sword', archer: 'Archer', cavalry: 'Rider', townhall: 'Castle', farm: 'Farm', barracks: 'Barracks', tower: 'Tower' }
export const DOES = { peasant: 'Gathers gold and wood', sword: 'Beats riders', archer: 'Beats swords, shoots from afar', cavalry: 'Beats archers, fast', farm: 'Room for 6 more people', barracks: 'Trains soldiers', tower: 'Shoots at enemies nearby', townhall: 'Trains peasants' }
const TRAIN = ['peasant', 'sword', 'archer', 'cavalry'], RAISE = { b: 'farm', v: 'barracks', t: 'tower' }
const spring = (t) => { const u = max(0, min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 }
const lots = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const middle = (b) => { const n = BUILDINGS[b.type].tiles * TILE / 2; return [b.c * TILE + n, b.r * TILE + n] }
const halfOf = (b) => BUILDINGS[b.type].tiles * TILE / 2

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), art = album(), steps = fixedSteps(), shown = {}
  const mist = Object.assign(document.createElement('canvas'), { width: COLS + 2, height: ROWS + 2 }), veil = new Float32Array(COLS * ROWS)
  let s, mode = 'playing', raf = 0, t = 0, big = 1
  let chosen = new Set(), tool = null, aim = null, press = null, held = {}, fog = true
  let struck = null, looks = new Map(), fell = [], marks = [], places = null, warn = null, ending = 0, tally, last = {}
  const field = { w: W, h: H, cols: COLS, rows: ROWS, kind: (c, r) => s.map[r * COLS + c] }
  let view = null, slim = false, cam = 0, goal = null, floorOf = null, spoken = []

  // A stage that is not wide enough shows the map as high as the stage, and one looks along it.
  function layout() {
    const narrow = canvas.clientWidth < canvas.clientHeight * 1.3
    if (!view || narrow !== slim) { slim = narrow; view?.stop(); view = stageCanvas(canvas, W, H, { box: slim ? [0, -24, 10, H + 32] : [-8, -30, W + 16, H + 38], up: 0.6, redraw: () => { layout(); draw(); tellAll() } }) }
    const k = canvas.width / view.w
    canvas.dataset.k = k
    art.scale(k)
    floorOf = null
    big = max(1, min(1.5, view.dot * 0.9))      // on a small screen the people are a little larger
    if (slim) turnTo(cam)
  }
  const turnTo = (x) => { cam = max(-12, min(W + 12 - view.w, x)); view.left = cam; view.right = cam + view.w }
  // The camera goes to them when nobody of them is in the picture.
  const visit = (list) => { if (slim && list.length && !list.some((u) => u.x > cam + 20 && u.x < cam + view.w - 20)) goal = list.reduce((n, u) => n + u.x, 0) / list.length - view.w / 2 }
  const speak = (x, y, text, color, size = 17, life = 0.85) => { if (spoken.length < 14) spoken.push({ x, y, text, color, size, life, at: t }) }
  const write = (text, x, y, color, size) => { ctx.font = `800 ${textSize(ctx, size)}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(48,18,30,0.85)'; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y) }

  /* ── What is going on ────────────────────────────── */
  const mine = () => s.units.filter((u) => u.side === 'player')
  const soldiers = () => mine().filter((u) => u.type !== 'peasant')
  const idle = () => mine().filter((u) => u.type === 'peasant' && u.task === 'idle')
  const seenAt = (x, y) => s.seen[max(0, min(ROWS - 1, floor(y / TILE))) * COLS + max(0, min(COLS - 1, floor(x / TILE)))]
  const inSight = (x, y) => !fog || seenAt(x, y) === 2
  const known = (x, y) => !fog || seenAt(x, y) > 0
  const again = (name, wait, play) => { if (t - (last[name] ?? -9) > wait) { last[name] = t; play() } }
  const alarm = (text, bad, long = 3) => { warn = { text, bad, until: t + long } }
  const lookOf = (u) => { let l = looks.get(u.id); if (!l) { l = { left: u.side === 'enemy', far: luck(u.id, 1) * 9, born: t, off: [cos(u.id * 2.4) * 4.6, sin(u.id * 2.4) * 3.4] }; looks.set(u.id, l) } return l }
  const why = { gold: (n) => `You need ${n.g} gold`, wood: (n) => `You need ${n.w} wood`, people: () => `No room for more people: build a farm`, house: () => 'Build barracks first' }
  const refuse = (type) => { const no = whyNot(s, type); if (!no) return false; alarm(why[no]((UNITS[type] ?? BUILDINGS[type]).cost), true, 2.4); again('no', 0.2, sfx.hit); return true }

  function hear(e) {
    if (e.type === 'home') { const [x, y] = [e.x, e.y]; speak(x, y - 26, `+${Math.round(e.n)}`, e.what === 'gold' ? '#ffd75e' : '#f0cfa6'); again('home', 0.12, sfx.coin) } else if (e.type === 'trained') {
      const u = e.unit, [x, y] = [u.x, u.y]
      lookOf(u)
      if (u.side === 'player') { feel.ring(x, y + 6, { color: '#7fe3d4', r: 20 }); sfx.level(); if (u.type === 'peasant' && !chosen.size) chosen.add(u.id) }
    } else if (e.type === 'march') { alarm(`${lots(e.n, 'soldier')} of the enemy ${e.n === 1 ? 'is' : 'are'} coming for your castle`, true, 7); again('horn', 4, () => { sfx.beep({ freq: 146, type: 'sawtooth', dur: 0.5, gain: 0.05, sweep: 30 }); sfx.beep({ freq: 196, type: 'sawtooth', dur: 0.8, gain: 0.05, delay: 0.45 }) }); tally.waves++ } else if (e.type === 'shot') { if (inSight(e.x, e.y)) again('shot', 0.1, sfx.slide) } else if (e.type === 'blow') blow(e); else if (e.type === 'fell') falls(e)
  }
  function blow({ by, at: who, x, y, n, strong }) {
    const own = who.side === 'player', [px, py] = [x, y]
    if (by) lookOf(by).struck = t
    if (who.x != null) lookOf(who).hurt = t
    if (own) struck = { x, y, at: t }
    if (!inSight(x, y)) return
    const house = who.x == null, h = house ? halfOf(who) : 6
    feel.sparks(px + (luck(t * 60, 3) - 0.5) * h, py + (house ? h * 0.5 : -4), { color: house ? ['#d9a877', '#8a5d48'] : ['#ffe9b8', '#ffb14a'], n: strong ? 9 : 5, speed: 1.5, size: 2, life: 22, fall: 0.07 })
    if (strong && by?.side === 'player') speak(px, py - 24, `-${n}`, '#ffe27a', 15, 0.6)
    again('blow', 0.09, () => (house ? sfx.place() : sfx.noise({ dur: 0.05, gain: 0.05, filterFreq: 3200, filter: 'bandpass', filterQ: 3 })))
    if (own && house && (who.type === 'townhall' || t - (last.house ?? -99) > 12)) { last.house = t; if (warn?.until < t || !warn) alarm(who.type === 'townhall' ? 'Your castle is under attack' : `Your ${NAMES[who.type].toLowerCase()} is under attack`, true, 3) }
  }
  function falls({ who, x, y }) {
    const own = who.side === 'player', house = who.x == null, [px, py] = (house ? middle(who) : [x, y])
    tally[own ? 'lost' : 'beaten'][house ? 'houses' : 'people']++
    if (!house) { const l = lookOf(who); fell.push({ type: who.type, side: who.side, left: l.left, x: px + l.off[0], y: py + l.off[1], at: t, seen: known(x, y) }); if (inSight(x, y)) again('fall', 0.12, sfx.pop); return }
    const h = halfOf(who)
    for (let i = 0; i < 7; i++) puff(px + (luck(i, 4) - 0.5) * h * 2, py + h * 0.5, 7 + luck(i, 5) * 8, '#c99a72', i * 0.05)
    feel.sparks(px, py, { color: ['#e39a66', '#8a4238', '#f3bb84'], n: 34, speed: 3.4, size: 4, life: 46, fall: 0.12 })
    feel.knock(who.type === 'townhall' ? 3.4 : 2); sfx.boom(); places = null
    if (who.type !== 'townhall') alarm(own ? `Your ${NAMES[who.type].toLowerCase()} has fallen` : `Their ${NAMES[who.type].toLowerCase()} has fallen`, own, 3)
  }
  const dust = []
  const puff = (x, y, r, color, wait = 0) => { if (dust.length < 60 && !calm.matches) dust.push({ x, y, r, color, at: t + wait, life: 0.9 + r * 0.03 }) }

  /* ── Orders ──────────────────────────────────────── */
  const goalOf = (kind) => ({ attack: '#ff7a5e', gather: '#ffd75e', move: '#9ff0de' })[kind]
  function send(x, y) {
    if (!chosen.size) { alarm('Pick somebody first: draw a box, or press one', false, 2.4); again('no', 0.2, sfx.hit); return }
    const hit = what(s, x, y)
    if (hit.enemy && !(hit.enemy.x == null ? known(x, y) : inSight(x, y))) hit.enemy = null
    const kind = order(s, chosen, x, y), who = mine().filter((u) => chosen.has(u.id)), works = kind !== 'gather' || who.some((u) => u.type === 'peasant')
    const goal = kind === 'attack' && hit.enemy ? (hit.enemy.x == null ? middle(hit.enemy) : [hit.enemy.x, hit.enemy.y]) : works && kind === 'gather' ? [(hit.node.c + 0.5) * TILE, (hit.node.r + 0.5) * TILE] : [x, y]
    marks = [{ x: goal[0], y: goal[1], kind: works ? kind : 'move', at: t, from: who.map((u) => u.id) }]
    if (kind === 'attack') { sfx.beep({ freq: 330, type: 'triangle', dur: 0.09, gain: 0.06 }); sfx.beep({ freq: 440, type: 'triangle', dur: 0.12, gain: 0.06, delay: 0.08 }) } else if (kind === 'gather') sfx.climb(3); else sfx.chirp()
  }
  const footOf = (x, y) => { const n = BUILDINGS[tool].tiles; return [max(0, min(COLS - n, Math.round(x / TILE - n / 2))), max(0, min(ROWS - n, Math.round(y / TILE - n / 2)))] }
  // Why a house cannot stand here, in words, or null.
  const hinder = (c, r) => {
    const n = BUILDINGS[tool].tiles
    if (canBuild(s, c, r, tool)) return null
    if (!s.buildings.some((b) => b.side === 'player' && b.hp > 0 && hypot(b.c - c, b.r - r) < 10)) return 'Too far from your houses'
    for (let i = 0; i < n * n; i++) if (s.map[(r + floor(i / n)) * COLS + c + (i % n)]) return 'Only on open sand'
    return 'Something stands here already'
  }
  function raise(x, y) {
    const [c, r] = footOf(x, y), no = hinder(c, r)
    if (no) { alarm(no, true, 2); sfx.hit(); return }
    if (refuse(tool)) { tool = null; return }
    const b = build(s, c, r, tool), [px, py] = middle(b), h = halfOf(b)
    b.born = t
    for (let i = 0; i < 6; i++) puff(px - h + (i / 5) * h * 2, py + h * 0.9, 6 + luck(i, 8) * 4, '#e6bd8a')
    feel.ring(px, py + h * 0.5, { color: '#ffe9b8', r: h * 1.7 }); feel.knock(1); sfx.place(); sfx.climb(5)
    tool = null; places = null
  }
  const hire = (type) => { if (mode !== 'playing' || s.over || refuse(type)) return false; train(s, type); sfx.climb(TRAIN.indexOf(type)); tellAll(); return true }
  const same = (list) => list.length === chosen.size && list.every((u) => chosen.has(u.id))
  function choose(which) {
    if (mode !== 'playing') return
    const free = idle(), all = which === 'soldiers' ? soldiers() : which === 'peasants' ? mine().filter((u) => u.type === 'peasant') : mine()
    const list = which === 'peasants' && free.length && !same(free) ? free : all
    tool = null
    if (!list.length) { alarm(which === 'soldiers' ? 'You have no soldiers yet: barracks train them' : 'Nobody is left', false, 2.6); sfx.hit() } else if (same(list) && list.length === all.length) chosen.clear(); else { chosen = new Set(list.map((u) => u.id)); visit(list); sfx.chirp() }
    tellAll()
  }

  /* ── What the page is told ───────────────────────── */
  const tell = (name, now) => { const text = JSON.stringify(now); if (text !== shown[name]) { shown[name] = text; host.current.onShow[name]?.(now) } }
  const hall = (side) => s.buildings.find((b) => b.side === side && b.type === 'townhall' && b.hp > 0)
  // One step at a time, and each only until it is done.
  function advice() {
    if (warn) return warn
    if (tool) return { text: aim?.keys ? `The arrows move the ${NAMES[tool].toLowerCase()}, Enter builds it` : `${aim?.mouse ? 'Press' : 'Tap'} a light place for the ${NAMES[tool].toLowerCase()}` }
    const { used, cap } = people(s), army = soldiers().length, has = (type) => s.buildings.some((b) => b.side === 'player' && b.hp > 0 && b.type === type)
    if (idle().length === used - army && used - army > 0 && s.elapsed < 60) return chosen.size ? { order: 'gold or wood: your peasants gather it' } : { text: 'Press a peasant, or draw a box around them' }
    if (s.elapsed > 420) return null
    if (used < 4 && s.gold >= 15 && !waiting(s, 'peasant')) return { text: 'More peasants bring more gold: train one' }
    if (used >= cap && s.gold >= 40 && s.wood >= 20) return { text: 'Every place is taken: a farm has room for 6 more' }
    if (!has('barracks') && s.gold >= 80 && s.wood >= 40) return { text: 'Enough for barracks: soldiers are trained there' }
    if (has('barracks') && !army && s.gold >= 30 && !waiting(s, 'sword') && !waiting(s, 'archer') && !waiting(s, 'cavalry')) return { text: 'Train soldiers: your castle needs somebody' }
    if (army >= 6 && !tally.beaten.people && soldiers().every((u) => u.task === 'idle')) return { text: 'Pick your soldiers and send them to the red castle' }
    return null
  }
  function tipOf() {
    if (!aim || press?.moved || mode !== 'playing' || (!aim.mouse && !aim.keys)) return null
    const { x, y } = aim, put = (px, py, up, title, text, bad) => { const [a, b] = [px, py]; return { x: Math.round((a - view.left) / view.dot), y: Math.round((b - up - view.top) / view.dot), h: Math.round(canvas.clientHeight), title, text, bad } }
    if (tool) { const [c, r] = footOf(x, y), n = BUILDINGS[tool].tiles * TILE, no = hinder(c, r); return no ? put(c * TILE + n / 2, r * TILE + n / 2, n * 0.9, NAMES[tool], no, true) : null }
    const life = (q) => `${Math.ceil(max(0, q.hp))} of ${q.maxHp}`, u = mine().find((q) => hypot(q.x - x, q.y - y) < 12), { enemy, node } = what(s, x, y)
    if (u) return put(u.x, u.y, 28, `${NAMES[u.type]}, ${life(u)}`, u.type === 'peasant' && u.task === 'idle' ? 'Has nothing to do' : DOES[u.type])
    if (enemy?.x != null && inSight(enemy.x, enemy.y)) return put(enemy.x, enemy.y, 28, `Enemy ${NAMES[enemy.type].toLowerCase()}, ${life(enemy)}`, DOES[enemy.type])
    if (enemy && enemy.x == null && known(...middle(enemy))) return put(...middle(enemy), 40, `Enemy ${NAMES[enemy.type].toLowerCase()}, ${life(enemy)}`, enemy.type === 'townhall' ? 'Tear it down' : DOES[enemy.type])
    if (node && known(x, y)) return put((node.c + 0.5) * TILE, (node.r + 0.5) * TILE, 20, node.type === 'gold' ? 'Gold' : 'Wood', `${Math.ceil(node.amount)} left`)
    const b = s.buildings.find((q) => q.side === 'player' && q.hp > 0 && abs(middle(q)[0] - x) < halfOf(q) && abs(middle(q)[1] - y) < halfOf(q))
    return b ? put(...middle(b), 40, `Your ${NAMES[b.type].toLowerCase()}, ${life(b)}`, b.queue.length ? `Trains ${lots(b.queue.length, 'person', 'people')}` : DOES[b.type]) : null
  }
  function tellAll() {
    if (!s) return
    const { used, cap } = people(s), army = soldiers().length, free = idle().length
    tell('panel', { gold: floor(s.gold), wood: floor(s.wood), used, cap, time: floor(s.elapsed) })
    tell('dock', { no: Object.fromEntries([...TRAIN, 'farm', 'barracks', 'tower'].map((q) => [q, whyNot(s, q)])), queue: Object.fromEntries(TRAIN.map((q) => [q, waiting(s, q)])), tool, peasants: used - army, army, free, all: chosen.size ? (soldiers().every((u) => chosen.has(u.id)) && army ? 's' : '') + (mine().every((u) => u.type !== 'peasant' || chosen.has(u.id)) && used - army ? 'p' : '') : '' })
    tell('words', { note: mode === 'playing' && !s.over ? advice() : null, tip: tipOf() })
  }

  /* ── The clock ───────────────────────────────────── */
  const setMode = (to) => { mode = to; press = null; host.current.onMode(to); tellAll() }
  function begin() {
    s = newBattle(host.current.cfg)
    looks = new Map(); struck = null; spoken = []; cam = -12; goal = null; fell = []; marks = []; warn = null; ending = 0; tool = null; aim = aim?.keys ? null : aim; press = null; places = null; last = {}; t = 0; dust.length = 0
    tally = { waves: 0, beaten: { people: 0, houses: 0 }, lost: { people: 0, houses: 0 } }
    veil.fill(194)
    chosen = new Set(mine().map((u) => u.id))
    feel.clear(); layout(); setMode('playing')
  }
  function finish() {
    const won = s.over === 'won', { people: beaten } = tally.beaten, { people: lost } = tally.lost
    const took = won && host.current.onWon(s.elapsed * 1000)
    const text = won ? `It took ${took}. You beat ${lots(beaten, 'enemy', 'enemies')} and lost ${lost} of your people.`
      : s.gold >= 60 ? `It stood for ${clock(s.elapsed)}, and ${floor(s.gold)} gold was still unspent.` : `It stood for ${clock(s.elapsed)}. You beat ${lots(beaten, 'enemy', 'enemies')} on the way.`
    tell('end', { won, text, score: s.score, time: clock(s.elapsed) })
    setMode(won ? 'won' : 'over')
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const n = feel.steps(steps(now))
    if (mode !== 'playing') { if (feel.busy || shown.still !== mode + view.w + canvas.width) { shown.still = mode + view.w + canvas.width; draw() } return }
    shown.still = null
    for (let i = 0; i < n; i++) {
      t += 1 / 60
      if (!s.over) step(s, host.current.cfg, 1 / 60)
      for (const e of s.events.splice(0)) hear(e)
      if (s.over && !ending) { ending = t + (calm.matches ? 0.6 : 1.9); tool = null; warn = null; if (s.over === 'won') { sfx.win(); const [x, y] = middle(hall('player') ?? { c: 2, r: 2, type: 'townhall' }); for (const d of [-26, 0, 26]) feel.sparks(x + d, y - 40, { color: ['#7fe3d4', '#ffd75e', '#ffffff'], n: 22, speed: 3.6, size: 3.4, life: 60 }) } else sfx.death() }
      if (ending && t > ending) { ending = 0; draw(); finish(); return }
    }
    if (warn && warn.until < t) warn = null
    if (goal !== null) { const to = max(-12, min(W + 12 - view.w, goal)); turnTo(abs(to - cam) < 1 || calm.matches ? to : cam + (to - cam) * 0.16); if (cam === to) goal = null }
    for (const id of chosen) if (!s.units.some((u) => u.id === id)) chosen.delete(id)
    for (const type of TRAIN) { const key = String(TRAIN.indexOf(type) + 1); if (held[key] && now - held[key] > 420) { held[key] = now - 160; if (!whyNot(s, type)) hire(type) } }
    draw()
    if (now - (shown.at ?? 0) > 90) { shown.at = now; tellAll() }
  }

  /* ── The picture ─────────────────────────────────── */
  const bar = (x, y, w, part, color) => { ctx.fillStyle = 'rgba(38,14,26,0.82)'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 1, y - 1, w + 2, 4.6, 2.3); ctx.fill(); ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - w / 2, y, max(2.6, w * part), 2.6, 1.3); ctx.fill() }
  const lifeOf = (q) => q.hp / q.maxHp
  const lifeColor = (q) => (q.side === 'enemy' ? '#ff8a70' : lifeOf(q) > 0.5 ? '#7fe8c8' : '#ffd75e')

  function man(u, x, y, l) {
    const px = l.x ?? x, moved = hypot(x - px, y - (l.y ?? y))
    l.x = x; l.y = y
    if (moved < 9) l.far += moved
    if (abs(x - px) > 0.05 && mode === 'playing') l.left = x < px
    const walks = moved > 0.02 || (mode !== 'playing' && l.walked)
    l.walked = walks
    let hit = null
    if (!walks && u.task === 'gather' && u.target) { l.left = [(u.target.c + 0.5) * TILE, (u.target.r + 0.5) * TILE][0] < x + l.off[0]; hit = (t * 1.35 + luck(u.id, 6)) % 1; if (hit < (l.hit ?? 0) && u.side === 'player') { feel.sparks(x + (l.left ? -9 : 9), y - 2, { color: u.target.type === 'gold' ? ['#ffd75e', '#c98256'] : ['#e2b47a', '#9a6a40'], n: 3, speed: 1.3, size: 1.8, life: 20 }); again('dig', 0.7, () => sfx.noise({ dur: 0.03, gain: 0.025, filterFreq: 2600, filter: 'bandpass', filterQ: 4 })) } l.hit = hit } else if (u.task === 'attack' && u.target && !walks) {
      const [ex] = (u.target.x != null ? [u.target.x, u.target.y] : middle(u.target)), p = 1 - u.cd / 0.9
      l.left = ex < x
      hit = u.type === 'archer' ? p * 0.69 : p < 0.25 ? 0.55 + p * 1.8 : p > 0.7 ? (p - 0.7) * 1.8 : null
    }
    const step8 = walks ? floor((l.far / (u.type === 'cavalry' ? 15 : 11)) * FRAMES.walk) % FRAMES.walk : null, pose = hit === null ? null : min(FRAMES.hit - 1, floor(hit * FRAMES.hit)), carry = u.type === 'peasant' && u.carry > 3 ? u.carryType : ''
    const X = x + l.off[0] + (t - (l.hurt ?? -9) < 0.12 && !calm.matches ? (l.left ? 1.6 : -1.6) : 0), Y = y + 8 + l.off[1] * 0.5
    art.put(ctx, X, Y, `${u.type}${u.side}${l.left ? 'L' : 'R'}${step8 ?? '-'}/${pose ?? '-'}${carry}`, 64 * big, 48 * big, [32 * big, 41 * big], (g) => {
      g.scale(big, big); oval(g, 3, 0.4, u.type === 'cavalry' ? 14 : 7, u.type === 'cavalry' ? 3.4 : 2.3, 'rgba(70,24,40,0.34)')
      g.scale(l.left ? -1 : 1, 1); drawFolk(g, u.type, u.side, { walk: step8 === null ? null : step8 / FRAMES.walk, hit: pose === null ? null : (pose + 0.5) / FRAMES.hit, carry: carry || null })
    })
    if (walks && u.type === 'cavalry' && moved > 0.4 && luck(floor(t * 60), u.id) < 0.12) puff(X, Y, 4, '#e6bd8a')
    if (u.hp < u.maxHp) bar(X, Y - (u.type === 'cavalry' ? 43 : 32) * big, 18 * big, lifeOf(u), lifeColor(u))
  }
  function house(b, x, y) {
    const h = halfOf(b), n = BUILDINGS[b.type].tiles
    if (b.hp <= 0) { art.put(ctx, x, y, `ruin${n}`, h * 3, h * 3, [h * 1.5, h * 1.5], (g) => drawRuin(g, h)); if (!calm.matches && luck(floor(t * 6), b.id) < 0.05) puff(x, y, 6, '#6b4a4c'); return }
    const u = b.born === undefined || calm.matches ? 1 : min(1, (t - b.born) / 0.55), paint = () => art.put(ctx, 0, -h * 0.9, `${b.type}/${b.side}`, 140, 126, [46, 88], (g) => drawHouse(g, b.type, b.side))
    ctx.save(); ctx.translate(x, y + h * 0.9); if (u < 1) ctx.scale(1, max(0.05, spring(u))); paint()
    if (FLAGS[b.type]) { ctx.translate(FLAGS[b.type][0], FLAGS[b.type][1] - h * 0.9); drawFlag(ctx, b.side, calm.matches ? 0 : t + b.id) }
    ctx.restore()
    if (lifeOf(b) < 0.6) for (let i = 0; i < (lifeOf(b) < 0.3 ? 3 : 1); i++) { const fx = x + [0.35, -0.5, -0.05][i] * h, fy = y + [0.2, 0.45, -0.35][i] * h; ctx.save(); ctx.translate(fx, fy); drawFire(ctx, calm.matches ? i : t + i * 1.7, 0.8 + i * 0.1); ctx.restore(); if (luck(floor(t * 60), i + b.id) < 0.05 && mode === 'playing') puff(fx, fy - 10, 5, '#5a4048') }
    if (b.hp < b.maxHp) bar(x, y - h * (b.type === 'tower' ? 2.9 : 1.75), h * 1.5, lifeOf(b), lifeColor(b))
    if (b.queue.length && b.side === 'player') { // who is in training, and how far
      const q = b.queue[0], X = x + h * 1.05, Y = y - h * 0.75, part = 1 - max(0, q.left) / UNITS[q.type].time
      ctx.fillStyle = 'rgba(38,14,26,0.88)'; ctx.beginPath(); ctx.arc(X, Y, 14, 0, 7); ctx.fill()
      art.put(ctx, X, Y, `badge${q.type}`, 24, 24, [12, 12], (g) => { g.beginPath(); g.arc(0, 0, 11.4, 0, 7); g.clip(); g.scale(0.66, 0.66); g.translate(q.type === 'cavalry' ? -3 : -1, q.type === 'cavalry' ? 18 : 13.4); drawFolk(g, q.type, 'player') })
      ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.arc(X, Y, 13, 0, 7); ctx.stroke(); ctx.strokeStyle = '#7fe8c8'; ctx.beginPath(); ctx.arc(X, Y, 13, -PI / 2, -PI / 2 + TAU * part); ctx.stroke()
      if (b.queue.length > 1) write(`×${b.queue.length}`, X + 17, Y + 15, '#ffffff', 11)
    }
  }
  const ring = (x, y, r, color) => { for (const [w, c] of [[3.4, 'rgba(60,20,34,0.55)'], [1.7, color]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.5, 0, 0, 7); ctx.stroke() } }

  function onGround() {
    if (tool) { // where it may stand, in light sand
      const key = tool + s.buildings.filter((b) => b.hp > 0).length
      if (places?.key !== key) { const n = BUILDINGS[tool].tiles, set = new Set(); for (let r = 0; r <= ROWS - n; r++) for (let c = 0; c <= COLS - n; c++) if (canBuild(s, c, r, tool)) for (let i = 0; i < n * n; i++) set.add((r + floor(i / n)) * COLS + c + (i % n)); places = { key, set } }
      ctx.fillStyle = 'rgba(255,250,214,0.34)'
      for (const i of places.set) { const x = (i % COLS + 0.5) * TILE, y = (floor(i / COLS) + 0.5) * TILE; ctx.beginPath(); ctx.roundRect(x - TILE / 2 + 1, y - TILE / 2 + 1, TILE - 2, TILE - 2, 4); ctx.fill() }
    }
    for (const m of marks) {
      const u = (t - m.at) / 1.1
      if (u >= 1) continue
      const [gx, gy] = [m.x, m.y]
      ctx.globalAlpha = min(1, (1 - u) * 2); ctx.strokeStyle = goalOf(m.kind); ctx.lineWidth = 2; ctx.setLineDash([5, 6]); ctx.lineDashOffset = calm.matches ? 0 : -t * 26
      ctx.beginPath(); for (const id of m.from) { const q = s.units.find((o) => o.id === id); if (!q) continue; const [x, y] = [q.x, q.y]; ctx.moveTo(x, y + 8); ctx.lineTo(gx, gy + 8) } ctx.stroke(); ctx.setLineDash([])
      ring(gx, gy + 8, (calm.matches ? 15 : 24 - 10 * min(1, u * 3)), goalOf(m.kind)); ctx.globalAlpha = 1
    }
    for (const u of s.units) if (chosen.has(u.id)) { const [x, y] = [u.x, u.y], l = lookOf(u); ring(x + l.off[0], y + 8 + l.off[1] * 0.5, (u.type === 'cavalry' ? 16 : 10.5) * big, '#fff0a6') }
  }
  function standing() {
    const all = []
    for (let r = 0; r < field.rows; r++) all.push([(r + 0.8) * TILE, () => art.put(ctx, 0, r * TILE, `row${r}`, field.w + 48, 70, [22, 44], (g) => { g.translate(0, -r * TILE); paintRow(g, field, r) })])
    s.nodes.forEach((n, i) => { if (n.amount <= 0) return; const [x, y] = [(n.c + 0.5) * TILE, (n.r + 0.5) * TILE], part = Math.ceil((n.amount / n.full) * 6); all.push([y + 5, () => art.put(ctx, x, y + 6, `${n.type}${part}`, 40, 32, [18, 26], (g) => drawNode(g, n.type, part / 6, i))]) })
    for (const b of s.buildings) { if (b.side === 'enemy' && b.type !== 'townhall' && !known(...middle(b))) continue; const [x, y] = middle(b); all.push([y + (b.hp > 0 ? halfOf(b) * 0.8 : 0), () => house(b, x, y)]) }
    for (const u of s.units) { if (u.side === 'enemy' && !known(u.x, u.y)) continue; const [x, y] = [u.x, u.y], l = lookOf(u); all.push([y + 8 + l.off[1] * 0.5, () => man(u, x, y, l)]) }
    for (const f of fell) if (f.seen) all.push([f.y + 4, () => { const u = t - f.at; ctx.save(); ctx.globalAlpha = min(1, (2.6 - u) * 1.6); ctx.translate(f.x, f.y + 8); ctx.rotate((f.left ? 1 : -1) * (calm.matches ? 1 : min(1, u / 0.3)) * PI / 2); ctx.scale(f.left ? -big : big, big); drawFolk(ctx, f.type, f.side); ctx.restore() }])
    fell = fell.filter((f) => t - f.at < 2.5)
    all.sort((a, b) => a[0] - b[0])
    for (const [, paint] of all) paint()
  }
  function inAir() {
    for (const p of s.shots) { // up in a bow, and down again
      const [x0, y0] = [p.x0, p.y0], [x1, y1] = [p.tx, p.ty], far = hypot(x1 - x0, y1 - y0) || 1, u = min(1, hypot(p.x - p.x0, p.y - p.y0) / far), from = p.tower ? 52 : 8, spotAt = (v) => [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v - from * (1 - v) - 5 - sin(v * PI) * far * 0.14], [x, y] = spotAt(u), [bx, by] = spotAt(max(0, u - 12 / far))
      if (!inSight(p.x, p.y)) continue
      ctx.lineCap = 'round'; ctx.strokeStyle = '#4a2a20'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = p.side === 'player' ? '#eafff9' : '#ffd8c8'; ctx.lineWidth = 1.3; ctx.stroke()
    }
    for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i], u = (t - d.at) / d.life; if (u >= 1) { dust.splice(i, 1); continue } if (u < 0) continue; ctx.globalAlpha = 0.5 * (1 - u); ctx.fillStyle = d.color; ctx.beginPath(); ctx.arc(d.x + u * 7, d.y - u * 13, d.r * (0.6 + u), 0, 7); ctx.fill() }
    ctx.globalAlpha = 1
    if (calm.matches) return
    for (let i = 0; i < 2; i++) { // brush that rolls over the sand with the wind
      const u = (t / 26 + i * 0.47) % 1, x = view.left - 20 + u * (view.w + 40), y = field.h * (0.36 + luck(i + floor(t / 26 + i * 0.47), 7) * 0.4)
      oval(ctx, x + 3, y + 6, 6, 2, 'rgba(70,24,40,0.25)'); ctx.save(); ctx.translate(x, y - abs(sin(u * 70)) * 7); drawWeed(ctx, u * 60); ctx.restore()
    }
  }
  function overhead() {
    if (calm.matches) return
    for (let i = 0; i < 2; i++) { // two vultures and their shadows
      const a = t * 0.17 + i * 2.6, cx = field.w * (0.42 + i * 0.22) + cos(t * 0.05 + i) * 90, cy = field.h * (0.42 - i * 0.12), x = cx + cos(a) * 95, y = cy + sin(a) * 52, flap = sin(t * 0.9 + i * 2) > 0.55 ? t * 9 : 0.4
      for (const [dx, dy, c, z] of [[26, 40, 'rgba(70,24,40,0.2)', 0.9], [0, 0, '#4a2b33', 1.1]]) { ctx.save(); ctx.translate(x + dx, y + dy); ctx.rotate(a + PI); ctx.scale(z, z); ctx.fillStyle = c; drawBird(ctx, flap); ctx.restore() }
    }
  }
  function light(hour) {
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = hour.tint; ctx.fillRect(view.left - 4, view.top - 4, view.w + 8, view.h + 8); ctx.globalCompositeOperation = 'source-over'
    if (hour.night < 0.05) return
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hour.night; ctx.fillStyle = '#020c30'; ctx.fillRect(view.left, view.top, view.w, view.h); ctx.globalAlpha = 1
    for (const b of s.buildings) { if (b.hp <= 0 || !known(...middle(b))) continue; const [x, y] = middle(b); for (const [dx, dy, r] of LAMPS[b.type]) glow(ctx, x + dx, y + dy, r * 1.9, '#ff9a3d', hour.night * 0.7) }
    for (const u of s.units) if (inSight(u.x, u.y)) { const [x, y] = [u.x, u.y]; glow(ctx, x, y - 2, 15, u.side === 'player' ? '#ffb765' : '#ff6a4a', hour.night * 0.14) }
    ctx.globalCompositeOperation = 'source-over'
  }
  function haze() { // what nobody of yours has seen, or does not see now
    if (!fog) return
    const g = mist.getContext('2d'), w = field.cols + 2, h = field.rows + 2, img = g.createImageData(w, h)
    const drift = calm.matches ? 0 : t
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const i = (r * w + c) * 4, q = sin(c * 0.4 - drift * 0.16 + sin(r * 0.55 + drift * 0.09) * 1.5) * 0.5 + 0.5; img.data[i] = 56 + q * 46; img.data[i + 1] = 27 + q * 36; img.data[i + 2] = 58 + q * 40 }
    for (let r = 0; r < field.rows; r++) for (let c = 0; c < field.cols; c++) { const i = r * field.cols + c, v = s.seen[i], to = v === 2 ? 0 : v === 1 ? 84 : 194; veil[i] += (to - veil[i]) * (calm.matches || t < 0.1 ? 1 : 0.09); img.data[((r + 1) * w + c + 1) * 4 + 3] = veil[i] }
    // Past the edge it thins out; at the top it also lies over the crowns of the palms.
    for (let x = 0; x < w; x++) for (const [y, from, part] of [[0, 1, 0.85], [h - 1, h - 2, 0.5]]) img.data[(y * w + x) * 4 + 3] = img.data[(from * w + max(1, min(w - 2, x))) * 4 + 3] * part
    for (let y = 1; y < h - 1; y++) for (const [x, from] of [[0, 1], [w - 1, w - 2]]) img.data[(y * w + x) * 4 + 3] = img.data[(y * w + from) * 4 + 3] * 0.5
    g.putImageData(img, 0, 0)
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(mist, -TILE, -TILE, field.w + TILE * 2, field.h + TILE * 2)
  }
  function hands() {
    if (tool && aim) {
      const [c, r] = footOf(aim.x, aim.y), n = BUILDINGS[tool].tiles * TILE, [x, y] = [c * TILE + n / 2, r * TILE + n / 2], ok = canBuild(s, c, r, tool)
      ctx.fillStyle = ok ? 'rgba(127,232,200,0.36)' : 'rgba(220,60,50,0.42)'; ctx.strokeStyle = ok ? '#d9fff2' : '#ffc2b0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - n / 2, y - n / 2, n, n, 6); ctx.fill(); ctx.stroke()
      ctx.globalAlpha = ok ? 0.88 : 0.45; art.put(ctx, x, y, `${tool}/player`, 140, 126, [46, 88], (g) => drawHouse(g, tool, 'player')); ctx.globalAlpha = 1
      if (!ok) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7); ctx.stroke() }
      if (tool === 'tower') { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([5, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, BUILDINGS.tower.range * TILE, 0, 7); ctx.stroke(); ctx.setLineDash([]) }
    } else if (aim?.keys) { const [x, y] = [aim.x, aim.y], q = 13 + (calm.matches ? 0 : sin(t * 5)); for (const [w, c] of [[5, 'rgba(38,14,26,0.7)'], [2.4, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(x + i * q, y + j * (q - 6)); ctx.lineTo(x + i * q, y + j * q); ctx.lineTo(x + i * (q - 6), y + j * q) } ctx.stroke() } }
    if (press?.moved && !press.tool) { const [ax, ay] = [press.x, press.y], [bx, by] = [aim.x, aim.y]; ctx.beginPath(); ctx.roundRect(min(ax, bx), min(ay, by), abs(bx - ax), abs(by - ay), 4); ctx.fillStyle = 'rgba(255,240,166,0.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(60,20,34,0.6)'; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = '#fff0a6'; ctx.lineWidth = 1.6; ctx.stroke() }
  }
  // The whole canyon in small: who is where, and what one sees now. A tap there goes there.
  const small = () => { const d = view.dot, w = 122 * d; return { x: view.right - w - 8 * d, y: view.top + 8 * d, w, h: w * H / W, d } }
  function overview() {
    const { x, y, w, h, d } = small(), k = w / W
    ctx.fillStyle = '#d9a86c'; ctx.strokeStyle = 'rgba(48,18,30,0.92)'; ctx.lineWidth = 5 * d; ctx.beginPath(); ctx.roundRect(x, y, w, h, 5 * d); ctx.stroke(); ctx.fill()
    ctx.save(); ctx.clip(); if (fog) ctx.drawImage(mist, x - TILE * k, y - TILE * k, w + TILE * 2 * k, h + TILE * 2 * k)
    const dot = (px, py, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + px * k, y + py * k, r * d, 0, 7); ctx.fill() }
    for (const n of s.nodes) if (n.amount > 0 && n.type === 'gold' && known((n.c + 0.5) * TILE, (n.r + 0.5) * TILE)) dot((n.c + 0.5) * TILE, (n.r + 0.5) * TILE, 1.5, '#ffd75e')
    for (const b of s.buildings) if (b.hp > 0 && (b.side === 'player' || b.type === 'townhall' || known(...middle(b)))) { const [bx, by] = middle(b), q = (b.type === 'townhall' ? 4.5 : 3) * d; ctx.fillStyle = b.side === 'player' ? '#0f6d70' : '#b3202c'; ctx.fillRect(x + bx * k - q, y + by * k - q, q * 2, q * 2) }
    for (const u of s.units) if (u.side === 'player' || inSight(u.x, u.y)) dot(u.x, u.y, 1.9, u.side === 'player' ? '#eafff9' : '#ff3b30')
    if (struck && t - struck.at < 2) { ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.arc(x + struck.x * k, y + struck.y * k, (4 + (calm.matches ? 4 : ((t - struck.at) * 9) % 9)) * d, 0, 7); ctx.stroke() }
    ctx.restore(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8 * d; ctx.beginPath(); ctx.roundRect(x + max(0, view.left) * k, y, min(view.w, W - max(0, view.left)) * k, h, 3 * d); ctx.stroke()
  }
  function draw() {
    if (!s || !view?.fitted) return
    const hour = hourOf((calm.matches ? s.elapsed * 0.5 : t) / DAY + 0.06)
    if (slim) { // the whole floor is painted once, and the camera moves over it
      const k = canvas.width / view.w, m = 40
      ctx.setTransform(k, 0, 0, k, -view.left * k, -view.top * k)
      if (!floorOf) { floorOf = document.createElement('canvas'); floorOf.width = Math.ceil((W + m * 2) * k); floorOf.height = canvas.height; const g = floorOf.getContext('2d'); g.setTransform(k, 0, 0, k, m * k, -view.top * k); paintGround(g, { left: -m, right: W + m, top: view.top, bottom: view.bottom, w: W + m * 2, h: view.h }, field) }
      ctx.drawImage(floorOf, -m, view.top, floorOf.width / k, floorOf.height / k)
    } else view.stamp(ctx, 'ground', 'day', (g) => paintGround(g, view, field))
    feel.before(ctx, view)
    onGround(); standing(); inAir(); light(hour); haze(); overhead(); hands()
    feel.after(ctx)
    spoken = spoken.filter((q) => t - q.at < q.life)
    for (const q of spoken) { const u = (t - q.at) / q.life; ctx.globalAlpha = min(1, (1 - u) * 3); write(q.text, q.x, q.y - (calm.matches ? 0 : (1 - (1 - u) ** 2) * 26), q.color, q.size * (u < 0.12 && !calm.matches ? 0.7 + u * 2.5 : 1)) }
    ctx.globalAlpha = 1
    if (slim) overview()
    if (mode === 'over' || mode === 'won') { ctx.fillStyle = 'rgba(40,14,30,0.45)'; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  /* ── Hands ───────────────────────────────────────── */
  const inMap = ([x, y]) => [max(1, min(W - 1, x)), max(1, min(H - 1, y))]
  const playing = () => mode === 'playing' && !s.over
  const onDown = (e) => {
    if (press || !playing()) return
    const [x, y] = inMap(view.at(e)), mouse = e.pointerType === 'mouse'
    if (slim) { const m = small(), [vx, vy] = view.at(e); if (vx > m.x - 6 && vy < m.y + m.h + 6) { press = { id: e.pointerId, map: true }; canvas.setPointerCapture?.(e.pointerId); goal = (vx - m.x) / m.w * W - view.w / 2; return } }
    aim = { x, y, mouse }
    if (e.button === 2 || (mouse && e.ctrlKey)) { if (tool) tool = null; else send(x, y); tellAll(); return }
    if (e.button) return
    if (tool && mouse) { raise(x, y); tellAll(); return }
    press = { id: e.pointerId, x, y, px: e.clientX, py: e.clientY, mouse, tool, more: e.shiftKey, cam }
    goal = null
    canvas.setPointerCapture?.(e.pointerId)
    tellAll()
  }
  const onMove = (e) => {
    if (press ? press.id !== e.pointerId : e.pointerType !== 'mouse') return
    if (press?.map) { const m = small(); goal = (view.at(e)[0] - m.x) / m.w * W - view.w / 2; return }
    // A finger looks along the map; the mouse, and a finger where all of it is in view, draws a box.
    if (press && slim && !press.mouse && !press.tool) { const far = press.px - e.clientX; if (abs(far) > 8) press.pan = true; if (press.pan) { turnTo(press.cam + far * view.dot); aim = null } return }
    const [x, y] = inMap(view.at(e))
    aim = { x, y, mouse: e.pointerType === 'mouse' }
    if (press && hypot(e.clientX - press.px, e.clientY - press.py) > (press.mouse ? 5 : 10)) press.moved = true
    canvas.style.cursor = tool ? 'cell' : 'default'
  }
  const onUp = (e) => {
    if (press?.id !== e.pointerId) return
    const p = press, [x, y] = inMap(view.at(e))
    press = null
    if (!playing() || p.map || p.pan) { if (!p.mouse) aim = null; return }
    if (p.tool) raise(x, y); else if (p.moved) {
      const inside = mine().filter((u) => u.x >= min(p.x, x) - 6 && u.x <= max(p.x, x) + 6 && u.y >= min(p.y, y) - 6 && u.y <= max(p.y, y) + 6)
      // Soldiers and peasants in one box: the soldiers are meant.
      const army = inside.filter((u) => u.type !== 'peasant'), list = army.length && army.length < inside.length && !p.more ? army : inside
      if (!p.more) chosen.clear()
      list.forEach((u) => chosen.add(u.id)); if (list.length) sfx.chirp()
    } else {
      const near = mine().map((u) => [hypot(u.x - x, u.y - y), u]).filter(([d]) => d < (p.mouse ? 13 : 16 * max(1, view.dot))).sort((a, b) => a[0] - b[0])[0]?.[1], hit = what(s, x, y)
      const target = (hit.enemy && (hit.enemy.x == null ? known(x, y) : inSight(x, y))) || hit.node
      if (near && !(target && chosen.has(near.id) && chosen.size > 1)) {
        // Twice on one of them: all of that kind.
        const twice = last.one?.id === near.id && performance.now() - last.one.at < 380
        last.one = { id: near.id, at: performance.now() }
        if (!p.more) chosen.clear()
        for (const u of twice ? mine().filter((q) => q.type === near.type) : [near]) chosen.add(u.id)
        sfx.chirp()
      } else if (chosen.size && (target || !p.mouse)) send(x, y); else if (!p.more) chosen.clear()
    }
    if (!p.mouse) aim = null
    tellAll()
  }
  const drop = () => { press = null; if (aim && !aim.mouse) aim = null }
  const onLeave = (e) => { if (e.pointerType === 'mouse' && !press && !aim?.keys) { aim = null; tellAll() } }
  const typing = (e) => e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target.closest?.('[role="slider"]') || document.querySelector('[role="dialog"]')
  // With keys a new house starts on the free place nearest to the castle.
  function freePlace() {
    const b = hall('player'), n = BUILDINGS[tool].tiles
    let best = null, least = Infinity
    if (b) for (let r = 0; r <= ROWS - n; r++) for (let c = 0; c <= COLS - n; c++) { const far = hypot(c + n / 2 - b.c - 1.5, r + n / 2 - b.r - 1.5); if (far < least && canBuild(s, c, r, tool)) { least = far; best = { x: (c + n / 2) * TILE, y: (r + n / 2) * TILE, keys: true } } }
    return best
  }
  const WAY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const walk = (key, far) => {
    const [wx, wy] = WAY[key]
    if (tool && !aim?.keys && (aim = freePlace())) return
    if (!aim?.keys) { const u = mine().find((q) => chosen.has(q.id)), b = hall('player'), [x, y] = u ? [u.x, u.y] : b ? middle(b) : [W / 2, H / 2]; aim = { x: (floor(x / TILE) + 0.5) * TILE, y: (floor(y / TILE) + 0.5) * TILE, keys: true } }
    aim = { x: max(TILE / 2, min(W - TILE / 2, aim.x + wx * TILE * far)), y: max(TILE / 2, min(H - TILE / 2, aim.y + wy * TILE * far)), keys: true }
    if (slim && (aim.x < cam + 60 || aim.x > cam + view.w - 60)) goal = aim.x - view.w / 2
  }
  const onKey = (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (e.type === 'keyup') { delete held[key]; return }
    if (typing(e)) return
    if (WAY[key]) e.preventDefault()
    if ((mode === 'won' || mode === 'over') && key === 'Enter' && !e.repeat && !e.target.closest?.('button, a')) { begin(); return }
    if (!playing()) return
    if (WAY[key]) { walk(key, e.repeat && (held.runs = (held.runs ?? 0) + 1) > 6 ? 2 : 1); if (!e.repeat) held.runs = 0; tellAll(); return }
    if (e.repeat || (key === 'Enter' && e.target.closest?.('button'))) return
    held[key] = performance.now()
    if (TRAIN[key - 1]) hire(TRAIN[key - 1]); else if (RAISE[key]) pick(RAISE[key], true); else if (key === 'q') choose('peasants'); else if (key === 'w') choose('soldiers'); else if (key === 'e') choose('all'); else if (key === 'f') { fog = !fog; sfx.tick() } else if (key === 'Escape') { if (tool) tool = null; else chosen.clear() } else if (key === 'Enter' && aim) {
      const u = !tool && mine().find((q) => hypot(q.x - aim.x, q.y - aim.y) < 14)
      if (tool) raise(aim.x, aim.y); else if (u && !chosen.has(u.id)) { chosen = new Set([u.id]); sfx.chirp() } else send(aim.x, aim.y)
    }
    tellAll()
  }
  function pick(type, keys) {
    if (!playing()) return
    if (tool === type || !type) tool = null; else if (!refuse(type)) { tool = type; sfx.tick() }
    if (tool && (aim?.keys || (keys && !aim))) aim = freePlace()
    tellAll()
  }
  const leave = () => { held = {}; if (document.hidden && playing()) setMode('paused') }
  const ears = [[window, 'keydown', onKey], [window, 'keyup', onKey], [window, 'blur', () => { held = {} }], [document, 'visibilitychange', leave], [canvas, 'pointerdown', onDown], [canvas, 'pointermove', onMove], [canvas, 'pointerup', onUp], [canvas, 'pointercancel', drop], [canvas, 'pointerleave', onLeave], [canvas, 'contextmenu', (e) => e.preventDefault()]]
  ears.forEach(([on, name, does]) => on.addEventListener(name, does, { passive: !/keydown|contextmenu/.test(name) }))

  begin()
  raf = requestAnimationFrame(frame)
  return {
    begin, pick, choose, train: hire,
    toggle: () => { if (playing()) setMode('paused'); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); view.stop(); ears.forEach(([on, name, does]) => on.removeEventListener(name, does)) },
    get battle() { return s },
  }
}
export const clock = (s) => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`

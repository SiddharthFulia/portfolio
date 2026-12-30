// Plays Bullet Hell without a picture: node scripts/test-bullets.mjs
// The plane shoots whatever is held, each difficulty throws only its own kinds
// of ink, everything is announced, hits, grazing, splash and water do what the
// rules say. Then people fly it, a hundred flights for each difficulty: Easy must
// be won by nearly everybody, Medium by about half, Hard by some.
import * as rules from '../src/pages/arcade/bullet-hell/rules.js'
import { BEGINNER, PERSON, dice, fly } from './human-pilot.mjs'

const { BEAM_W, DIFFICULTIES, DT, FAST, GOAL, H, HOME, LASTS, MOST, PATTERNS, SLOW, W, bossAt, flyOn, inkOf, newRun, planesOf, splash, step } = rules
let bad = 0
const ok = (what, good, more = '') => { if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${more ? ` (${more})` : ''}`) }
const quiet = () => {}, none = () => ({ left: 0, right: 0, up: 0, down: 0, focus: false, to: null, drag: null })
const live = (s) => s.live.reduce((a, b) => a + b, 0)

{ // nothing stops the gun
  const counts = new Set()
  for (let held = 0; held < 128; held++) {
    const s = newRun(DIFFICULTIES.Medium), hands = { ...none(), left: held & 1, right: (held >> 1) & 1, up: (held >> 2) & 1, down: (held >> 3) & 1, focus: !!(held & 16) }
    let shots = 0
    for (let n = 0; n < 600; n++) { s.invuln = 999; if (held & 32) hands.to = [n % W, 500]; if (held & 64) hands.drag = [Math.sin(n), 1]; step(s, hands, (what) => { if (what === 'shot') shots++ }) }
    counts.add(shots)
  }
  ok('the plane shoots the same with all 128 ways to hold keys, mouse and finger', counts.size === 1 && counts.has(100), `${[...counts].join(', ')} volleys in ten seconds`)
}
{ // speed
  const go = (focus, how) => { const s = newRun(DIFFICULTIES.Medium), x = s.px; s.invuln = 9999; for (let n = 0; n < 20; n++) step(s, { ...none(), focus, ...how }, quiet); return Math.abs(s.px - x) }
  ok('focus is slower, with keys and with the mouse', Math.abs(go(false, { left: 1 }) - 20 * FAST) < 1e-6 && Math.abs(go(true, { left: 1 }) - 20 * SLOW) < 1e-6 && Math.abs(go(false, { to: [0, 630] }) - 20 * FAST) < 1e-6)
  const s = newRun(DIFFICULTIES.Medium); for (let n = 0; n < 300; n++) { s.invuln = 999; step(s, { ...none(), to: [100, 400] }, quiet) }
  ok('the plane comes to rest at the pointer', Math.hypot(s.px - 100, s.py - 400) < 0.01)
}
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) { // kinds of ink, one more with each landscape
  const kinds = []; let turns = 0, wide = true, aims = 0, thrown = 0, least = Infinity, since = 0
  for (let wave = 1; wave <= GOAL; wave++) {
    const s = newRun(cfg), seen = new Set(); s.wave = wave
    for (let n = 0; n < 3000; n++) {
      s.invuln = 999; s.boss.hp = 600; seen.add(s.boss.pattern)
      step(s, none(), (what, a) => { if (what === 'turns') turns++; if (what === 'aims') { aims++; since = s.t } if (what === 'volley' && a === 'aimed') { thrown++; least = Math.min(least, (s.t - since) * DT) } })
      wide &&= s.boss.x > 90 && s.boss.x < W - 90 && s.boss.y > 60 && s.boss.y < 140
    }
    kinds.push(seen.size); if ([...seen].join() !== PATTERNS.slice(0, seen.size).join()) wide = false
  }
  ok(`${mode}: every four seconds another kind of ink, and one more with each landscape`, wide && turns === GOAL * Math.floor(3000 / Math.ceil((LASTS + 0.01) / DT)) && kinds.at(-1) === cfg.patternsUnlocked && kinds.every((k, i) => !i || k >= kinds[i - 1]), `kinds ${kinds.join(' ')}`)
  ok(`${mode}: it takes aim before it throws at the plane`, thrown > 0 && aims >= thrown && least >= inkOf(newRun(cfg)).aimed.warn - DT * 2, `${Math.round(least)} ms before`)
}
{ // hits
  const s = newRun(DIFFICULTIES.Medium), all = planesOf(s.cfg), safe = inkOf(s).safe; s.invuln = 0
  const put = (dx) => { s.live[1000] = 1; s.near[1000] = 0; s.x[1000] = s.px + dx; s.y[1000] = s.py; s.vx[1000] = s.vy[1000] = 0; s.r[1000] = 6; s.live[1001] = 1; s.x[1001] = 30; s.y[1001] = 700; s.r[1001] = 5; s.vx[1001] = s.vy[1001] = 0 }
  put(8); const was = s.score; step(s, none(), quiet); step(s, none(), quiet)
  ok('close by pays two points, once', s.lives === all && s.graze === 1 && s.score === was + 2)
  put(7); step(s, none(), quiet); ok('a touch costs a plane and clears the air', s.lives === all - 1 && live(s) === 0 && s.invuln === safe)
  put(0); step(s, none(), quiet); ok('then nothing hits for a while', s.lives === all - 1, `${safe} ms`)
  s.lives = 1; s.invuln = 0; put(0); let n = 0; while (!s.over && n++ < 50) step(s, none(), quiet); ok('the last plane ends the run', s.over && s.lives === 0, `${n} steps`)
  const t = newRun(DIFFICULTIES.Medium); t.wave = GOAL; t.lives = 0; t.ends = 5; t.boss.hp = 1; t.shot[0] = 1; t.sx[0] = t.boss.x; t.sy[0] = t.boss.y + 13; n = 0; while (!t.over && !t.won && n++ < 400) step(t, none(), quiet); ok('a figure that falls with the last plane still counts', t.won && t.lives === 1)
}
{ // splash and clear water
  const s = newRun(DIFFICULTIES.Hard); for (let n = 0; n < 200; n++) step(s, none(), quiet)
  const hp = s.boss.hp, had = live(s), done = splash(s, quiet)
  ok('a splash washes everything away and hurts the figure', done && had > 20 && live(s) === 0 && s.boss.hp === hp - 80 && s.invuln === 1500 && s.bombs === 1); splash(s, quiet); ok('without one left nothing happens', !splash(s, quiet))
  let falls = 0, caught = 0, left = -1
  for (let n = 0; n < 6000; n++) { s.lives = 3; s.boss.hp = 600; const to = s.rain ? [s.rain.x, s.rain.y] : [60, 660]; step(s, { ...none(), to }, (what) => { if (what === 'rains') falls++; if (what === 'caught') caught++ }); if (caught && left < 0) left = live(s) }
  ok('clear water falls now and then, and washes the air for who catches it', falls >= 4 && caught >= falls - 1 && left === 0, `${caught} of ${falls} in 100 seconds`)
}
{ // the brush
  const s = newRun(DIFFICULTIES.Hard); let told = 0, off = 0, falls = 0, wrong = 0, since = 0, least = Infinity; s.wave = 4
  for (let n = 0; n < 12000; n++) {
    s.invuln = 0; s.boss.hp = 600; s.lives = 3; s.px = (n * 7) % W; s.py = 690; s.live.fill(0); s.rain = null
    let how = ''
    step(s, none(), (what, a) => { if (what === 'hit') how = a; if (what === 'warns') { told = s.beam.x; since = s.t } if (what === 'turns' && a === 'beam') { falls++; off = Math.max(off, Math.abs(s.beam.x - told), Math.abs(s.beam.x - bossAt(s.t)[0]) - 60); least = Math.min(least, (s.t - since) * DT) } })
    if ((how === 'beam') !== (s.beam.on && Math.abs(s.px - s.beam.x) < BEAM_W / 2) && how !== 'drop') wrong++
  }
  ok('the brush falls where the dashed lines announce it', falls > 5 && off < 3 && least >= 950, `${falls} times, ${Math.round(least)} ms before`); ok('and hits only in its lane', !wrong)
}
{ // the win, and on without an end
  const s = newRun(DIFFICULTIES.Easy), said = []; let odd = 0, earned = 0; s.lives = 3
  const tell = (what, a) => { if (what === 'struck') earned += 5; if (what === 'felled') earned += 3000; if (what === 'grazed') earned += a * 4; if (what === 'home') earned += a * HOME; if (['home', 'won', 'mended'].includes(what)) said.push(what) }
  for (let n = 0; n < 40000 && !s.won; n++) { s.invuln = 999; step(s, { ...none(), to: [s.boss.x, 600] }, tell) }
  ok('the fifth figure is the win, lost planes come back one by one, points add up', s.won && s.wave === GOAL && said.join() === 'mended,mended,home,won' && s.lives === 5 && Math.abs(earned - s.score) < 1e-6, said.join(', '))
  const t = s.t; step(s, none(), quiet); ok('then everything stands still', s.t === t)
  flyOn(s); for (let n = 0; n < 9000 && s.wave < 8; n++) { s.invuln = 999; step(s, { ...none(), to: [s.boss.x, 600] }, tell); if (s.won || s.finale) odd++ }
  ok('and from there it goes on, without another end', s.wave === 8 && !odd && !s.over)
}
const SHARP = { late: 0, every: 3, sees: 40, off: 0, wild: 0, forgets: 0 }, share = (list) => Math.round((100 * list.filter((f) => f.won).length) / list.length)
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
const AIMS = { Easy: [80, 100], Medium: [30, 70], Hard: [1, 60] }
console.log('\n          player    won   minutes  planes left  splashes left')
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) for (const [who, eyes] of [['person', PERSON], ['beginner', BEGINNER], ['sharp', SHARP]]) {
  const all = Array.from({ length: who === 'sharp' ? 5 : 100 }, (_, i) => fly(rules, cfg, dice(101 + i * 7919), eyes)), won = share(all), home = all.filter((f) => f.won)
  console.log(`${mode.padEnd(9)} ${who.padEnd(9)} ${`${won} %`.padEnd(6)}${middle(all.map((f) => f.minutes)).toFixed(1).padEnd(9)}${String(home.length ? middle(home.map((f) => f.lives)) : '-').padEnd(13)}${middle(all.map((f) => f.splashes))}`)
  if (who === 'person' && (won < AIMS[mode][0] || won > AIMS[mode][1])) { bad++; console.log(`FAIL ${mode} should be won by ${AIMS[mode].join(' to ')} % of the people`) }
  if (who === 'beginner' && mode === 'Easy' && won < 80) { bad++; console.log('FAIL a beginner should win Easy') }
}
console.log(bad ? `\n${bad} failed` : '\nall good')
process.exit(bad ? 1 : 0)

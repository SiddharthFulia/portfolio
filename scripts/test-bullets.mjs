// Plays Bullet Hell without a picture: node scripts/test-bullets.mjs
// The plane shoots whatever is held, each difficulty throws only its own kinds
// of ink, hits, grazing, splash and brush do what the rules say, and a simple
// player gets past the first figures.
import { BEAM_W, DIFFICULTIES, DT, FAST, H, LASTS, LIVES, MOST, PATTERNS, SLOW, W, bossAt, newRun, splash, step } from '../src/pages/arcade/bullet-hell/rules.js'

let bad = 0
const ok = (what, good, more = '') => { if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${more ? ` (${more})` : ''}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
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
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) { // kinds of ink
  const s = newRun(cfg), seen = new Set(); let last = '', turns = 0, wide = true
  for (let n = 0; n < 3000; n++) { s.invuln = 999; s.boss.hp = 600; step(s, none(), (what, a) => { if (what === 'turns') turns++ }); if (s.boss.pattern !== last) seen.add(last = s.boss.pattern); wide &&= s.boss.x > 90 && s.boss.x < W - 90 && s.boss.y > 60 && s.boss.y < 140 }
  ok(`${mode}: its kinds of ink, every four seconds another`, [...seen].join() === PATTERNS.slice(0, cfg.patternsUnlocked).join() && turns === Math.floor(3000 / Math.ceil((LASTS + 0.01) / DT)) && wide, [...seen].join(', '))
}
{ // hits
  const s = newRun(DIFFICULTIES.Medium); s.invuln = 0
  const put = (dx) => { s.live[1000] = 1; s.near[1000] = 0; s.x[1000] = s.px + dx; s.y[1000] = s.py; s.vx[1000] = s.vy[1000] = 0; s.r[1000] = 5; s.live[1001] = 1; s.x[1001] = 30; s.y[1001] = 700; s.r[1001] = 5; s.vx[1001] = s.vy[1001] = 0 }
  put(8.5); const was = s.score; step(s, none(), quiet); step(s, none(), quiet)
  ok('close by pays two points, once', s.lives === LIVES && s.graze === 1 && s.score === was + 2)
  put(7.5); step(s, none(), quiet); ok('a touch costs a plane and clears the air', s.lives === LIVES - 1 && live(s) === 0 && s.invuln === 2000)
  put(0); step(s, none(), quiet); ok('then nothing hits for two seconds', s.lives === LIVES - 1)
  s.lives = 1; s.invuln = 0; put(0); let n = 0; while (!s.over && n++ < 50) step(s, none(), quiet); ok('the last plane ends the run', s.over && s.lives === 0, `${n} steps`)
}
{ // splash
  const s = newRun(DIFFICULTIES.Hard); for (let n = 0; n < 100; n++) step(s, none(), quiet)
  const hp = s.boss.hp, had = live(s), done = splash(s, quiet)
  ok('a splash washes everything away and hurts the figure', done && had > 100 && live(s) === 0 && s.boss.hp === hp - 80 && s.invuln === 1500 && s.bombs === 0); ok('without one left nothing happens', !splash(s, quiet))
}
{ // the brush
  const s = newRun(DIFFICULTIES.Hard); let told = 0, off = 0, falls = 0, wrong = 0
  for (let n = 0; n < 12000; n++) {
    s.invuln = 0; s.boss.hp = 600; s.lives = 3; s.px = (n * 7) % W; s.py = 690; s.live.fill(0)
    const b = s.boss, left = LASTS - b.patternT; if (b.pattern === 'aimed' && left > 200 && left < 220) told = bossAt(s.t + left / DT + 2)[0] + Math.sin(s.beam.phase + DT * 0.0006) * 120
    let how = ''
    step(s, none(), (what, a) => { if (what === 'hit') how = a; if (what === 'turns' && a === 'beam') { falls++; off = Math.max(off, Math.abs(s.beam.x - told)) } })
    if ((how === 'beam') !== (s.beam.on && Math.abs(s.px - s.beam.x) < BEAM_W / 2) && how !== 'drop') wrong++
  }
  ok('the brush falls where the dashed lines announce it', falls > 5 && off < 3, `${falls} times, at most ${off.toFixed(1)} beside`); ok('and hits only in its lane', !wrong)
}
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) { // a simple player: goes where the least ink is about to be
  const waves = [], runs = 6; let steps = 0, odd = 0
  for (let g = 0; g < runs; g++) {
    const any = dice(31 + g * 77), s = newRun(cfg), hands = none(); let n = 0, earned = 0
    const tell = (what, a) => { if (what === 'struck') earned += 5; if (what === 'felled') earned += 3000; if (what === 'grazed') earned += a * 2 * cfg.grazeMult; if (what === 'arrives' && s.boss.hpMax !== 400 + a * 200) odd++ }
    while (!s.over && n++ < 9000) {
      if (n % 3 === 0) {
        let least = Infinity, pick = [0, 0]
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) {
          let risk = Math.abs(s.px + dx * 30 - s.boss.x) * 0.004 + Math.abs(s.py + dy * 30 - 560) * 0.0012
          for (let i = 0; i < MOST; i++) if (s.live[i]) for (const t of [4, 9, 15]) { const d = Math.hypot(s.x[i] + s.vx[i] * t - Math.max(12, Math.min(W - 12, s.px + dx * FAST * t)), s.y[i] + s.vy[i] * t - Math.max(20, Math.min(H - 20, s.py + dy * FAST * t))); if (d < 26) risk += ((26 - d) / 26) ** 2 * 6 / t }
          if (s.beam.on && Math.abs(s.px + dx * 40 - s.beam.x) < 46) risk += 4
          if (risk < least) { least = risk; pick = [dx, dy] }
        }
        Object.assign(hands, { left: pick[0] < 0 ? 1 : 0, right: pick[0] > 0 ? 1 : 0, up: pick[1] < 0 ? 1 : 0, down: pick[1] > 0 ? 1 : 0 })
      }
      if (s.lives === 1 && s.invuln <= 0 && live(s) > 150 && any() < 0.02) splash(s, tell)
      step(s, hands, tell, any)
    }
    if (Math.abs(earned - s.score) > 1e-6) odd++
    steps += n; waves.push(s.wave)
  }
  ok(`${mode}: points add up, and a simple player gets past the crane`, !odd && Math.max(...waves) > 1, `waves ${waves.join(' ')}, ${steps} steps`)
}
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)

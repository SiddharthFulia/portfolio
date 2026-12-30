// Plays Centipede (src/pages/arcade/centipede) with the rules of the game and a
// player who walks under the lowest part and shoots. No browser and no build.
//
//   node scripts/test-centipede.mjs
import { COLS, DIFFICULTIES, EXTRA_AT, FEW, LIVES, PAYS, ROWS, SPEED, ZONE, every, newRun, parts, step } from '../src/pages/arcade/centipede/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const quiet = { left: false, right: false, up: false, down: false, fire: false, to: null }, none = () => {}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]

function play(cfg, seed, { most = 400000, each = none } = {}) {
  const any = dice(seed + 3), s = newRun(cfg, dice(seed * 7919)), h = { ...quiet, fire: true }, told = {}
  let i = 0
  for (; i < most && !s.over; i++) {
    if (i % 5 === 0) {
      const all = [...s.worms.flat(), ...(s.spider ? [s.spider] : []), ...(s.flea ? [s.flea] : [])], risk = all.find((p) => Math.hypot(p.x - s.me.x, p.y - s.me.y) < 3), low = all.sort((a, b) => b.y - a.y)[0]
      if (risk && any() < 0.8) { h.left = risk.x > s.me.x; h.right = !h.left; h.down = risk.y < s.me.y; h.up = !h.down } else if (low) { h.left = low.x < s.me.x - 0.3; h.right = low.x > s.me.x + 0.3; h.up = false; h.down = true }
    }
    step(s, h, (what, ...more) => { told[what] = (told[what] ?? 0) + 1; each(s, what, i, ...more) })
  }
  return { s, told, seconds: i / 60 }
}

/* ── Whole runs ──────────────────────────────────── */
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const runs = Array.from({ length: 30 }, (_, k) => play(cfg, k + 1))
  ok(`${mode}: every run ends with the last beetle`, runs.every(({ s }) => s.over && !s.lives && s.why))
  ok(`${mode}: a wave can be cleared`, runs.some(({ s }) => s.wave > 1), `middle: wave ${middle(runs.map(({ s }) => s.wave))}, ${middle(runs.map(({ s }) => s.score))} points, ${Math.round(middle(runs.map((r) => r.seconds)))} s`)
}
{
  let lost = 0, twice = 0, quick = 0
  for (let k = 1; k <= 120; k++) { let last = -999; play(DIFFICULTIES.Medium, k, { each: (s, what, i) => { if (what !== 'lose') return; lost++; if (i === last) twice++; else if (i - last < 100) quick++; last = i } }) }
  ok('one hit costs one beetle', !twice, `${lost} lost`)
  ok('and the next one is not lost as it comes in', !quick)
}

/* ── Scenes ──────────────────────────────────────── */
const scene = (worm = []) => { const s = newRun(DIFFICULTIES.Medium, dice(4)); s.any = () => 0.5; s.field = s.field.map((row) => row.map(() => 0)); s.field[1].fill(4); s.spiderIn = s.scorpionIn = s.fleaIn = 1e9; s.worms = [worm.length ? worm : [{ x: 2, y: 3, dir: 1, head: true, plunge: false }]]; return s }
const row = (n, x, y, dir = 1) => Array.from({ length: n }, (_, i) => ({ x: x - i * dir, y, dir, head: !i, plunge: false }))
const run = (s, n, hands = quiet, tell = none) => { for (let i = 0; i < n; i++) step(s, hands, tell) }
const shootAt = (s, x, y) => { s.shots.push({ x, y: y + 0.9 }); const was = s.score; run(s, 1); return s.score - was }
{
  const s = scene(row(7, 12, 5)); ok('a part in the middle pays 10 and leaves a mushroom', shootAt(s, 9, 5) === PAYS.body && s.field[5][9] === 4)
  ok('the centipede falls in two, each with a head', s.worms.length === 2 && s.worms.every((w) => w[0].head) && parts(s) === 6)
  ok('a head pays 100', shootAt(s, s.worms[0][0].x, s.worms[0][0].y) === PAYS.head)
}
{
  const s = scene(); s.field[8][5] = 4; const paid = [1, 2, 3, 4].map(() => shootAt(s, 5, 8)); ok('a mushroom takes four shots and pays 1', paid.join('') === '0001' && !s.field[8][5])
}
{
  const s = scene(row(4, 10, 6)); s.field[6][12] = 2; run(s, every(s) * 2); const [h] = s.worms[0]; ok('in front of a mushroom it goes down and turns', h.x === 11 && h.y === 7 && h.dir === -1)
  const p = scene(row(4, 10, 6)); p.field[6][11] = -4; run(p, every(p) * 6); ok('a poisoned one sends it straight down', p.worms[0][0].x === 10 && p.worms[0][0].y === 12); run(p, every(p) * 30); ok('to the bottom, no further', p.worms[0][0].y <= ROWS - 2)
}
{
  const s = scene(row(3, 5, ROWS - 2)); s.me = { x: 28, y: ZONE + 1 }; let top = ROWS, low = 0; for (let i = 0; i < 6000; i++) { s.me.x = 28; s.me.y = ROWS - 1.5; const h = s.worms[0][0]; if (Math.abs(h.x - 28) < 3) s.me.x = 14; top = Math.min(top, h.y); low = Math.max(low, h.y); run(s, 1) }
  ok('down there it goes up and down in your zone', top === ZONE && low === ROWS - 2, `rows ${top} to ${low}`)
}
for (const [far, pays] of [[1.5, 900], [3, 600], [5, 300]]) { const s = scene(); s.spider = { x: s.me.x, y: s.me.y - far, vx: 0, vy: 0, munch: 0 }; ok(`the spider pays ${pays} from ${far} cells away`, shootAt(s, s.me.x, s.me.y - far) === pays) }
{
  const s = scene(); s.field[1] = s.field[1].map((v, x) => (x < FEW - 1 ? v : 0)); s.fleaIn = 1; run(s, 1); ok('few mushrooms: a flea comes', Boolean(s.flea))
  const was = s.score; shootAt(s, s.flea.x, s.flea.y); ok('its first hit makes it twice as fast', s.flea.speed === 0.24 && s.score === was); shootAt(s, s.flea.x, s.flea.y); ok('the second one pays 200', !s.flea && s.score - was === PAYS.flea)
}
{
  const s = scene(); s.scorpionIn = 1; run(s, 1); const { y } = s.scorpion; s.field[y][6] = 3; run(s, 70); ok('the scorpion poisons what it touches', s.field[y][6] === -3); ok('and pays 1,000', shootAt(s, s.scorpion.x, y) === PAYS.scorpion)
}
{
  const s = scene(); s.score = EXTRA_AT - 1; s.field[8][5] = 1; shootAt(s, 5, 8); ok('one more beetle at 12,000 points', s.lives === LIVES + 1); s.score += 20000; run(s, 5); ok('only once', s.lives === LIVES + 1)
  const b = scene(); b.score = EXTRA_AT - 1; b.lives = 1; b.field[8][5] = 1; b.spider = { x: b.me.x, y: b.me.y, vx: 0, vy: 0, munch: 0 }; shootAt(b, 5, 8); ok('also when the last one is lost in the same moment: the run goes on', !b.over && b.lives === 1)
}
{
  const a = scene(), b = scene(); run(a, 30, { ...quiet, right: true }); run(b, 30, { ...quiet, to: [COLS + 9, ROWS - 2] }); ok('the mouse moves the beetle no faster than the keys', Math.abs(a.me.x - b.me.x) < 1e-9 && Math.abs(a.me.x - COLS / 2 - 30 * SPEED) < 1e-9)
  run(a, 200, { ...quiet, left: true, up: true }); ok('it stays on its path', a.me.x === 0 && a.me.y === ZONE + 0.5)
  const c = scene(); run(c, 61, { ...quiet, fire: true }); ok('holding Space goes on shooting', c.fired === 11, `${c.fired} shots in a second`)
}
{
  const s = scene(); s.worms = [row(1, 9, 5)]; shootAt(s, 9, 5); ok('the next centipede is one part longer', s.wave === 2 && parts(s) === DIFFICULTIES.Medium.centLength + 1)
}
console.log(failed ? `${failed} FAILED` : 'all fine')
process.exit(failed ? 1 : 0)

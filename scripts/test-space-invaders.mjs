// Plays Space Invaders (src/pages/arcade/space-invaders) with the rules of the
// game and a careless player who dodges some bombs. No browser and no build.
//
//   node scripts/test-space-invaders.mjs
import { ALL, BUNKER_Y, CELL_H, CELL_W, DIFFICULTIES, GUN_W, GUN_Y, PIECE, SAFE, UFO_PAYS, W, left, newRun, step, toWave } from '../src/pages/arcade/space-invaders/rules.js'

let failed = 0
const ok = (what, right, more = '') => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`) }
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const quiet = { left: false, right: false, to: null, fire: false }, none = () => {}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]

function play(cfg, seed, { most = 200000, each = none } = {}) {
  const any = dice(seed + 3), s = newRun(cfg, dice(seed * 7919)), hands = { ...quiet, fire: true }, told = {}
  let i = 0
  for (; i < most && !s.over; i++) {
    if (i % 8 === 0) {
      const mid = s.gun.x + GUN_W / 2, bomb = s.bombs.find((b) => b.y > 400 && Math.abs(b.x - mid) < 36), low = s.aliens.filter((a) => a.alive).sort((a, b) => b.y - a.y || Math.abs(a.x - mid) - Math.abs(b.x - mid))[0]
      const d = bomb && any() < 0.85 ? mid - bomb.x || 1 : (low?.x ?? mid) + CELL_W / 2 - mid + s.dir * 30
      hands.left = d < -8; hands.right = d > 8
    }
    step(s, hands, (what) => { told[what] = (told[what] ?? 0) + 1 })
    each(s)
  }
  return { s, told, seconds: i / 60 }
}

/* ── Whole runs ──────────────────────────────────── */
for (const [mode, cfg] of Object.entries(DIFFICULTIES)) {
  const runs = Array.from({ length: 40 }, (_, k) => play(cfg, k + 1))
  ok(`${mode}: every run ends, by the last cannon or a landing`, runs.every(({ s }) => s.over && (s.lives === 0 || s.landed)))
  // On Hard this careless player comes close, and no further.
  const most = mode === 'Hard' ? 30 : ALL
  ok(`${mode}: ${most} of the first wave can be shot`, runs.some(({ s }) => s.hits >= most), `middle: wave ${middle(runs.map(({ s }) => s.wave))}, ${middle(runs.map(({ s }) => s.score))} points, ${Math.round(middle(runs.map((r) => r.seconds)))} s`)
}
{
  let side = true, two = true
  play(DIFFICULTIES.Hard, 5, { each: (s) => { side &&= s.aliens.every((a) => !a.alive || (a.x >= 20 && a.x + CELL_W <= W - 20)) && s.gun.x >= 20 && s.gun.x <= W - GUN_W - 20; two &&= s.shots.length <= 2 } })
  ok('nobody leaves the field, and never more than two shots', side && two)
}

/* ── What a hit does ─────────────────────────────── */
const scene = (wave = 1, cfg = DIFFICULTIES.Medium) => { const s = newRun({ ...cfg, shootChance: -9, stepBase: 9999 }, dice(4)); if (wave > 1) toWave(s, wave); s.ufoIn = 1e9; return s }
const at = (s, r, c) => s.aliens.find((a) => a.r === r && a.c === c)
const shoot = (s, x, y, tell = none) => { s.shots.push({ x, y: y + 8 }); step(s, quiet, tell) }
{
  const s = scene(), pays = []
  for (let r = 4; r >= 0; r--) { const was = s.score, a = at(s, r, 3); shoot(s, a.x + 21, a.y + 20); pays.push(s.score - was) }
  ok('rows pay 10, 10, 20, 20, 30 from below', pays.join() === '10,10,20,20,30' && left(s) === ALL - 5, pays.join())
  const was = s.score
  s.ufo = { x: 400, y: 50, vx: 2 }; shoot(s, 402, 50)
  ok('the saucer pays 50, 100, 150 or 300', UFO_PAYS.includes(s.score - was) && !s.ufo, s.score - was)
}
{
  const s = scene(), b = s.bunkers[0], sum = () => s.bunkers.flatMap((o) => o.cells.flat()).reduce((x, y) => x + y, 0), full = sum(), tell = []
  shoot(s, b.x + 40, b.y + 6 * PIECE - 3 - 20, (...a) => tell.push(a))
  ok('a shot breaks something out of a bunker and stops there', sum() < full && !s.shots.length && tell.some(([w]) => w === 'wall'))
  const now = sum()
  s.bombs.push({ x: s.bunkers[1].x + 30, y: BUNKER_Y - 1, vx: 0, sway: 0 }); step(s, quiet, none)
  ok('so does a bomb', sum() < now && !s.bombs.length)
  toWave(s, 2); ok('a new wave brings new bunkers', sum() === full)
}
{
  const s = scene(), bomb = () => s.bombs.push({ x: s.gun.x + 20, y: GUN_Y - 1, vx: 0, sway: 0 })
  bomb(); step(s, quiet, none); ok('a bomb costs a cannon', s.lives === 2)
  bomb(); for (let i = 0; i < 20; i++) step(s, quiet, none)
  ok('then nothing hurts for a second and a half', s.lives === 2 && s.gun.safe > 0)
  s.bombs = []; for (let i = 0; i < SAFE; i++) step(s, quiet, none)
  bomb(); step(s, quiet, none); bomb(); ok('and after it again', s.lives === 1)
  s.gun.safe = 0; s.bombs = []; bomb(); step(s, quiet, none); ok('the last one ends the run', s.over && s.lives === 0 && !s.landed)
}
{
  const s = scene(); at(s, 4, 0).y = GUN_Y - 20 - CELL_H + 1; step(s, quiet, none)
  ok('one that reaches the ground ends the run at once', s.over && s.landed && s.lives === 3)
}
{
  const s = scene(3, DIFFICULTIES.Medium); s.gun.x = 500; s.bombs.push({ x: 200, y: 100, vx: 0, sway: 0, smart: true })
  for (let i = 0; i < 80; i++) step(s, quiet, none)
  ok('a violet bomb turns towards the cannon', s.bombs[0].x > 230, Math.round(s.bombs[0].x))
}
{
  const s = scene(), told = []; for (const a of s.aliens) a.alive = a.r === 0 && a.c === 0
  const a = at(s, 0, 0); shoot(s, a.x + 20, a.y + 20, (w) => told.push(w)); step(s, quiet, (w) => told.push(w))
  ok('the last one brings the next wave', s.wave === 2 && left(s) === ALL && told.includes('wave'))
}
{
  const a = newRun(DIFFICULTIES.Medium, dice(9)), b = newRun(DIFFICULTIES.Medium, dice(9))
  for (let i = 0; i < 300; i++) { step(a, { ...quiet, right: i < 40 }, none); step(b, { ...quiet, to: i < 40 ? 9999 : null }, none) }
  ok('the mouse drives no faster than the keys', a.gun.x === b.gun.x, a.gun.x)
}
console.log(failed ? `${failed} FAILED` : 'all fine')
process.exit(failed ? 1 : 0)

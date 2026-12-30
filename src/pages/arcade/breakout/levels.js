// The twenty levels of Breakout: five in each of four halls. A number in a
// layout is how many hits that block of glass takes, 0 is a gap. `times` are the
// seconds for the third star on Easy, Medium and Hard: what an ordinary player
// needs, as scripts/test-breakout.mjs plays it.
export const ROWS = 6, COLS = 12

const fill = (hits) => Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => hits(r, c)))
const off = (v, middle) => Math.abs(v - middle)

export const LEVELS = [
  /* ── Morning hall ──────────────────────────── */
  { name: 'The wall', times: [170, 210, 290], grid: fill((r) => 1 + Math.floor(r / 2)) },
  { name: 'The chessboard', times: [110, 130, 160], grid: fill((r, c) => ((r + c) % 2 === 0 ? 1 + (r % 3) : 0)) },
  { name: 'The funnel', times: [240, 270, 350], grid: fill((r, c) => (c >= r && c < COLS - r ? 1 + r : 0)) },
  { name: 'The keystone', times: [400, 370, 470], grid: fill((r, c) => (c < r + 1 || c >= COLS - r - 1 ? 0 : 1 + (ROWS - r))) },
  { name: 'Three shelves', times: [200, 200, 260], grid: fill((r) => (r < 3 ? 2 + r : 0)) },
  /* ── Sea hall ──────────────────────────────── */
  { name: 'The cross', times: [130, 140, 180], grid: fill((r, c) => (c === 6 || c === 5 || r === 3 ? 2 : 0)) },
  { name: 'Slanting rain', times: [90, 100, 110], grid: fill((r, c) => ((r + c) % 3 === 0 ? 1 + (r % 3) : 0)) },
  { name: 'Two fangs', times: [130, 130, 150], grid: fill((r, c) => (c % 6 >= r && 5 - (c % 6) >= r ? 1 + r : 0)) },
  { name: 'The shield', times: [230, 240, 320], grid: fill((r, c) => (off(c, 5.5) + r * 0.8 < 5.5 ? 2 + Math.floor(r / 2) : 0)) },
  { name: 'The waves', times: [220, 260, 370], grid: fill((r, c) => 1 + ((c + r) % 4)) },
  /* ── Evening hall ──────────────────────────── */
  { name: 'Four towers', times: [150, 170, 220], grid: fill((r, c) => (c % 3 !== 0 ? 2 : 0)) },
  { name: 'The diamond', times: [280, 320, 420], grid: fill((r, c) => (off(r, 2.5) + off(c, 5.5) * 0.6 < 3 ? 2 + r : 0)) },
  { name: 'Layer cake', times: [200, 210, 300], grid: fill((r) => (r % 2 === 0 ? 3 : 1)) },
  { name: 'The letterbox', times: [250, 290, 400], grid: fill((r, c) => (r === 2 && c > 3 && c < 8 ? 0 : 2 + (r % 3))) },
  { name: 'Candy stripes', times: [120, 130, 160], grid: fill((r, c) => ((c + r) % 4 < 2 ? 2 : 0)) },
  /* ── Moon hall ─────────────────────────────── */
  { name: 'The thick wall', times: [320, 390, 540], grid: fill((r) => 3 + Math.floor(r / 2)) },
  { name: 'The colonnade', times: [220, 280, 370], grid: fill((r, c) => (r < 2 || r > 3 ? 3 : c % 2 === 0 ? 3 : 0)) },
  { name: 'The hook', times: [140, 160, 200], grid: fill((r, c) => (((r === 0 || r === ROWS - 1) && c >= 1 && c <= 10) || (c === 1 && r > 0 && r < ROWS - 1) ? 3 : 0)) },
  { name: 'The envelope', times: [160, 160, 220], grid: fill((r, c) => (r === c || r + c === COLS - 1 || r === 0 ? 4 : 0)) },
  { name: 'The last wall', times: [400, 480, 680], grid: fill(() => 5) },
]

export const PER_HALL = 5
export const hallOf = (level) => Math.floor(level / PER_HALL)

// More rows than six (Hard, Custom) begin the layout again from the top.
export const rowsOf = (cfg) => Math.max(3, Math.min(10, Math.round(cfg.brickRows || ROWS)))
export const hitsAt = (level, r, c) => LEVELS[level].grid[r % ROWS][c]

export const timeFor = (level, cfg) => LEVELS[level].times[rowsOf(cfg) < 6 ? 0 : rowsOf(cfg) < 8 ? 1 : 2]

export const hitsIn = (level, rows) => {
  let sum = 0
  for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) sum += hitsAt(level, r, c)
  return sum
}

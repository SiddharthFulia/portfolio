// The Game of Life without a picture: the grid, one generation, the known patterns
// and the grid as a text for a link.
//   const life = newLife(80, 50)
//   advance(life, LIFE_RULES[0], true)     one generation; true: the edges are joined

export const DIFFICULTIES = {
  Easy:   { initialDensity: 0.15, ruleVariant: 0, gridScale: 0.5, wrapToroidal: 1 },
  Medium: { initialDensity: 0.30, ruleVariant: 0, gridScale: 1.0, wrapToroidal: 1 },
  Hard:   { initialDensity: 0.45, ruleVariant: 1, gridScale: 1.5, wrapToroidal: 0 },
}

export const BASE = [80, 50] // cells across and down, times the scale of the preset
export const sizeOf = (scale) => BASE.map((n) => Math.round(n * scale))

// How many neighbours bring a cell to life, and with how many it stays alive.
// `dying`: a cell that died rests for one generation before it can be born again.
export const LIFE_RULES = [
  { name: 'Conway B3/S23', birth: [3], survive: [2, 3] },
  { name: 'Highlife B36/S23', birth: [3, 6], survive: [2, 3] },
  { name: 'Seeds B2/S', birth: [2], survive: [] },
  { name: "Brian's Brain B2/S/3", birth: [2], survive: [], dying: true },
]
export const FADE = 8 // generations until the trace of a dead cell is gone

// alive 0 or 1; age in generations (a dead cell with an age rests); trace counts
// down from FADE; before is `alive` one generation ago; odd counts the cells that
// are not as they were two generations ago.
export const newLife = (cols, rows) => ({ cols, rows, gen: 0, count: 0, born: 0, died: 0, odd: 0, alive: new Uint8Array(cols * rows), before: new Uint8Array(cols * rows), age: new Uint16Array(cols * rows), trace: new Uint8Array(cols * rows) })

export function advance(life, rule, joined) {
  const { cols, rows, age, trace } = life, now = life.alive, next = life.before
  const born = [], stays = []
  for (let n = 0; n <= 8; n++) { born[n] = rule.birth.includes(n) ? 1 : 0; stays[n] = rule.survive.includes(n) ? 1 : 0 }
  life.count = life.born = life.died = life.odd = 0
  for (let y = 0; y < rows; y++) {
    const up = y ? y - 1 : joined ? rows - 1 : -1, down = y < rows - 1 ? y + 1 : joined ? 0 : -1
    for (let x = 0; x < cols; x++) {
      const left = x ? x - 1 : joined ? cols - 1 : -1, right = x < cols - 1 ? x + 1 : joined ? 0 : -1
      let n = 0
      for (const row of [up, y, down]) {
        if (row < 0) continue
        const at = row * cols
        if (left >= 0) n += now[at + left]
        if (row !== y) n += now[at + x]
        if (right >= 0) n += now[at + right]
      }
      const i = y * cols + x, live = now[i], is = live ? stays[n] : age[i] ? 0 : born[n]
      if (next[i] !== is) life.odd++
      next[i] = is
      if (is) {
        age[i] = live ? Math.min(age[i] + 1, 65535) : 1
        life.count++
        if (!live) life.born++
      } else {
        age[i] = live && rule.dying ? 1 : 0
        if (live) { trace[i] = FADE; life.died++ } else if (trace[i]) trace[i]--
      }
    }
  }
  life.alive = next
  life.before = now
  life.gen++
}

// Small first tasks, for cells laid by hand on an empty stone. `own` says how many
// were laid, how many generations ago, and whether anything has changed since.
export const TASKS = [
  { id: 'still', text: 'clear the stone, then paint a shape that never changes.' },
  { id: 'blink', text: 'paint a shape that blinks for ever.' },
  { id: 'grow', text: 'let ten cells or fewer grow to 100.' },
]
export const solved = ({ count, born, odd }, own) => [
  own.steps > 1 && !own.changed && count > 0 && 'still',
  own.steps > 2 && born > 0 && !odd && 'blink',
  own.laid <= 10 && count >= 100 && 'grow',
].filter(Boolean)

export function put(life, x, y, on) {
  const i = y * life.cols + x
  life.count += on - life.alive[i]
  life.alive[i] = on
  life.age[i] = on
}
export function clear(life) {
  for (const list of [life.alive, life.before, life.age, life.trace]) list.fill(0)
  life.gen = life.count = 0
}
export function scatter(life, density) {
  clear(life)
  for (let i = 0; i < life.alive.length; i++) if (Math.random() < density) { life.alive[i] = life.age[i] = 1; life.count++ }
}

// The cells of a pattern with its corner at x, y; those past the edge come in again
// on the other side, or are left out.
export function cellsOf(life, name, x, y, joined) {
  const { cols, rows } = life
  return PATTERNS[name].map(([a, b]) => (joined ? [(x + a + cols) % cols, (y + b + rows) % rows] : [x + a, y + b])).filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows)
}
export const PATTERNS = {
  Glider: [
    [1,0],[2,1],[0,2],[1,2],[2,2],
  ],
  'Glider Gun': [
    [24,0],[22,1],[24,1],[12,2],[13,2],[20,2],[21,2],[34,2],[35,2],
    [11,3],[15,3],[20,3],[21,3],[34,3],[35,3],
    [0,4],[1,4],[10,4],[16,4],[20,4],[21,4],
    [0,5],[1,5],[10,5],[14,5],[16,5],[17,5],[22,5],[24,5],
    [10,6],[16,6],[24,6],
    [11,7],[15,7],
    [12,8],[13,8],
  ],
  Pulsar: [
    [2,0],[3,0],[4,0],[8,0],[9,0],[10,0],
    [0,2],[5,2],[7,2],[12,2],
    [0,3],[5,3],[7,3],[12,3],
    [0,4],[5,4],[7,4],[12,4],
    [2,5],[3,5],[4,5],[8,5],[9,5],[10,5],
    [2,7],[3,7],[4,7],[8,7],[9,7],[10,7],
    [0,8],[5,8],[7,8],[12,8],
    [0,9],[5,9],[7,9],[12,9],
    [0,10],[5,10],[7,10],[12,10],
    [2,12],[3,12],[4,12],[8,12],[9,12],[10,12],
  ],
  Pentadecathlon: [
    [0,0],[1,0],[2,-1],[2,1],[3,0],[4,0],[5,0],[6,0],[7,-1],[7,1],[8,0],[9,0],
  ],
  Acorn: [
    [1,0],[3,1],[0,2],[1,2],[4,2],[5,2],[6,2],
  ],
  'R-pentomino': [
    [1,0],[2,0],[0,1],[1,1],[1,2],
  ],
}

export function encodeGrid(alive) {
  const bytes = new Uint8Array(Math.ceil(alive.length / 8))
  for (let i = 0; i < alive.length; i++) {
    if (alive[i]) bytes[i >> 3] |= (1 << (i & 7))
  }
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}
export function decodeGrid(b64, len) {
  try {
    const bin = atob(b64)
    const out = new Uint8Array(len)
    for (let i = 0; i < len; i++) {
      const b = bin.charCodeAt(i >> 3) || 0
      out[i] = (b >> (i & 7)) & 1
    }
    return out
  } catch { return null }
}

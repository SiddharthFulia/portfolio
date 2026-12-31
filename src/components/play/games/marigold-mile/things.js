// What stands and hangs in the way. Each is as deep and as high as the rules say, so what
// one sees is what one runs into: low things to 0.45 m, what hangs from 0.95 m up.
//
//   const t = makeThings(pile, cloths, r)      r: dice, the same for everybody in a match
//   t.low(x, z)  t.high(xs, z)  t.wall(x, z)   z: where it begins, further on is less
//   t.pot(x, y, z, size)  t.bird(x, y, z, turn)  t.pole(x, y, z, high)
import { BoxGeometry, CapsuleGeometry, CylinderGeometry, IcosahedronGeometry, LatheGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import { BRICK, LEAF, LIME, METAL, PAINT, POLE, WOOD } from './mason'

const turned = (points, n) => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), n)
const POT = [[0, 0], [0.105, 0], [0.15, 0.19], [0.175, 0.2], [0.175, 0.245], [0.15, 0.245], [0.14, 0.21], [0, 0.21]]
const TANK = [[0, 0], [0.7, 0], [0.74, 0.05], [0.74, 0.27], [0.76, 0.3], [0.74, 0.33], [0.74, 0.6], [0.76, 0.63], [0.74, 0.66], [0.74, 0.93], [0.76, 0.96], [0.74, 0.99], [0.72, 1.14], [0.55, 1.27], [0.3, 1.33], [0.3, 1.4], [0.27, 1.43], [0, 1.43]]
const rod = (n) => new CylinderGeometry(1, 1, 1, n).translate(0, 0.5, 0), roll = (n) => new CylinderGeometry(1, 1, 1, n).rotateZ(Math.PI / 2), arch = (n) => new CylinderGeometry(1, 1, 1, n, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2)
export const makeShapes = () => ({
  pot: [turned(POT, 14), turned([[0.105, 0], [0.175, 0.21], [0.175, 0.245], [0, 0.22]], 7), 130],
  ball: [new IcosahedronGeometry(1, 1), new IcosahedronGeometry(1, 0), 95, 16, false],
  round: [new SphereGeometry(1, 12, 8), new OctahedronGeometry(1, 0), 60],
  rod: [rod(9), rod(4), 150],
  tank: [turned(TANK, 22), turned([[0.72, 0], [0.75, 0.99], [0.55, 1.27], [0.3, 1.36], [0, 1.4]], 10), 300],
  roll: [roll(16), roll(7), 130],
  bolster: [new CapsuleGeometry(0.085, 1.1, 4, 12).rotateZ(Math.PI / 2), new CapsuleGeometry(0.085, 1.1, 1, 6).rotateZ(Math.PI / 2), 90],
  leg: [turned([[0, 0], [0.028, 0], [0.034, 0.06], [0.022, 0.1], [0.04, 0.2], [0.045, 0.3], [0.03, 0.34], [0, 0.35]], 8), rod(4).scale(0.036, 0.35, 0.036), 90],
  slab: [new BoxGeometry(1, 1, 1), new BoxGeometry(1, 1, 1), 300],
  ring: [new TorusGeometry(1, 0.12, 5, 14), new TorusGeometry(1, 0.12, 3, 6), 50, 20, false],
  arch: [arch(16), arch(6), 130],
})
const FLOWERS = ['#f7921e', '#ffb52e', '#f26a1b', '#ffc940'], GREENS = ['#4d7d3a', '#5f9142', '#3f6e3c']
const COATS = ['#2f8f98', '#d9607a', '#e0a13a', '#4a6fb5', '#c9573f', '#79a06a']
const HALF = 0.93 // of a lane, where a pole stands

export default function makeThings(pile, cloths, r) {
  const one = (list) => list[Math.floor(r() * list.length)], near = (k) => (r() - 0.5) * k
  const stick = (x, y, z, wide, high, color, kind = METAL, tilt = 0, roll = 0, turn = 0) => pile.add('rod', [x, y, z, turn, wide, high, wide, tilt, roll], color, kind)
  const flowers = (x, y, z, w, d, n, size) => {
    for (let i = 0; i < n; i++) pile.add('ball', [x + near(w), y - 0.02 + r() * 0.03, z + near(d), r() * 6, size * (0.8 + r() * 0.5), size * 0.8], one(GREENS), LEAF)
    for (let i = 0; i < n * 1.4; i++) pile.add('ball', [x + near(w * 1.04), y + 0.035 + r() * 0.05, z + near(d), r() * 6, size * (0.55 + r() * 0.3), size * 0.5], one(FLOWERS), LEAF)
  }
  const pot = (x, y, z, k = 1, plant = r()) => {
    pile.add('pot', [x, y, z, 0, k], one(['#b9603a', '#c46d42', '#a9532f']), LIME)
    if (plant < 0.4) flowers(x, y + 0.26 * k, z, 0.2 * k, 0.2 * k, 5, 0.075 * k)
    else for (let i = 0; i < 9; i++) { const a = r() * 6.3, o = 0.1 * k * r(); pile.add('ball', [x + Math.cos(a) * o, y + (0.27 + r() * 0.14) * k, z + Math.sin(a) * o, a, 0.07 * k], one(GREENS), LEAF) }
  }
  const bird = (x, y, z, turn = 0) => {
    const c = Math.cos(turn), s = Math.sin(turn), put = (dx, dy, dz, sx, sy, sz, color, kind = PAINT) => pile.add('round', [x + dx * c + dz * s, y + dy, z - dx * s + dz * c, turn, sx, sy, sz, -0.25], color, kind)
    put(0, 0.095, 0, 0.06, 0.065, 0.105, '#8d95a8'); put(0, 0.165, -0.085, 0.036, 0.04, 0.04, '#5d6b86'); put(0, 0.13, -0.06, 0.04, 0.05, 0.045, '#4f8a86'); put(0, 0.075, 0.115, 0.035, 0.014, 0.075, '#4a5268')
    for (const o of [-1, 1]) stick(x + o * 0.02, y, z, 0.006, 0.05, '#d8604a', PAINT)
  }
  const pole = (x, y, z, high, wide = 0.034) => stick(x, y, z, wide, high, '#c9a25c', POLE)

  const LOW = [
    (x, z) => { // a trough of marigolds
      const coat = one(COATS)
      pile.box(x, 0.03, z - 0.25, 1.62, 0.24, 0.42, coat, LIME, { soft: 0.018 })
      pile.box(x, 0.25, z - 0.25, 1.68, 0.045, 0.48, '#f0e0c2', LIME, { soft: 0.012 })
      for (let i = -2; i <= 2; i++) pile.add('ring', [x + i * 0.31, 0.145, z - 0.036, 0, 0.055, 0.055, 0.05], '#f0e0c2', PAINT)
      flowers(x, 0.32, z - 0.25, 1.46, 0.28, 17, 0.09)
    },
    (x, z) => { for (let i = 0; i < 4; i++) pot(x - 0.63 + i * 0.42, 0, z - 0.25 + near(0.06), 1.02 + r() * 0.12, i % 2 ? 0.2 : 0.9) },
    (x, z) => { // a string cot with its bolster
      const wood = one(['#8a4f2c', '#a4622f', '#6f3f2a']), coat = one(['#d23c6a', '#e58a24', '#2a7f92'])
      for (const a of [-1, 1]) for (const b of [-1, 1]) pile.add('leg', [x + a * 0.8, 0, z - 0.25 + b * 0.2, 0, 1.15, 1], wood, WOOD)
      for (const b of [-1, 1]) pile.box(x, 0.24, z - 0.25 + b * 0.2, 1.6, 0.05, 0.055, wood, WOOD, { soft: 0.012 })
      pile.box(x, 0.262, z - 0.25, 1.56, 0.022, 0.36, '#ead9b4', PAINT)
      for (let i = 0; i < 11; i++) pile.box(x - 0.72 + i * 0.144, 0.268, z - 0.25, 0.05, 0.022, 0.365, i % 2 ? coat : '#f6e9cb', PAINT)
      pile.add('bolster', [x, 0.355, z - 0.27, 0, 1], coat, LIME)
      for (const a of [-1, 1]) pile.add('ball', [x + a * 0.655, 0.355, z - 0.27, 0, 0.036], '#ffd062', PAINT)
    },
    (x, z) => { // carpets, rolled up
      for (const [dy, dz] of [[0.125, -0.12], [0.125, -0.38], [0.335, -0.25]]) {
        const coat = one(COATS), long = 1.5 + r() * 0.14, off = near(0.06)
        pile.add('roll', [x + off, dy, z + dz, 0, long, 0.125, 0.125], coat, LIME)
        for (const [at, wide, ink] of [[-0.42, 0.1, '#f4dfb0'], [-0.33, 0.035, '#3a2440'], [0.42, 0.1, '#f4dfb0'], [0.33, 0.035, '#3a2440'], [0, 0.2, '#f0b545']]) pile.add('roll', [x + off + at * long, dy, z + dz, 0, wide, 0.1275, 0.1275], ink, LIME)
        for (const o of [-1, 1]) for (const k of [0.95, 0.62, 0.3]) pile.add('roll', [x + off + o * long / 2, dy, z + dz, 0, 0.02 + (1 - k) * 0.03, 0.125 * k, 0.125 * k], k === 0.62 ? '#f4dfb0' : coat, LIME)
      }
    },
  ]
  const WALL = [
    (x, z) => { // a water tank on its bricks
      pile.box(x, 0, z - 1.28, 1.62, 0.62, 2.44, '#b5613f', BRICK, { soft: 0.02 })
      pile.box(x, 0.6, z - 1.28, 1.72, 0.09, 2.54, '#dcc7a4', LIME, { soft: 0.02 })
      const ink = one(['#20506b', '#2b2f38', '#1f6a62'])
      pile.add('tank', [x, 0.69, z - 0.84, 0, 1], ink, METAL)
      pile.add('tank', [x + near(0.1), 0.69, z - 2.02, 0, 0.62], one(['#e2d8c4', ink]), METAL)
      stick(x + 0.7, 0.05, z - 0.1, 0.026, 1.0, '#c9ccd2'); stick(x + 0.7, 1.05, z - 0.1, 0.026, 0.45, '#c9ccd2', METAL, 0, 0.9)
      pile.add('ring', [x + 0.7, 0.42, z - 0.05, 0, 0.055], '#d8412f', PAINT)
      if (r() < 0.6) bird(x - 0.25 + near(0.2), 2.1, z - 0.8, r() * 6)
    },
    (x, z) => { // the hut over the stairs
      const coat = one(['#e9967a', '#e9b65a', '#7fb8b0', '#f0dcc0', '#d9788c', '#8aa6cf']), band = one(['#b0483a', '#2d6f7c', '#8a3a5c']), door = one(['#1f6f86', '#2c8a72', '#7a2f3c', '#335aa0'])
      pile.box(x, 0, z - 1.3, 1.64, 2.3, 2.46, coat, LIME, { soft: 0.03 })
      pile.box(x, 0, z - 1.3, 1.68, 0.55, 2.5, band, LIME, { soft: 0.02 })
      pile.box(x, 2.3, z - 1.28, 1.86, 0.11, 2.78, '#efdfc3', LIME, { soft: 0.025 })
      pile.box(x, 0, z - 0.06, 0.98, 1.42, 0.09, '#f3e6cc', LIME, { soft: 0.02 }); pile.add('arch', [x, 1.42, z - 0.06, 0, 0.49, 0.42, 0.09], '#f3e6cc', LIME)
      pile.box(x, 0, z - 0.035, 0.76, 1.4, 0.09, door, WOOD, { soft: 0.012 }); pile.add('arch', [x, 1.4, z - 0.035, 0, 0.38, 0.32, 0.09], '#3a2230', PAINT)
      for (let i = 0; i < 5; i++) stick(x, 1.42, z + 0.014, 0.011, 0.29, '#f0c060', PAINT, 0, (i - 2) * 0.62)
      for (const o of [-1, 1]) for (const [y, h] of [[0.12, 0.52], [0.76, 0.52]]) pile.box(x + o * 0.185, y, z + 0.014, 0.27, h, 0.02, door, WOOD, { soft: 0.008 })
      pile.box(x, 0, z + 0.018, 0.022, 1.4, 0.012, '#1c1620', PAINT)
      for (const o of [-1, 1]) pile.add('ring', [x + o * 0.07, 0.72, z + 0.028, 0, 0.034], '#f2c25a', METAL)
      for (const o of [-0.6, 0.55]) if (r() < 0.8) pot(x + o, 2.41, z - 0.35 - r() * 0.8, 1)
      if (r() < 0.5) bird(x + near(0.5), 2.41, z - 0.15, r() * 6)
    },
    (x, z) => { // where the pigeons live
      const coat = one(['#58a7a0', '#e08a5a', '#7a9ad0', '#d97a92']), trim = '#f6e6c6'
      for (const a of [-1, 1]) for (const b of [0.2, 2.35]) pile.box(x + a * 0.7, 0, z - b, 0.1, 0.4, 0.1, '#7a4a2c', WOOD)
      pile.box(x, 0.34, z - 1.28, 1.6, 1.5, 2.36, coat, WOOD, { soft: 0.02 })
      pile.box(x, 0.3, z - 1.28, 1.7, 0.07, 2.46, trim, WOOD, { soft: 0.015 }); pile.box(x, 1.02, z - 0.12, 1.68, 0.05, 0.3, trim, WOOD, { soft: 0.01 })
      for (const y of [0.46, 1.13]) for (const o of [-1, 0, 1]) {
        pile.box(x + o * 0.5, y, z - 0.09, 0.37, 0.3, 0.03, trim, WOOD); pile.add('arch', [x + o * 0.5, y + 0.3, z - 0.09, 0, 0.185, 0.17, 0.03], trim, WOOD)
        pile.box(x + o * 0.5, y, z - 0.08, 0.27, 0.29, 0.03, '#2a1822', PAINT); pile.add('arch', [x + o * 0.5, y + 0.29, z - 0.08, 0, 0.135, 0.12, 0.03], '#2a1822', PAINT)
        if (r() < 0.35) bird(x + o * 0.5, y + 0.0, z - 0.06, Math.PI + near(1.4))
      }
      for (const o of [-1, 1]) pile.add('slab', [x + o * 0.46, 2.02, z - 1.28, 0, 1.06, 0.05, 2.72, 0, -o * 0.42], '#a5452f', WOOD)
      pile.box(x, 2.2, z - 1.28, 0.12, 0.07, 2.76, trim, WOOD, { soft: 0.015 })
      for (let i = 0; i < 2; i++) if (r() < 0.75) bird(x + near(0.06), 2.27, z - 0.2 - i * 0.5 - r() * 0.3, Math.PI / 2 + near(2))
    },
  ]
  let lastLow = -1, lastWall = -1, lastHigh = -1
  const other = (n, last) => { const k = Math.floor(r() * (n - 1)); return last < 0 ? Math.floor(r() * n) : (last + 1 + k) % n }

  return {
    pot, bird, pole, rod: stick, flowers,
    low(x, z) { lastLow = other(LOW.length, lastLow); LOW[lastLow](x, z) },
    wall(x, z) { lastWall = other(WALL.length, lastWall); WALL[lastWall](x, z) },
    /** One line over all the lanes in `xs`, which stand side by side. */
    high(xs, z) {
      const from = xs[0] - HALF, to = xs.at(-1) + HALF, y = 2.14
      z -= 0.25
      for (let i = 0; i <= xs.length; i++) { const x = i ? xs[i - 1] + HALF : from; pole(x, 0, z, 2.42); pile.add('pot', [x, 0, z, 0, 0.8], '#b9603a', LIME); pile.add('ball', [x, 2.43, z, 0, 0.05], '#ffcf5a', PAINT) }
      pile.add('roll', [(from + to) / 2, y, z, 0, to - from + 0.1, 0.011, 0.011], '#f1e4c8', PAINT)
      for (const x of xs) {
        lastHigh = other(4, lastHigh)
        const phase = r() * 20, print = [0, 1, 2, 3, 4, 6, 7][Math.floor(r() * 7)], next = [1, 2, 3, 4, 0, 7, 6][Math.floor(r() * 7)], pin = (px) => pile.box(px, y - 0.045, z, 0.02, 0.08, 0.035, '#f6d27a', PAINT)
        if (lastHigh === 0) { cloths.sheet(x, y, z, 1.72, 1.16, print, { folds: 4, phase }); for (const o of [-0.8, -0.27, 0.27, 0.8]) pin(x + o) }
        else if (lastHigh === 1) { cloths.sheet(x - 0.43, y, z, 0.8, 1.18, print, { phase }); cloths.sheet(x + 0.43, y, z, 0.8, 1.1, next === print ? 5 : next, { phase: phase + 2 }); for (const o of [-0.8, -0.06, 0.06, 0.8]) pin(x + o) }
        else if (lastHigh === 2) { for (const [o, h, k] of [[-0.56, 1.05, print], [0, 1.18, 3], [0.56, 1.08, next]]) { cloths.sheet(x + o, y, z, 0.5, h, k, { folds: 1.5, phase: phase + o }); pin(x + o - 0.2); pin(x + o + 0.2) } }
        else { // a quilt with a fringe
          cloths.sheet(x, y, z, 1.66, 1.06, print, { folds: 2, phase, stiff: 1 })
          for (let i = 0; i < 13; i++) pile.add('rod', [x - 0.79 + i * 0.132, y - 1.2, z, 0, 0.016, 0.13, 0.016], i % 2 ? '#ffcf5a' : '#e0483a', PAINT)
        }
      }
    },
  }
}

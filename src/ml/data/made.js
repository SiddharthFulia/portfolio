// Data sets made from a seed. scripts/ml/data/sets.py makes the same ones in numpy, bit for bit: change both together.
import { chance, cosTurn, exp, sinTurn } from './exact.js'
import { shape } from './shape.js'

const number = (name) => ({ name, kind: 'number' })
const oneOf = (name, classes) => ({ name, kind: 'class', classes })
const letters = (k) => Array.from({ length: k }, (_, i) => String.fromCharCode(65 + i))

// Most sets are one point after the other: put(row) gives the numbers of a row, the last of them is y.
function rows(n, d, put) {
  const X = new Float64Array(n * d)
  const y = new Float64Array(n)
  const row = new Float64Array(d)
  for (let i = 0; i < n; i++) { y[i] = put(i, row); for (let j = 0; j < d; j++) X[i * d + j] = row[j] }
  return { X, y, n, put }
}

// Groups in the plane. Each group: middle x, y, then the 2 × 2 table that turns a round cloud into its shape.
// `of`: which group row i belongs to; the groups take turns, so any part of the set holds all of them.
// truth.groups: the mixture itself, for comparing: the share of the rows, the middle and the covariance of each group.
function groups(n, seed, noise, list, of, shares = list.map(() => 1 / list.length)) {
  const a = chance(seed, 'a'), b = chance(seed, 'b')
  return {
    columns: ['x', 'y'],
    target: oneOf('group', letters(list.length)),
    truth: { groups: list.map(([x, y, a1, a2, b1, b2], k) => { const s = noise * noise, c = s * (a1 * b1 + a2 * b2); return { share: shares[k], mean: [x, y], cov: [[s * (a1 * a1 + a2 * a2), c], [c, s * (b1 * b1 + b2 * b2)]] } }) },
    ...rows(n, 2, (i, row) => {
      const k = of(i), g = list[k], u = a.normal(i) * noise, v = b.normal(i) * noise
      row[0] = g[0] + (g[2] * u + g[3] * v)
      row[1] = g[1] + (g[4] * u + g[5] * v)
      return k
    }),
  }
}

const THREE = [[-3.5, -1.5, 1, 0, 0, 1], [0.5, 3, 1, 0, 0, 1], [3.5, -2, 1, 0, 0, 1]]
const LONG = [[-2.6, -1, 0.4, -1.8, 0.3, 1.6], [0, 0, 0.4, -1.8, 0.3, 1.6], [2.6, 1, 0.4, -1.8, 0.3, 1.6]]
const DENSE = [[-3, -2, 0.3, 0, 0, 0.3], [-1, 2.5, 0.7, 0, 0, 0.7], [3.5, 0, 1.7, 0, 0, 1.7]]
const SIX = [[-6, -2, 1, 0, 0, 1], [-2.5, 3.5, 0.8, 0.3, 0, 0.8], [2.5, 4, 1.1, 0, 0, 0.7], [6, 0, 0.8, 0, 0, 1.2], [2, -4, 1, -0.4, 0, 0.8], [-3, -6, 0.9, 0, 0.4, 0.9]]

// The large mixture: ten groups of different size in eight columns, the last two of which say nothing.
const SHARE = [0.18, 0.34, 0.48, 0.6, 0.7, 0.79, 0.87, 0.93, 0.97]
const WEIGHTS = [3, -2, 0, 0, 1.5, 0, -0.5, 0, 0.8, 0.25]

// Three columns say how large a flat is, three how far away, one how old, and five say nothing about its rent.
const FLAT = ['floor area (m²)', 'rooms', 'windows', 'minutes to the centre', 'minutes to work', 'stops to the centre', 'age of the house', 'storey', 'house number', 'letters in the street name', 'day of the advert', 'photos in the advert']

// Movements by a differential equation: names of the two states, how they change, and where the four paths begin.
const FIELDS = {
  'spiral-path': { names: ['x', 'y'], truth: { field: 'spiral', fall: 0.15, turn: 1.2 }, starts: [[2, 0], [0, 1.5], [-1, -1], [1.2, -1.6]], change: (x, y) => [-0.15 * x - 1.2 * y, 1.2 * x - 0.15 * y] },
  pendulum: { names: ['angle', 'speed'], truth: { field: 'pendulum', pull: 1.5, friction: 0.15 }, starts: [[0.6, 0], [1.4, 0], [-2.2, 0], [2.8, 0]], change: (x, y) => [y, -1.5 * sinTurn(x / 6.283185307179586) - 0.15 * y] },
  'predator-prey': { names: ['prey', 'predators'], truth: { field: 'predator-prey', birth: 1, eaten: 0.5, fed: 0.4, death: 0.8 }, starts: [[2, 1.4], [2, 1], [3, 2], [4, 1.5]], change: (x, y) => [x - 0.5 * x * y, 0.4 * x * y - 0.8 * y] },
}
// Four paths one after the other, 12 units of time each, worked out with 20 steps of Runge and Kutta between two points.
function paths(id, n, seed, noise) {
  const { names, truth, starts, change } = FIELDS[id], a = chance(seed, 'a'), b = chance(seed, 'b')
  const per = Math.ceil(n / 4), gap = 12 / (per - 1), h = gap / 20, half = 0.5 * h, sixth = h / 6
  const hidden = new Float64Array(2 * n)
  let x = 0, y = 0
  const made = rows(n, 3, (i, row) => {
    const k = i % per, p = Math.floor(i / per)
    if (!k) [x, y] = starts[p]
    else {
      for (let s = 0; s < 20; s++) {
        const [a1, b1] = change(x, y), [a2, b2] = change(x + half * a1, y + half * b1), [a3, b3] = change(x + half * a2, y + half * b2), [a4, b4] = change(x + h * a3, y + h * b3)
        x += sixth * (a1 + 2 * a2 + 2 * a3 + a4)
        y += sixth * (b1 + 2 * b2 + 2 * b3 + b4)
      }
    }
    hidden[2 * i] = x; hidden[2 * i + 1] = y
    row[0] = k * gap; row[1] = x + noise * a.normal(i); row[2] = y + noise * b.normal(i)
    return p
  })
  return { columns: ['time', ...names], target: oneOf('path', ['path 1', 'path 2', 'path 3', 'path 4']), hidden, truth, ...made }
}

const PEOPLE = ('Aarav Ada Amina Anders Anika Arjun Astrid Ayo Beatriz Bilal Carla Chen Chidi Clara Dana Diego Elif Emil Esra Farah Finn Freya Gita Hana '
  + 'Hugo Ines Ivan Jaya Jonas Jun Kavya Kofi Lars Leila Linh Lucia Mads Maya Mei Milan Nadia Nils Noor Olga Omar Paulo Priya Quinn Rafael Ravi '
  + 'Rosa Sana Sofia Tariq Tess Uma Viktor Wanda Yara Zoe').split(' ')
// Each film with how much of a chase and how much of a love story it is, from -1 to 1. The films are invented.
const FILMS = [['Harbour at Midnight', 0.9, -0.4], ['The Last Tram', 0.7, 0.1], ['Steel Monsoon', 1, -0.7], ['Nine Seconds', 0.9, -0.2], ['Red Signal', 0.8, -0.5],
  ['The Glass Runner', 0.9, 0.3], ['Cold Engine', 0.7, -0.8], ['Roof over Mumbai', 0.6, 0.2], ['Falcon Nine Down', 1, -0.6], ['The Long Chase', 0.9, -0.3],
  ['Letters from Porto', -0.8, 0.9], ['A Summer of Rain', -0.7, 0.8], ['The Tea House', -0.9, 0.5], ['Paper Boats', -0.6, 0.7], ['Two Umbrellas', -0.3, 1],
  ['The Violin Teacher', -0.8, 0.6], ['Yes, Again', 0.1, 0.9], ['Winter Garden', -0.9, 0.7], ['Lemon Trees', -0.5, 0.8], ['The Wedding Cook', -0.2, 0.9],
  ['Storm and Silk', 0.7, 0.8], ['The Pilot\'s Wife', 0.5, 0.9], ['Dance on the Ice', 0.3, 0.8], ['Escape to Lisbon', 0.8, 0.7], ['The Smuggler\'s Song', 0.6, 0.6],
  ['A Quiet Proof', -0.8, -0.6], ['The Archive', -0.6, -0.8], ['Salt Desert', -0.3, -0.7], ['Number Theory', -0.9, -0.8], ['The Lighthouse Log', -0.7, -0.5],
  ['Deep Field', 0.1, -0.9], ['The Beekeeper', -0.8, -0.1], ['Slow River', -1, 0], ['Clockwork Town', 0.2, -0.6], ['Night Shift', 0.4, -0.5],
  ['The Map Maker', -0.3, -0.3], ['Orange Sky', 0.1, 0.2], ['Seven Keys', 0.6, -0.1], ['The Empty Stage', -0.5, 0.3], ['Home by Four', 0, 0.4]]

const MAKERS = {
  line: (n, seed, noise) => {
    const a = chance(seed, 'x'), e = chance(seed, 'noise')
    return { columns: ['x'], target: number('y'), truth: { weights: [0.7], bias: 2 }, ...rows(n, 1, (i, row) => { row[0] = a.between(i, 0, 10); return 2 + 0.7 * row[0] + noise * e.normal(i) }) }
  },
  'line-outliers': (n, seed, noise) => {
    const a = chance(seed, 'x'), e = chance(seed, 'noise'), o = chance(seed, 'far')
    return {
      columns: ['x'], target: number('y'), truth: { weights: [0.7], bias: 2, every: 10 },      // rows 7, 17, 27 … are far from the line
      ...rows(n, 1, (i, row) => {
        const far = i % 10 === 7
        row[0] = far ? a.between(i, 6, 10) : a.between(i, 0, 10)
        return 2 + 0.7 * row[0] + noise * e.normal(i) + (far ? o.between(i, 8, 14) : 0)
      }),
    }
  },
  'line-widening': (n, seed, noise) => {
    const a = chance(seed, 'x'), e = chance(seed, 'noise')
    return { columns: ['x'], target: number('y'), truth: { weights: [0.7], bias: 2 }, ...rows(n, 1, (i, row) => { row[0] = a.between(i, 0, 10); return 2 + 0.7 * row[0] + noise * (0.2 + 0.3 * row[0]) * e.normal(i) }) }
  },
  curve: (n, seed, noise) => {
    const a = chance(seed, 'x'), e = chance(seed, 'noise')
    return { columns: ['x'], target: number('y'), ...rows(n, 1, (i, row) => { row[0] = a.between(i, 0, 10); return 2 * sinTurn(row[0] * 0.15) + 0.25 * row[0] + noise * e.normal(i) }) }
  },
  counts: (n, seed) => {
    const a = chance(seed, 'x'), u = chance(seed, 'count')
    return {
      columns: ['hours of sun'], target: number('visitors'), truth: { weights: [0.28], bias: 0.3 },
      ...rows(n, 1, (i, row) => {
        row[0] = a.between(i, 0, 10)
        const mean = exp(0.3 + 0.28 * row[0])
        let left = u.even(i), p = exp(-mean), k = 0
        while (left >= p && k < 200) { left -= p; k += 1; p = p * mean / k }
        return k
      }),
    }
  },
  flats: (n, seed, noise) => {
    const s = chance(seed, 'size'), f = chance(seed, 'far'), o = chance(seed, 'own'), u = chance(seed, 'even'), e = chance(seed, 'noise')
    const near = (v) => Math.max(1, Math.floor(v + 0.5)), from = (i, j, low, count) => low + Math.floor(count * u.even(6 * i + j))
    return {
      columns: FLAT, target: number('rent'), truth: { weights: [8, 30, 0, -6, 0, 0, -2, 0, 0, 0, 0, 0], bias: 650 },
      ...rows(n, 12, (i, row) => {
        const big = s.normal(i), far = f.normal(i)
        row[0] = near(72 + 20 * big); row[1] = near(3 + big + 0.35 * o.normal(4 * i)); row[2] = near(5 + 1.6 * big + 0.5 * o.normal(4 * i + 1))
        row[3] = near(28 + 9 * far); row[4] = near(31 + 9 * far + 3.5 * o.normal(4 * i + 2)); row[5] = near(9 + 3 * far + o.normal(4 * i + 3))
        row[6] = from(i, 0, 0, 91); row[7] = from(i, 1, 0, 9); row[8] = from(i, 2, 1, 140); row[9] = from(i, 3, 5, 14); row[10] = from(i, 4, 1, 28); row[11] = from(i, 5, 2, 19)
        return Math.floor(650 + 8 * row[0] + 30 * row[1] - 6 * row[3] - 2 * row[6] + noise * e.normal(i) + 0.5)
      }),
    }
  },
  blobs: (n, seed, noise) => groups(n, seed, noise, THREE, (i) => i % 3),
  'blobs-stretched': (n, seed, noise) => groups(n, seed, noise, LONG, (i) => i % 3),
  'blobs-density': (n, seed, noise) => groups(n, seed, noise, DENSE, (i) => (i % 10 < 4 ? 0 : i % 10 < 7 ? 1 : 2), [0.4, 0.3, 0.3]),
  'blobs-large': (n, seed, noise) => groups(n, seed, noise, SIX, (i) => i % 6),
  'ring-of-eight': (n, seed, noise) => {
    const a = chance(seed, 'a'), b = chance(seed, 'b')
    return {
      columns: ['x', 'y'], target: oneOf('group', letters(8)),
      truth: { groups: letters(8).map((_, k) => ({ share: 0.125, mean: [2 * cosTurn(k / 8), 2 * sinTurn(k / 8)], cov: [[noise * noise, 0], [0, noise * noise]] })) },
      ...rows(n, 2, (i, row) => { const k = i % 8; row[0] = 2 * cosTurn(k / 8) + noise * a.normal(i); row[1] = 2 * sinTurn(k / 8) + noise * b.normal(i); return k }),
    }
  },
  strays: (n, seed, noise) => {
    const a = chance(seed, 'a'), b = chance(seed, 'b')
    return {
      columns: ['x', 'y'], target: oneOf('kind', ['usual', 'stray']),
      ...rows(n, 2, (i, row) => {
        const stray = i % 20 === 13
        if (stray) { row[0] = a.between(2 * i, -7, 7); row[1] = b.between(2 * i, -7, 7) }
        else {
          const u = a.normal(i) * noise, v = b.normal(i) * noise
          row[0] = i % 2 ? -2 + 0.9 * u : 2 + 0.6 * u
          row[1] = i % 2 ? -1.5 + (0.5 * u + 0.6 * v) : 2 + 0.6 * v
        }
        return stray ? 1 : 0
      }),
    }
  },
  moons: (n, seed, noise) => {
    const t = chance(seed, 't'), a = chance(seed, 'a'), b = chance(seed, 'b')
    return {
      columns: ['x', 'y'], target: oneOf('moon', ['upper', 'lower']),
      ...rows(n, 2, (i, row) => {
        const k = i % 2, half = 0.5 * t.even(i), c = cosTurn(half), s = sinTurn(half)
        row[0] = (k ? 1 - c : c) + noise * a.normal(i)
        row[1] = (k ? 0.5 - s : s) + noise * b.normal(i)
        return k
      }),
    }
  },
  circles: (n, seed, noise) => {
    const t = chance(seed, 't'), a = chance(seed, 'a'), b = chance(seed, 'b')
    return {
      columns: ['x', 'y'], target: oneOf('ring', ['outer', 'inner']),
      ...rows(n, 2, (i, row) => {
        const k = i % 2, r = k ? 0.45 : 1, angle = t.even(i)
        row[0] = r * cosTurn(angle) + noise * a.normal(i)
        row[1] = r * sinTurn(angle) + noise * b.normal(i)
        return k
      }),
    }
  },
  spirals: (n, seed, noise) => {
    const t = chance(seed, 't'), a = chance(seed, 'a'), b = chance(seed, 'b')
    return {
      columns: ['x', 'y'], target: oneOf('arm', ['first', 'second']),
      ...rows(n, 2, (i, row) => {
        const k = i % 2, along = Math.sqrt(t.even(i)), r = 0.1 + 0.9 * along, angle = 1.5 * along + 0.5 * k
        row[0] = r * cosTurn(angle) + noise * a.normal(i)
        row[1] = r * sinTurn(angle) + noise * b.normal(i)
        return k
      }),
    }
  },
  xor: (n, seed, noise) => {
    const a = chance(seed, 'a'), b = chance(seed, 'b'), p = chance(seed, 'p'), q = chance(seed, 'q')
    return {
      columns: ['x', 'y'], target: oneOf('sign', ['same', 'different']),
      ...rows(n, 2, (i, row) => {
        const right = i % 2, top = i % 4 > 1
        row[0] = (right ? 1 : -1) * a.between(i, 0.1, 1) + noise * p.normal(i)
        row[1] = (top ? 1 : -1) * b.between(i, 0.1, 1) + noise * q.normal(i)
        return (right === 1) === top ? 0 : 1
      }),
    }
  },
  'swiss-roll': (n, seed, noise) => {
    const t = chance(seed, 't'), h = chance(seed, 'h'), e = chance(seed, 'noise')
    return {
      columns: ['x', 'height', 'z'], target: number('way along the roll'),
      ...rows(n, 3, (i, row) => {
        const turns = 0.75 * (1 + 2 * t.even(i)), r = turns * 6.283185307179586
        row[0] = r * cosTurn(turns) + noise * e.normal(3 * i)
        row[1] = 21 * h.even(i) + noise * e.normal(3 * i + 1)
        row[2] = r * sinTurn(turns) + noise * e.normal(3 * i + 2)
        return r
      }),
    }
  },
  's-curve': (n, seed, noise) => {
    const t = chance(seed, 't'), h = chance(seed, 'h'), e = chance(seed, 'noise')
    return {
      columns: ['x', 'height', 'z'], target: number('way along the curve'),
      ...rows(n, 3, (i, row) => {
        const turns = 1.5 * (t.even(i) - 0.5)
        row[0] = sinTurn(turns) + noise * e.normal(3 * i)
        row[1] = 2 * h.even(i) + noise * e.normal(3 * i + 1)
        row[2] = (turns < 0 ? 1 - cosTurn(turns) : cosTurn(turns) - 1) + noise * e.normal(3 * i + 2)
        return turns * 6.283185307179586
      }),
    }
  },
  'mixed-signals': (n, seed, noise) => {
    const p = chance(seed, 'p'), q = chance(seed, 'q')
    const sources = new Float64Array(n * 2)
    const made = rows(n, 2, (i, row) => {
      const wave = 1.4 * sinTurn(i * 0.0173), saw = i * 0.0271, steps = 3.4 * (saw - Math.floor(saw)) - 1.7
      sources[2 * i] = wave; sources[2 * i + 1] = steps
      row[0] = (wave + 0.6 * steps) + noise * p.normal(i)
      row[1] = (0.5 * wave - steps) + noise * q.normal(i)
      return i
    })
    return { columns: ['microphone 1', 'microphone 2'], target: number('time'), hidden: sources, truth: { mixing: [[1, 0.6], [0.5, -1]] }, ...made }
  },
  series: (n, seed, noise) => {
    const e = chance(seed, 'noise')
    return {
      columns: ['month'], target: number('visitors, thousands'), truth: { period: 12, level: 50, trend: 0.35 },
      ...rows(n, 1, (i, row) => { row[0] = i; return 50 + 0.35 * i + 10 * sinTurn(i / 12) + 4 * cosTurn(i / 6) + noise * e.normal(i) }),
    }
  },
  'random-walk': (n, seed, noise) => {
    const s = chance(seed, 'step'), e = chance(seed, 'noise')
    const hidden = new Float64Array(n)
    let at = 0
    const made = rows(n, 1, (i, row) => { at += 0.5 * s.normal(i); hidden[i] = at; row[0] = i; return at + noise * e.normal(i) })
    return { columns: ['time'], target: number('measured place'), hidden, truth: { step: 0.5, noise }, ...made }
  },
  // A speed that is pushed at random moves a place. The two pushes of a step are those of the exact solution: covariance push² [[1/3, 1/2], [1/2, 1]].
  track: (n, seed, noise) => {
    const a = chance(seed, 'push'), b = chance(seed, 'drift'), e = chance(seed, 'noise')
    const hidden = new Float64Array(2 * n), push = 0.3
    let place = 0, speed = 2
    const made = rows(n, 1, (i, row) => {
      if (i) {
        const u = a.normal(i)
        place += speed + push * (0.5 * u + b.normal(i) * 0.28867513459481287)
        speed += push * u
      }
      hidden[2 * i] = place; hidden[2 * i + 1] = speed; row[0] = i
      return place + noise * e.normal(i)
    })
    return { columns: ['second'], target: number('measured place, metres'), hidden, truth: { push, noise }, ...made }
  },
  weather: (n, seed) => {
    const s = chance(seed, 'state'), o = chance(seed, 'seen')
    const change = [[0.8, 0.15, 0.05], [0.3, 0.5, 0.2], [0.15, 0.35, 0.5]], show = [[0.7, 0.25, 0.05], [0.3, 0.45, 0.25], [0.05, 0.25, 0.7]]
    const draw = (u, p) => (u < p[0] ? 0 : u < p[0] + p[1] ? 1 : 2)
    const seen = ['walk', 'shopping', 'at home'], states = ['sun', 'clouds', 'rain']
    let at = 0
    return {
      columns: [oneOf('what a friend did', seen)], target: oneOf('weather', states), truth: { start: [1, 0, 0], change, show },
      ...rows(n, 1, (i, row) => { if (i) at = draw(s.even(i), change[at]); row[0] = draw(o.even(i), show[at]); return at }),
    }
  },
  // A mark, then quiet steps, then a question mark: which mark was it? `hidden`: how many steps back the mark lies, 0 where nothing is asked.
  mark: (n, seed) => {
    const c = chance(seed, 'mark'), g = chance(seed, 'gap'), hidden = new Float64Array(n)
    let k = 0, since = 0, gap = 1 + Math.floor(40 * g.even(0))
    return {
      columns: [oneOf('sign', ['.', 'red', 'blue', '?'])], target: oneOf('answer', ['nothing', 'red', 'blue']), hidden, truth: { longest: 40 },
      ...rows(n, 1, (i, row) => {
        const colour = c.even(k) < 0.5 ? 1 : 2
        if (since === gap) { row[0] = 3; hidden[i] = gap; k++; since = 0; gap = 1 + Math.floor(40 * g.even(k)); return colour }
        row[0] = since ? 0 : colour
        since++
        return 0
      }),
    }
  },
  // Two waves and noise. y is the next measurement, `hidden` the next value without noise.
  'noisy-wave': (n, seed, noise) => {
    const e = chance(seed, 'noise'), hidden = new Float64Array(n), wave = (i) => sinTurn(i * 0.04) + 0.5 * sinTurn(i * 0.0175)
    return {
      columns: ['value now'], target: number('next value'), hidden, truth: { noise },
      ...rows(n, 1, (i, row) => { row[0] = wave(i) + noise * e.normal(i); hidden[i] = wave(i + 1); return hidden[i] + noise * e.normal(i + 1) }),
    }
  },
  dice: (n, seed) => {
    const s = chance(seed, 'state'), o = chance(seed, 'seen')
    let loaded = 0
    return {
      columns: [oneOf('roll', ['1', '2', '3', '4', '5', '6'])], target: oneOf('die', ['fair', 'loaded']),
      truth: { start: [1, 0], change: [[0.95, 0.05], [0.1, 0.9]], show: [Array(6).fill(1 / 6), [0.1, 0.1, 0.1, 0.1, 0.1, 0.5]] },
      ...rows(n, 1, (i, row) => {
        if (i) { const u = s.even(i); loaded = loaded ? (u < 0.1 ? 0 : 1) : u < 0.05 ? 1 : 0 }
        const u = o.even(i)
        row[0] = loaded ? (u < 0.5 ? 5 : Math.floor((u - 0.5) * 10)) : Math.floor(6 * u)
        return loaded
      }),
    }
  },
  ratings: (n, seed, noise) => {
    const taste = chance(seed, 'taste'), mood = chance(seed, 'mood'), good = chance(seed, 'good'), e = chance(seed, 'noise'), pick = chance(seed, 'seen')
    const users = PEOPLE.length, films = FILMS.length, all = users * films
    // Each pair of person and film gets a lot; the n smallest have been seen. Equal lots can't happen in practice, the pair decides then.
    const lot = Float64Array.from({ length: all }, (_, i) => pick.even(i))
    const seen = Array.from({ length: all }, (_, i) => i).sort((i, j) => lot[i] - lot[j] || i - j).slice(0, n).sort((i, j) => i - j)
    const made = rows(n, 2, (r, row) => {
      const i = seen[r], u = Math.floor(i / films), f = i % films, g = FILMS[f]
      row[0] = u; row[1] = f
      const score = 3.1 + 0.35 * mood.normal(u) + 0.35 * good.normal(f) + 1.1 * (taste.normal(2 * u) * g[1] + taste.normal(2 * u + 1) * g[2]) + noise * e.normal(i)
      return Math.min(5, Math.max(0.5, Math.floor(score * 2 + 0.5) / 2))
    })
    return {
      columns: [oneOf('person', PEOPLE), oneOf('film', FILMS.map((g) => g[0]))], target: number('stars'), ...made,
      truth: { tastes: ['chase', 'love story'], people: PEOPLE.map((_, u) => [taste.normal(2 * u), taste.normal(2 * u + 1)]), films: FILMS.map((g) => [g[1], g[2]]) },
    }
  },
  'line-large': (n, seed, noise) => {
    const a = chance(seed, 'x'), e = chance(seed, 'noise')
    return {
      columns: WEIGHTS.map((_, j) => `x${j + 1}`), target: number('y'), truth: { weights: WEIGHTS, bias: 4 },
      ...rows(n, 10, (i, row) => {
        let sum = 4
        for (let j = 0; j < 10; j++) { row[j] = a.normal(10 * i + j); sum += WEIGHTS[j] * row[j] }
        return sum + noise * e.normal(i)
      }),
    }
  },
  'mixture-large': (n, seed, noise) => {
    const c = chance(7, 'middles'), a = chance(seed, 'x'), w = chance(seed, 'group')
    const middle = Array.from({ length: 80 }, (_, i) => (i % 8 > 5 ? 0 : c.between(i, -6, 6))), wide = Array.from({ length: 80 }, (_, i) => c.between(1000 + i, 0.5, 1.6))
    const lean = Array.from({ length: 80 }, (_, i) => (i % 8 > 5 ? 0 : c.between(2000 + i, -0.8, 0.8)))
    return {
      columns: Array.from({ length: 8 }, (_, j) => `x${j + 1}`), target: oneOf('group', letters(10)),
      ...rows(n, 8, (i, row) => {
        const u = w.even(i), shared = a.normal(9 * i + 8)
        let k = 0
        while (k < 9 && u >= SHARE[k]) k++
        for (let j = 0; j < 8; j++) row[j] = middle[8 * k + j] + noise * (wide[8 * k + j] * a.normal(9 * i + j) + lean[8 * k + j] * shared)
        return k
      }),
    }
  },
}
MAKERS['moons-large'] = MAKERS.moons
for (const id of Object.keys(FIELDS)) MAKERS[id] = (n, seed, noise) => paths(id, n, seed, noise)

export function make(id, title, { rows: n, seed, noise }) {
  const { put, ...made } = MAKERS[id](n, seed, noise)
  return shape({ id, title, seed, noise, ...made })
}

// The rows of a set one at a time, without the set: put(i, row) writes the columns of row i and gives back its y, the same bits as in make().
// Only for sets whose rows stand alone, not for a walk or the weather. Chance repeats after 2^32 draws, line-large after 107 million rows.
export function makePart(id, { seed = 1, noise }) {
  if (['random-walk', 'track', 'weather', 'dice', 'mark', 'noisy-wave', 'ratings', 'mixed-signals'].includes(id) || id in FIELDS) throw new Error(`The rows of ${id} hang together.`)
  const { put, X, y, n, ...made } = MAKERS[id](0, seed, noise)
  const { columns, target, d, classes } = shape({ X, y, n, ...made })
  return { columns, target, d, classes, put }
}

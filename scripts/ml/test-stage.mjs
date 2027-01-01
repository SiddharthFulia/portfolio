// Every drawing of src/ml/stage with empty, tiny, huge and strange data, one after the other in the same picture, so that each
// also has to turn into the next. Nothing may fail, say NaN or undefined, or be wider than the window.
//   node scripts/ml/test-stage.mjs            CACHE=<folder> PORT=4211 VIEWS=plane,tree
import { chromium } from 'playwright'
import { told } from '../../src/ml/stage/fmt.js'
import { partsOf, rowsOf } from '../../src/ml/stage/tex.js'
import { regions, trace } from '../../src/ml/stage/views/regions.js'
import { serve } from './stage/serve.mjs'

const PORT = Number(process.env.PORT || 4211), only = process.env.VIEWS?.split(',')

// Borders between classes whose true course is known: straight scores must give straight lines, up to the frame. In cells of the field.
function borders() {
  let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32 }, w = 64, h = 48, out = { share: 0, labels: 0, unseen: 0, open: 0 }, off = []
  for (let t = 0; t < 60; t++) {
    const S = Array.from({ length: 2 + (t % 4) }, () => { const u = rnd() * 6.283, a = Math.cos(u) * (1 + rnd()), b = Math.sin(u) * (1 + rnd()); return [a, b, -(a * (20 + 24 * rnd()) + b * (16 + 16 * rnd()))] })
    const at = (x, y) => S.map((q) => q[0] * x + q[1] * y + q[2]), c = new Uint8Array(w * h), p = new Float32Array(w * h)
    for (let i = 0; i < w * h; i++) { const z = at(i % w, Math.floor(i / w)), m = Math.max(...z); c[i] = z.indexOf(m); p[i] = 1 / z.reduce((a, v) => a + Math.exp(v - m), 0) }
    for (const way of ['share', 'labels', 'unseen']) { // unseen: gentle scores, and a class that takes a large share but wins nowhere
      const gentle = way === 'unseen' ? 0.06 : 1; if (gentle < 1) for (let i = 0; i < w * h; i++) { const z = at(i % w, Math.floor(i / w)), m = Math.max(...z); p[i] = 1 / z.reduce((a, v) => a + Math.exp((v - m) * gentle), 0.8 * Math.exp((z.reduce((a, v) => a + v, 0) / z.length - m) * gentle)) }
      const points = [], g = { moveTo: (x, y) => points.push([x, y]), lineTo: (x, y) => points.push([x, y]) }
      trace(g, regions(c, way === 'labels' ? null : p, w, h, Math.max(...c) + 1).map((to) => ({ from: to, to })), 1, w, h, 0, 0, 1, 1, new Uint8Array(w * h))
      for (const [x, y] of points) {
        const z = at(x, y).map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]), a = S[z[0][1]], b = S[z[1][1]], third = z[2] ? (z[0][0] - z[2][0]) / 2 : 99
        if (third > 6) { const d = (z[0][0] - z[1][0]) / Math.hypot(a[0] - b[0], a[1] - b[1]); if (way === 'unseen') off.push(d); else out[way] = Math.max(out[way], d) }
      }
      if (way === 'share' && new Set(c).size > 1 && !points.some(([x, y]) => x < -0.45 || y < -0.45 || x > w - 0.55 || y > h - 0.55)) out.open++
    }
  }
  out.unseen = off.sort((a, b) => a - b)[Math.floor(off.length * 0.99)] // not the worst one: beside a corner a few lie further off
  return out
}

// Runs in the page: typed lists and NaN don't survive the way from here to there.
const cases = () => {
  const list = (n, f) => Float64Array.from({ length: n }, (_, i) => f(i)), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), wave = (s) => (i) => s * Math.sin(i * 12.9898) * Math.cos(i * 4.1)
  const LONG = 'A very long name that nobody can read in one line on a telephone, and it goes on', E9 = 1e9, N = NaN, axes = { x: LONG, y: LONG }
  const pts = (n, s, k = 3) => ({ x: list(n, wave(s)), y: list(n, (i) => wave(s)(i + 99)), c: Uint8Array.from({ length: n }, (_, i) => i % k) })
  const grid = (w, h, f) => Float32Array.from({ length: w * h }, (_, i) => f(i % w, Math.floor(i / w)))
  return {
    plane: {
      empty: {}, 'empty lists': { points: { x: [], y: [] }, lines: [], marks: [], rings: [], links: [], lit: [] }, 'one point': { points: { x: [3], y: [4] }, lit: [0] },
      'all equal': { points: { x: list(50, () => 7), y: list(50, () => 7), c: new Uint8Array(50) } }, 'no numbers': { points: { x: list(40, () => N), y: list(40, (i) => (i % 2 ? Infinity : N)), v: list(40, () => N), size: list(40, () => N) }, lines: [{ points: [[N, N], [1, N]] }], marks: [{ x: N, y: 2, label: 'Lost' }], links: [[N, 1, 2, 3]], rings: [{ x: N, y: N, rx: N, ry: 1, turn: N }] },
      tiny: { points: pts(30, 1e-12), axes }, huge: { points: pts(2000, E9, 12), lines: [{ points: [[-E9, -E9], [E9, E9]], label: LONG, tone: 'main' }], marks: many(12, (i) => ({ x: wave(E9)(i), y: wave(E9)(i + 5), label: LONG, tone: 'abcdefgh'[i % 8] })) },
      'numbers as colour': { points: { ...pts(200, 2), c: undefined, v: list(200, wave(3)), size: list(200, (i) => i) } }, field: { points: pts(200, 2, 2), field: { w: 40, h: 30, x0: -2, x1: 2, y0: -2, y1: 2, c: Uint8Array.from({ length: 1200 }, (_, i) => (i % 40 > 20 ? 1 : 0)), p: list(1200, (i) => 0.5 + (i % 40) / 80) } },
      'field of numbers': { field: { w: 20, h: 20, x0: 0, x1: 1, y0: 0, y1: 1, v: grid(20, 20, (a, b) => a - b) } }, 'broken field': { field: { w: 5, h: 5, x0: 0, x1: 0, y0: 0, y1: 1, v: list(25, () => N) } }, 'negative class': { points: { x: [1, 2, 3], y: [1, 2, 3], c: Int8Array.from([-1, 0, 40]) } },
      equal: { equal: true, box: [0, 10, 0, 1], points: { x: [], y: [] }, lines: [{ points: [[0, 0], [10, 1]], wide: 8 }], rings: [{ x: 5, y: 0.5, rx: 1, ry: 1, turn: 0 }] },
    },
    surface: { empty: {}, flat: { x: [0, 1], y: [0, 1], w: 5, h: 5, z: new Float32Array(25).fill(2), at: [0.5, 0.5], path: [[0, 0]] }, bowl: { x: [-1, 1], y: [-1, 1], w: 31, h: 31, z: grid(31, 31, (a, b) => (a - 15) ** 2 + (b - 15) ** 2), path: many(40, (i) => [1 / (i + 1), -1 / (i + 1)]), others: [{ label: LONG, path: [[0, 0], [5, 5]] }], axes }, 'no numbers': { x: [-1, 1], y: [-1, 1], w: 6, h: 6, z: new Float32Array(36).fill(N), path: [[N, N]], at: [N, 1] }, huge: { x: [-E9, E9], y: [-1e-9, 1e-9], w: 9, h: 9, z: grid(9, 9, (a, b) => E9 * a * b), path: [[E9 * 9, 0], [0, 0]] }, holes: { x: [0, 1], y: [0, 1], w: 8, h: 8, z: grid(8, 8, (a, b) => (a > 5 ? N : a * b)) } },
    flow: { empty: {}, still: { x: [0, 1], y: [0, 1], arrows: { w: 3, h: 3, dx: new Float32Array(9), dy: new Float32Array(9) } }, turning: { x: [-1, 1], y: [-1, 1], arrows: { w: 21, h: 15, dx: grid(21, 15, (a, b) => b - 7), dy: grid(21, 15, (a) => 10 - a) }, paths: [{ points: many(200, (i) => [Math.cos(i / 9), Math.sin(i / 9)]), label: LONG, dash: true }, { points: [[0, 0]], tone: 'b', label: 'One' }], at: [0, 0], axes }, 'no numbers': { x: [-1, 1], y: [-1, 1], arrows: { w: 2, h: 2, dx: [N, N, 1, Infinity], dy: [1, N, 0, 1] }, paths: [{ points: [[N, 1], [1, N]] }, { points: [] }], at: [N, N] }, huge: { x: [0, E9], y: [0, 1e-9], arrows: { w: 4, h: 4, dx: new Float32Array(16).fill(E9), dy: new Float32Array(16).fill(1e-9) } } },
    tree: { empty: {}, 'no nodes': { nodes: [] }, root: { nodes: [{ id: 0, label: 'All', n: 10 }], lit: [0], path: [0] }, deep: { nodes: many(18, (i) => ({ id: i, parent: i ? i - 1 : null, label: LONG, split: i < 17 ? LONG : undefined, n: 18 - i, share: [i, 18 - i] })), path: [0, 1, 2] }, wide: { nodes: many(300, (i) => ({ id: `n${i}`, parent: i ? `n${Math.floor((i - 1) / 3)}` : null, label: `L${i}`, n: 300 - i, value: wave(E9)(i) })) }, strange: { nodes: [{ id: 'a', parent: 'nobody' }, { id: 'b', parent: 'a', n: N, value: N, share: [N, N] }, { id: 'c', parent: 'a', share: [] }, { id: 'd', parent: 'c', share: [0, 0] }], lit: ['gone'], path: ['gone'] } },
    net: { empty: {}, 'no layers': { layers: [] }, one: { layers: [{ label: 'Only', size: 1, act: [0] }] }, big: { layers: [{ label: LONG, size: 500, act: many(32, wave(2)) }, { label: 'H', size: 128, act: many(32, wave(1e-6)) }, { label: 'Out', size: 10, act: many(10, () => 0.1) }], weights: [{ from: 0, to: 1, rows: 32, cols: 32, values: list(1024, wave(1)) }, { from: 1, to: 2, rows: 32, cols: 10, values: list(320, wave(E9)) }], pass: 'forward', lit: 1 }, back: { layers: [{ size: 2, act: [1e-9, -1e-9] }, { size: 3, act: [0, 0, 0] }], weights: [{ from: 0, to: 1, rows: 2, cols: 3, values: [0, 0, 0, 0, 0, 0] }], pass: 'backward', lit: 0 }, strange: { layers: [{ label: 'A', size: 3, act: [N, Infinity, 1] }, { label: 'B', size: 0 }, { label: 'C', size: 4 }], weights: [{ from: 0, to: 9, rows: 3, cols: 1, values: [1, N, 2] }, { from: 0, to: 2, rows: 3, cols: 4, values: [] }], pass: 'forward' }, seven: { layers: many(7, (i) => ({ label: `Layer ${i}`, size: 64, act: many(32, wave(1)) })) } },
    matrix: { empty: {}, one: { rows: 1, cols: 1, values: [5], tone: 'one-sided', numbers: true }, equal: { rows: 4, cols: 4, values: new Float32Array(16).fill(3), tone: 'two-sided', numbers: true, lit: [[0, 0], [9, 9]] }, zero: { rows: 3, cols: 2, values: new Float32Array(6), tone: 'one-sided', numbers: true }, names: { rows: 12, cols: 12, values: list(144, wave(1)), rowNames: many(12, () => LONG), colNames: many(12, () => LONG), tone: 'two-sided', axes, numbers: true }, large: { rows: 400, cols: 300, values: list(120000, wave(1)), tone: 'two-sided' }, row: { rows: 1, cols: 200, values: list(200, wave(E9)), tone: 'two-sided' }, column: { rows: 60, cols: 1, values: list(60, wave(1e-9)), tone: 'one-sided', numbers: true }, 'no numbers': { rows: 3, cols: 3, values: [N, 1, Infinity, N, N, -Infinity, 1, 2], tone: 'two-sided', numbers: true } },
    pictures: { empty: {}, tone: { w: 8, h: 8, count: 12, values: new Uint8Array(768).map((_, i) => i % 256), tone: 'one-sided' }, one: { w: 1, h: 1, count: 1, values: new Uint8Array([200]) }, digits: { w: 28, h: 28, count: 40, values: new Uint8Array(40 * 784).map((_, i) => i % 255), captions: many(40, (i) => LONG + i), lit: [0, 39, 99] }, map: { w: 8, h: 8, count: 225, cols: 15, values: new Uint8Array(225 * 64).map((_, i) => i % 200) }, pair: { w: 8, h: 8, count: 20, cols: 10, values: new Uint8Array(1280) }, most: { w: 28, h: 28, count: 400, values: new Uint8Array(400 * 784) }, short: { w: 8, h: 8, count: 4, values: new Uint8Array(10) }, flat: { w: 64, h: 2, count: 3, values: new Uint8Array(384) } },
    cells: { empty: {}, one: { w: 1, h: 1, kinds: ['free'], agent: [0, 0], trail: [[0, 0]] }, maze: { w: 20, h: 14, kinds: many(280, (i) => ['free', 'wall', 'start', 'goal', 'cliff', 'hole', 'ice', 'wind', 'gale', 'moon'][i % 10]), values: list(280, wave(-5)), arrows: many(280, (i) => ['n', 'e', 's', 'w', null][i % 5]), agent: [3, 3], trail: many(200, (i) => [i % 20, i % 14]) }, equal: { w: 4, h: 4, kinds: many(16, () => 'free'), values: new Float32Array(16), arrows: many(16, () => 'n') }, strange: { w: 12, h: 4, kinds: [], values: list(48, (i) => (i % 2 ? N : E9)), agent: [99, -3], trail: [[0, 0], [99, 99]] }, 'no numbers': { w: 3, h: 3, kinds: many(9, () => 'free'), values: list(9, () => N) } },
    tokens: { empty: {}, 'no words': { rows: [{ label: 'Nothing', items: [] }] }, one: { rows: [{ items: [{ text: 'a', value: 1 }] }] }, text: { rows: [{ label: LONG, items: many(80, (i) => ({ text: ['the', 'river', '', '\n', 'Donaudampfschifffahrtsgesellschaft'][i % 5], value: wave(1)(i), tone: [undefined, 'main', 'c', 'quiet'][i % 4] })) }, { label: 'To', items: many(80, (i) => ({ text: `w${i}` })) }], links: many(900, (i) => [0, i % 80, 1, (i * 7) % 80, i % 50]) }, strange: { rows: [{ items: [{ text: LONG.repeat(3), value: N }, { value: E9 }, {}] }], links: [[0, 0, 0, 1, N], [5, 5, 5, 5, 1], [0, 0, 0, 2]] } },
    series: { empty: {}, one: { x: [5], lines: [{ label: 'One', y: [5] }], at: 5 }, equal: { x: many(50, (i) => i), lines: [{ label: 'Same', y: many(50, () => 4) }], at: 10, band: { low: many(50, () => 4), high: many(50, () => 4) } }, usual: { x: many(300, (i) => i), lines: [{ label: LONG, y: list(300, wave(4)), tone: 'quiet' }, { label: 'B', y: list(300, (i) => (i > 100 ? N : i)), tone: 'main', dash: true }, { label: 'Mute', y: list(300, wave(1)), mute: true }], band: { low: list(300, () => -1), high: list(300, (i) => (i % 7 ? 1 : N)) }, at: 40, rug: [1, 5, 900], whole: true, axes }, 'no numbers': { x: [N, N], lines: [{ label: 'x', y: [N, Infinity] }], at: N }, huge: { x: [0, E9], lines: [{ label: 'h', y: [-E9, E9] }, { label: 'short', y: [1] }, { label: 'dots', dots: true, x: [1, 2, 3], y: [1, 2, 3] }], mark: [5, 5], diagonal: true }, tiny: { x: [0, 1e-12], lines: [{ label: 't', y: [1, 1 + 1e-13] }] } },
    graph: { empty: {}, one: { nodes: [{ id: 1, x: 0, y: 0, label: 'Alone' }], edges: [[1, 1, 1]], lit: [1] }, same: { nodes: many(5, (i) => ({ id: i, x: 3, y: 3, label: LONG })), edges: [[0, 1], [1, 2, 0], [7, 8, 1]] }, many: { nodes: many(200, (i) => ({ id: `n${i}`, x: wave(E9)(i), y: wave(1e-9)(i + 7), label: `N${i}\n∂ ${i}`, tone: 'abcdefgh'[i % 8], value: i })), edges: many(600, (i) => [`n${i % 200}`, `n${(i * 13) % 200}`, wave(1)(i), i % 3 ? undefined : 'b']), directed: true, lit: ['n3', 'n5', 'gone'] }, strange: { nodes: [{ id: 'a', x: N, y: N, value: N }, { id: 'b', x: 1, y: Infinity, value: 'text' }], edges: [['a', 'b', N]] } },
    bars: { empty: {}, one: { items: [{ label: 'One', value: 0 }] }, equal: { items: many(5, (i) => ({ label: `B${i}`, value: 3 })) }, signs: { items: many(20, (i) => ({ label: LONG, value: wave(E9)(i), low: wave(E9)(i) - 1e8, high: wave(E9)(i) + 1e8 })), line: { value: 5e8, label: 'Limit' } }, strange: { items: [{ label: 'a', value: N }, { value: Infinity, low: N, high: 2 }, { label: '', value: 1e-12 }], limit: 1 }, many: { items: many(200, (i) => ({ label: String(i), value: i })) } },
    values: {
      empty: { frames: [], count: 0, at: 0 }, 'no values': { frames: [{ step: 0 }, { step: 1 }], count: 2, at: 1 }, one: { frames: [{ step: 0, values: { loss: 1 } }], count: 1, at: 0 },
      usual: (() => { const frames = many(300, (i) => ({ step: i * 2, values: { loss: 1 / (i + 1), held: 2 / (i + 1), accuracy: i / 300, accuracyHeld: i / 400, a: i, b: -i, c: 0 } })); return { frames, count: 300, at: 120 } })(),
      strange: { frames: [{ values: { loss: N } }, { values: { loss: Infinity } }, null, { values: { loss: E9, x: 1e-12 } }, {}, { step: 5, values: { loss: -E9 } }], count: 6, at: 3 }, equal: { frames: many(9, (i) => ({ step: i, values: { loss: 3 } })), count: 9, at: 8 }, long: (() => { const frames = many(6000, (i) => ({ step: i, values: { loss: wave(1)(i) } })); return { frames, count: 6000, at: 5999 } })(),
    },
  }
}
const runs = () => {
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), LONG = 'Thequickbrownfoxjumpsoverthelazydogwithoutasinglespaceinit'
  return {
    'no frames': { frames: [], views: ['plane', 'values'] }, 'one bare frame': { frames: [{}], views: ['plane'] }, 'no views': { frames: many(5, (i) => ({ step: i, say: `Step ${i}`, values: { loss: 5 - i } })), views: ['plane', 'values', 'bars:x'] },
    'strange words': { frames: many(4, (i) => ({ phase: ['a', 'b', 'nobody', undefined][i], step: 1e9 + i, say: i % 2 ? `${LONG} ${LONG}` : undefined, eq: ['one', 'gone', 'bad', undefined][i], put: { x: NaN, y: null, [LONG]: LONG }, values: { loss: i }, views: { 'bars:x': { title: `${LONG} ${LONG}`, items: [{ label: LONG, value: i }] } } })), views: ['bars:x', 'values', 'nonsense', { id: 'bars:y', title: LONG }], phases: [{ id: 'a', title: LONG }, { id: 'b', title: 'B' }, { id: 'never', title: 'Never' }], math: [{ id: 'one', title: LONG, tex: '\\sum_{i=1}^{n} \\bigl(x_i - y\\bigr)^2 + \\lambda \\lVert w \\rVert_1 + \\frac{1}{2}\\beta \\lVert w \\rVert_2^2 + \\cdots + \\int_0^1 f(t)\\,dt', signs: [['x', 'x']] }, { id: 'bad', tex: '\\frac{1', signs: [] }] },
    'many frames': { frames: many(3000, (i) => ({ phase: 'abcdefgh'[i % 8], step: i, say: `Round ${i}.`, values: { loss: 1 / (i + 1) }, views: { plane: { points: { x: [i, 1], y: [1, i] } } } })), views: ['plane', 'values'] },
    'nine phases': { frames: many(18, (i) => ({ phase: `p${i % 9}`, step: i, say: 'The mean is -216000 now.', values: { loss: i } })), views: ['plane', 'values'], phases: ['Start', 'Add up the scores', 'Turn scores into shares', 'Compare with the truth', 'Measure the slope', 'Step downhill', 'Jump with the curvature', 'Step with a guessed curvature', 'Arrived'].map((title, i) => ({ id: `p${i}`, title })) },
    'long names': { frames: many(6, (i) => ({ step: i, values: { loss: i }, views: { 'series:a': { title: 'How often each state comes after each other state', x: [0, 1, 2], lines: many(10, (j) => ({ label: `Machine ${j + 1}`, y: [j, 0, j] })) }, 'matrix:b': { title: 'The chance of each way through the states', rows: 2, cols: 2, values: [1, 2, 3, 4] } } })), views: ['matrix:b', 'series:a', 'values'] },
    'many pictures': { frames: [{ step: 0, say: 'One.', views: { ...Object.fromEntries(many(7, (i) => [`bars:${i}`, { title: `Picture number ${i}`, items: [{ label: 'a', value: 1 }] }])) } }], views: many(7, (i) => `bars:${i}`) },
  }
}

const server = await serve({ port: PORT, fixed: false }), home = server.resolvedUrls.local[0], // the next free port, where this one is taken
   browser = await chromium.launch({ channel: 'chrome', headless: true })
let bad = 0, good = 0
const fail = (...what) => { bad++; console.log('FAIL', ...what) }
const same = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(name, JSON.stringify(got), 'and not', JSON.stringify(want)); else good++ }
const t = String.raw
same('a year', told('months since January 1975, 2000 rows, f = -1'), 'months since January 1975, 2,000 rows, f = −1')
same('a formula at its gaps', partsOf(t`a = \frac{1 \quad 2}{3}, \quad b \qquad \left( c \quad d \right)`), [t`a = \frac{1 \quad 2}{3},`, 'b', t`\left( c \quad d \right)`])
same('the lines of a formula', rowsOf(t`\begin{aligned} a &= 1, & b &= 2 \\[2mm] c &= \begin{cases} 1 & x \\ 0 & y \end{cases} \end{aligned}`).map((r) => partsOf(r).map((p) => p.replace(/\s+/g, ' '))), [['a = 1,', 'b = 2'], [t`c = \begin{cases} 1 & x \\ 0 & y \end{cases}`]])
try {
  const page = await browser.newPage({ viewport: { width: 744, height: 800 } }), errors = []
  page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) errors.push(m.text().slice(0, 500)) }); page.on('pageerror', (e) => errors.push(String(e.stack).slice(0, 500)))
  await page.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} } }) // the server may not load the page again while it is tested
  const check = (name) => { if (errors.length) fail(name, errors.splice(0).slice(0, 2).join('\n     ')); else good++ }
  await page.goto(`${home}scripts/ml/stage/index.html?demo=told`, { waitUntil: 'load', timeout: 600000 }) // a busy machine needs long for the first page
  await page.waitForFunction(() => window.tell, null, { timeout: 600000 })
  const kinds = await page.evaluate(`window.cases = (${cases})(); window.runs2 = (${runs})(); Object.fromEntries(Object.entries(window.cases).map(([k, v]) => [k, Object.keys(v)]))`)
  // 1. Every view: each case after the other in the same picture, pointed at everywhere, described, and as a table
  for (const [id, names] of Object.entries(kinds)) {
    if (only && !only.includes(id)) continue
    for (const small of [false, true]) for (const name of [...names, ...[...names].reverse()]) {
      const r = await page.evaluate(async ([id, name, small]) => {
        const wait = (ms) => new Promise((f) => setTimeout(f, ms))
        window.tell({ key: `${id} ${small}`, id, view: window.cases[id][name], small, high: small ? 120 : 0 })
        await wait(25) // the next case comes while this one is still on its way
        const box = document.querySelector('.mls-box'), host = box?.host, out = { broken: box?.dataset.broken !== undefined, words: '', tips: [] }
        for (let t = 0; !host && t < 100; t++) { await wait(30); if (document.querySelector('.mls-box')?.host) break }
        if (small || !box?.host) return out
        const h = box.host, W = box.clientWidth, H = box.clientHeight, say = (q) => { if (q) out.tips.push([q.title, ...(q.rows ?? []).flat()].join(' ')) }
        h.safe(() => { for (let y = 2; y < H; y += Math.max(9, H / 14)) for (let x = 2; x < W; x += Math.max(9, W / 14)) { const q = h.pane.at?.(x, y, 30); say(q); if (q) { h.pane.hover = q.key; h.pane.point?.(); h.pane.draw(0.4); h.pane.draw(1); h.pane.hover = null } } })
        h.safe(() => { out.words = h.def.words(h.view, {}); const t = h.def.table(h.view, {}); out.head = t.head.length; for (let i = 0; i < Math.min(t.count, 30); i++) { const row = t.row(i); if (row.length !== t.head.length) out.uneven = `${row.length} cells under ${t.head.length} names`; out.tips.push(row.join(' ')) } h.def.legend?.(h.view, {}); h.def.modes?.(h.view, h.pane) })
        out.broken = box.dataset.broken !== undefined
        out.tips = out.tips.filter((t) => /NaN|undefined|\[object/.test(t)).slice(0, 2)
        out.wide = document.documentElement.scrollWidth - innerWidth
        return out
      }, [id, name, small])
      const what = `${id}, ${name}${small ? ', small' : ''}`
      if (r.broken) fail(what, 'could not be drawn'); if (r.tips?.length) fail(what, r.tips.join(' | ')); if (r.uneven) fail(what, r.uneven); if (r.wide > 0) fail(what, `${r.wide} px too wide`)
      if (!small && (!r.words || /NaN|undefined|Infinity/.test(r.words))) fail(what, 'says', r.words)
      check(what)
    }
  }
  // The names beside a plot change with the frame, also where the range stays as it was.
  for (const [id, name] of [['plane', 'usual'], ['series', 'usual'], ['surface', 'bowl'], ['flow', 'turning']]) {
    if (only && !only.includes(id)) continue
    const said = await page.evaluate(async ([id, name]) => {
      const view = window.cases[id][name] ?? window.cases[id].tiny, out = []
      for (const x of ['first', 'second']) { window.tell({ key: `names ${id}`, id, view: { ...view, axes: { x: `${x} across`, y: `${x} up` } } }); await new Promise((f) => setTimeout(f, 150)); const a = document.querySelector('.mls-box').host.pane.axes; out.push(a.nameX, a.nameY) }
      return out.join(', ')
    }, [id, name])
    if (said !== 'first across, first up, second across, second up') fail(`${id}: the names of the axes stay`, said); else good++
  }
  // A frame that is like the one before, in new lists, has to draw as much as that one did.
  for (const [id, name] of Object.entries({ plane: 'huge', surface: 'bowl', flow: 'turning', tree: 'deep', net: 'big', matrix: 'names', pictures: 'digits', cells: 'maze', tokens: 'text', series: 'usual', graph: 'many', values: 'usual' })) {
    if (only && !only.includes(id)) continue
    const ink = await page.evaluate(async ([id, name]) => {
      const out = [], wait = (ms) => new Promise((f) => setTimeout(f, ms)), seen = () => { const c = document.querySelector('.mls-box canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 40; return n }
      for (let i = 0; i < 3; i++) { window.tell({ key: `ink ${id}`, id, view: structuredClone(window.cases[id][name]) }); await wait(i ? 200 : 350); out.push(seen()) }
      return out
    }, [id, name])
    if (!(ink[0] > 500) || ink.some((n) => Math.abs(n - ink[0]) > ink[0] * 0.05)) fail(`${id}, ${name}: the same frame again draws something else`, ink.join(', ')); else good++
  }
  check('the same frame again')
  // Slanting names of a matrix stay inside, and words that are too many keep the newest in sight.
  for (const [id, name, high] of [['matrix', 'names', 0], ['tokens', 'text', 240]]) for (const width of [320, 744]) {
    if (only && !only.includes(id)) continue
    await page.setViewportSize({ width, height: 800 })
    const over = await page.evaluate(async ([id, name, high]) => {
      window.tell({ key: `in ${id} ${innerWidth}`, id, high, view: window.cases[id][name] }); await new Promise((f) => setTimeout(f, 300))
      const p = document.querySelector('.mls-box').host.pane
      if (id === 'tokens') { const c = p.chips.at(-1); return Math.max(c.y + c.h - p.h, -c.y) }
      return Math.max(...p.colWords.map((t, c) => (c % p.everyCol ? 0 : p.X(c + 0.5) - 2 + 0.71 * p.wide(t, p.nameFont)))) - p.w
    }, [id, name, high])
    if (over > 1) fail(`${id}, ${name} at ${width}`, `${Math.round(over)} px outside`); else good++
  }
  // Rows without a class: with the page's own word in the legend, or not in it at all. Maps: no black on light paper. The line of the slider: one.
  if (!only) {
    const look = (what) => page.evaluate(async (what) => { window.tell(what); await new Promise((f) => setTimeout(f, 700)); return document.querySelector('.mls-view, .mls')?.innerText ?? '' }, what)
    const some = { points: { x: [1, 2, 3], y: [3, 1, 2], c: [0, 1, -1] } }
    for (const [name, view, names, want] of [['no word', some, {}, null], ['a word of the view', { ...some, none: 'not seen yet' }, {}, 'not seen yet'], ['a word of the page', some, { none: 'Noise' }, 'Noise']]) { const text = await look({ key: `class ${name}`, id: 'plane', view, names }); if (/\bNone\b/.test(text) || (want && !text.includes(want))) fail(`plane, rows without a class, ${name}`, text.slice(0, 120)); else good++ }
    // A field that grows keeps lines all over it, and the names of two lines that end at one place stand apart
    const grown = await page.evaluate(async () => {
      const wait = (ms) => new Promise((f) => setTimeout(f, ms)), at = (k) => ({ field: { w: 20, h: 20, x0: 0, x1: 1, y0: 0, y1: 1, v: new Float32Array(400).map((_, i) => k * Math.sin(i / 60)) }, lines: ['true', 'net', 'mean'].map((label, i) => ({ label, points: [[0, 0.2], [0.5, 0.4], [0.9, 0.5 + i * 0.01 * k]] })) })
      let least = 99, over = 0
      for (const k of [0.1, 0.13, 0.2, 0.6, 1, 4, 4.5, 2, 0.3]) {
        window.tell({ key: 'grow', id: 'plane', high: 300, view: at(k) }); await wait(450)
        const p = document.querySelector('.mls-box').host.pane, lo = Math.min(...p.view.field.v), hi = Math.max(...p.view.field.v), q = p.ends
        least = Math.min(least, p.field.levels.filter((l) => l > lo && l < hi).length); if (q.length !== 3) over = 99
        for (const a of q) for (const b of q) if (a !== b && a.x < b.x + b.w && b.x < a.x + a.w && Math.abs(a.y - b.y) < 20) over++
      }
      return [least, over]
    })
    if (grown[0] < 5 || grown[1]) fail('plane, a field that grows and lines with names', `${grown[0]} lines in the field, ${grown[1]} names on each other`); else good++
    // Another text at the same places: no word may lie on another while it changes
    const mixed = await page.evaluate(async () => {
      const P = CanvasRenderingContext2D.prototype, real = P.fillText, clear = P.clearRect, TEXT = [['Hello', 'we', 'have', 'a', 'jacket', 'in', 'your', 'size'], ['win', 'a', 'holiday', 'in', 'the', 'mountains', 'now', 'free', 'reply', 'today'], ['see', 'you']]
      let line = [], most = 0
      P.clearRect = function (...a) { line = []; return clear.apply(this, a) }
      P.fillText = function (t, x, y, ...rest) { const w = this.measureText(t).width, m = this.textAlign === 'left' ? x + w / 2 : x; if (this.globalAlpha > 0.02) { for (const a of line) if (Math.abs(a[1] - y) < 10 && Math.abs(a[0] - m) < (a[2] + w) / 2) most++; line.push([m, y, w]) } return real.call(this, t, x, y, ...rest) }
      for (let i = 0; i < 6; i++) { window.tell({ key: 'mixed', id: 'tokens', high: 260, glide: 360, view: { rows: [0, 1, 2].slice(0, 2 + (i % 2)).map((r) => ({ label: r % 2 ? 'spam' : 'usual', items: TEXT[(i + r) % 3].map((text) => ({ text, value: 0.5 })) })) } }); await new Promise((f) => setTimeout(f, 600)) }
      P.fillText = real; P.clearRect = clear; return most
    })
    if (mixed) fail('tokens, another text', `${mixed} times a word lies on another`); else good++
    // A panel without height may not fail, and names beside a matrix are whole
    const tiny = await page.evaluate(async () => { for (const [id, high] of [['plane', 30], ['series', 24], ['values', 20], ['flow', 30]]) { window.tell({ key: `low ${id}`, id, high, view: window.cases[id]?.[Object.keys(window.cases[id])[2]], frames: id === 'values' ? [{ step: 0, values: { loss: 1 } }, { step: 1, values: { loss: 2 } }] : undefined, at: 1 }); await new Promise((f) => setTimeout(f, 250)) } const films = ['Harbour at Midnight', 'The Long Winter', 'Two Left Shoes', 'Paper Moons'], out = []; for (const wide of [330, 480, 900]) { document.querySelector('#root').style.width = `${wide}px`; window.tell({ key: `films ${wide}`, id: 'matrix', high: 380, view: { rows: 4, cols: 4, values: [...Array(16).keys()], rowNames: films, colNames: films } }); await new Promise((f) => setTimeout(f, 500)); const p = document.querySelector('.mls-box').host.pane; out.push(...p.rowWords.flat(), ...p.colWords) } document.querySelector('#root').style.width = ''; return out.filter((t) => t.includes('…')) })
    if (tiny.length) fail('matrix, names', tiny.join(', ')); else good++
    check('low panels')
    // Names of nodes that are all lit at once and stand close together: none lies on another, and each one speaks
    const nodes = await page.evaluate(async () => {
      const place = [[0, 8, 'x₁ = 0.5'], [0, 2, 'x₂ = −1'], [1, 10, 'w₁₁ = 1.1'], [1, 8.4, 'w₂₁ = 0.2'], [1, 7, 'b₁ = 0.3'], [1, 5, 'w₁₂ = −0.8'], [1, 2, 'w₂₂ = 1.3'], [1, 0.6, 'b₂ = 0.8'], [2, 8.4, 'a₁ = 0.85'], [2, 2, 'a₂ = 0.5'], [2.8, 8.4, 'h₁ = 0.691'], [2.8, 2, 'h₂ = 0.462'], [3.5, 10, 'v₁ = 0.4'], [3.5, 6, 'v₂ = 0.7'], [4.5, 5, 'ŷ = 0.9'], [5.4, 5, 'L = 0.98']], out = []
      for (const wide of [250, 340, 720]) for (const lit of [['0', '2', '3', '8'], ['1', '6', '9', '11'], []]) {
        document.querySelector('#root').style.width = `${wide}px`
        window.tell({ key: `nodes ${wide} ${lit}`, id: 'graph', high: wide < 400 ? wide * 0.95 : 420, view: { nodes: place.map(([x, y, t], i) => ({ id: String(i), x, y, label: `${t}\n∂ 0.146` })), edges: [['0', '2', 1], ['0', '8', 1], ['8', '10', 1]], lit } })
        await new Promise((f) => setTimeout(f, 500))
        const { list, w, h } = document.querySelector('.mls-box').host.pane, box = list.filter((a) => a.lines).map((a) => ({ t: a.lines[0], x: a.x + a.side[0], y: a.y + a.side[1], w: a.wide, h: a.high }))
        if (lit.some((i) => !list[i].lines)) out.push(`${wide}: a lit node is silent`)
        for (const a of list) if (a.lines && Math.abs(a.side[0]) < a.wide / 2 && Math.abs(a.side[1]) < a.high / 2) out.push(`${wide}: ${a.lines[0]} lies on its own node`)
        box.forEach((a, i) => { if (a.x - a.w / 2 < -0.5 || a.x + a.w / 2 > w + 0.5 || a.y - a.h / 2 < -0.5 || a.y + a.h / 2 > h + 0.5) out.push(`${wide}: ${a.t} outside`); box.slice(i + 1).forEach((b) => { const over = Math.min((a.w + b.w) / 2 - Math.abs(a.x - b.x), (a.h + b.h) / 2 - Math.abs(a.y - b.y)); if (over > 4) out.push(`${wide}: ${a.t} on ${b.t} by ${over.toFixed(0)}`) }) })
      }
      document.querySelector('#root').style.width = ''; return out
    })
    if (nodes.length) fail('graph, names of nodes', nodes.slice(0, 6).join(', ')); else good++
    // Short signs in rows stand exactly below each other
    const rows = await page.evaluate(async () => { window.tell({ key: 'signs', id: 'tokens', high: 260, view: { rows: ['5246625', '2211122', 'FFLLFFF'].map((t) => ({ label: t, items: [...t].map((text) => ({ text })) })) } }); await new Promise((f) => setTimeout(f, 400)); const c = document.querySelector('.mls-box').host.pane.chips.filter((q) => q.i >= 0); return c.every((q) => Math.abs(q.x - c.find((z) => z.i === q.i).x) < 0.5) })
    if (!rows) fail('tokens', 'signs do not stand below each other'); else good++
    const line = borders()
    if (line.share > 0.25 || line.labels > 0.75 || line.unseen > 0.15 || line.open) fail('plane, borders of classes', JSON.stringify(line)); else good++
    // Numbers of units are never cut, however narrow the layers stand
    const units = await page.evaluate(async () => { const out = []; for (const wide of [250, 290, 340]) for (const sizes of [[64, 128, 64, 32, 10], [784, 1200, 1200, 256, 128, 10]]) { document.querySelector('#root').style.width = `${wide}px`; window.tell({ key: `units ${wide} ${sizes}`, id: 'net', high: 260, view: { layers: sizes.map((size, i) => ({ size, label: i ? `layer ${i}` : 'in', act: [1, 0.5, 0] })), weights: [] } }); await new Promise((f) => setTimeout(f, 400)); for (const l of document.querySelector('.mls-box').host.pane.layers) if (/…|^$/.test(l.count)) out.push(`${wide}: "${l.count}" for ${l.size}`) } document.querySelector('#root').style.width = ''; return out })
    if (units.length) fail('net, numbers of units', units.join(', ')); else good++
    // Names of bars are whole at every width, and the rows stay inside the box that is made for them
    const named = await page.evaluate(async () => { const out = []; for (const wide of [250, 290, 340, 480, 900]) for (const names of [['Powers, column as it is', 'Powers, column from -1 to 1', 'Chebyshev', 'Legendre'], [1, 2, 3, 4, 5, 6].map((i) => `direction ${i}, spread ${(10 / i).toFixed(2)}`), ['A', 'B', 'A_name_of_a_column_without_any_space_in_it']]) for (const line of [undefined, { value: 2, label: 'Limit' }]) {
      document.querySelector('#root').style.width = `${wide}px`; window.tell({ key: `bars ${wide} ${names} ${!!line}`, id: 'bars', high: 'auto', view: { items: names.map((label, i) => ({ label, value: i + 1 })), line } }); await new Promise((f) => setTimeout(f, 250))
      const box = document.querySelector('.mls-box'), at = `${wide}${line ? ' with a limit' : ''}`; for (const e of box.querySelectorAll('.mls-bar-name')) if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) out.push(`${at}: "${e.textContent}" is cut`)
      if (box.scrollHeight > box.clientHeight + 1) out.push(`${at}: ${names[0]}… needs ${box.scrollHeight} of ${box.clientHeight} px`); const bar = Math.min(...[...box.querySelectorAll('.mls-bar-track')].map((e) => e.clientWidth)); if (bar < box.clientWidth * 0.22) out.push(`${at}: the bars are only ${bar} of ${box.clientWidth} px`) } document.querySelector('#root').style.width = ''; return out })
    if (named.length) fail('bars, names', named.slice(0, 8).join(', ')); else good++
    // A run that is empty at first: its first phase is lit and named as soon as the first frame is there, also when nothing plays
    const first = await page.evaluate(async () => {
      const run = new window.Player(), look = () => [[...document.querySelectorAll('.mls-rail [data-on]')].map((e) => (e.ariaLabel || e.textContent).trim()).join(), document.querySelectorAll('.mls-rail button').length]
      window.tell({ key: 'empty at first', frames: run, views: ['bars:x'], phases: [{ id: 'a', title: 'First' }, { id: 'b', title: 'Second' }] }); await new Promise((f) => setTimeout(f, 500)); const before = look()
      for (let i = 0; i < 6; i++) run.push({ step: i, phase: i < 3 ? 'a' : 'b', say: `Step ${i}.`, views: { 'bars:x': { items: [{ label: 'a', value: i }] } } }); await new Promise((f) => setTimeout(f, 500)); run.pause(); run.seek(0); await new Promise((f) => setTimeout(f, 300)); const start = look()
      run.seek(4); await new Promise((f) => setTimeout(f, 300)); return [before, start, look()] })
    same('the phase at step 0 of a run that was empty', first.map((e) => e[0]), ['', 'First', 'Second'])
    // Lines with an x of their own: a row of the table and the tip say what the line has at that x, and scattered points have nothing there
    const ownX = await page.evaluate(async () => {
      const { default: def } = await import('/src/ml/stage/views/series.js'), rows = (v) => { const t = def.table(v); return [t.head, ...Array.from({ length: t.count }, (_, i) => t.row(i))].map((r) => r.join(' ')) }, x = [3, 7, 28], mean = { label: 'mean', y: [4, 2, 1] }, dots = { label: 'rows', dots: true, x: [60, 0, 50, 10], y: [9, -9, 8, -8] }
      window.tell({ key: 'mixed', id: 'series', high: 300, view: { axes: { x: 'age' }, x, lines: [mean, dots, { label: 'level', x: [0, 60], y: [0, 60] }] } }); await new Promise((f) => setTimeout(f, 400))
      const box = document.querySelector('.mls-box'), a = box.host.pane.axes
      return { shared: rows({ axes: { x: 'age' }, x, lines: [mean, dots, { label: 'level', x: [0, 60], y: [0, 60] }], band: { low: [1, 2, 3], high: [5, 6, 7] } }), first: rows({ x: [0, 10, 20], lines: [{ label: 'run', x: [4, 16], y: [2, 5] }, { label: 'most', x: [0, 20], y: [0, 20] }, { label: 'all', y: [0, 100, 200] }], band: { low: [0, 1, 2], high: [0, 2, 4] } }), points: rows({ x: [0, 1], lines: [dots] }), tip: box.host.pane.at(a.X(7), a.top + a.ph / 2)?.rows } })
    same('the table of lines with an x of their own', ownX.shared, ['age mean level Low High', '3 4 3 1 5', '7 2 7 2 6', '28 1 28 3 7'])
    same('the table when the first line has an x of its own', ownX.first, ['x run most all Low High', '4 2 4 40 0.4 0.8', '16 5 16 160 1.6 3.2'])
    same('the table of points only', ownX.points, ['x rows', '60 9', '0 −9', '50 8', '10 −8'])
    same('the tip of lines with an x of their own', ownX.tip, [['mean', '2'], ['level', '7']])
    // The mark that is watched gets its name first, wherever it stands in the list
    const watched = await page.evaluate(async () => {
      window.tell({ key: 'watched', id: 'plane', high: 320, view: { marks: [{ x: 0, y: 0 }] } }); await new Promise((f) => setTimeout(f, 300)); const box = document.querySelector('.mls-box'), out = []
      for (let seed = 1; seed <= 24; seed++) { let s = seed * 7919; const r = () => (s = (s * 48271) % 2147483647) / 2147483647 - 0.5, others = Array.from({ length: 12 }, (_, i) => ({ x: r() * 1.1, y: r() * 1.3, label: `another ${i}`, tone: 'quiet' })), main = { x: 0, y: 0, label: 'watched', tone: 'main' }
        const side = (marks) => { box.host.show({ box: [-1, 1, -1, 1], marks }, 0); return JSON.stringify(box.host.pane.marks.find((m) => m.label === 'watched').side) }; out.push([side([main, ...others]), side([...others, main])]) }
      return out })
    if (watched.some(([a, b]) => a !== b) || watched.filter(([a]) => a !== 'null').length < 12) fail('the name of the watched mark', JSON.stringify(watched)); else good++
    // Pictures that a run never sends have no tab, those that come later join at their place without moving what was chosen
    const parts = async (wide) => page.evaluate(async (wide) => {
      const run = new window.Player(), wait = (ms = 260) => new Promise((f) => setTimeout(f, ms)), frame = (...ids) => ({ phase: 'a', say: 'Step.', values: { loss: 1 }, views: Object.fromEntries(ids.map((id) => [id, id.startsWith('bars') ? { title: id, items: [{ label: 'a', value: run.count }] } : { title: id, axes: { x: 'x' }, lines: [{ name: 'a', y: [1, 2, run.count] }] }])) })
      const look = () => { const el = document.querySelector('.mls'), of = (area) => [...el.querySelectorAll(`.mls-panel[data-area=${area}]:not([hidden])`)]; return { names: getComputedStyle(el.querySelector('.mls-head')).visibility, main: of('main').map((e) => e.ariaLabel), deck: of('deck').map((e) => e.ariaLabel), tabs: [...new Set([...el.querySelectorAll('.mls-tabs-all span')].map((e) => e.textContent))], high: of('main')[0].offsetHeight, plot: of('main')[0].querySelector('.mls-plot').offsetHeight } }
      document.querySelector('#root').style.width = `${wide}px`
      window.tell({ key: `parts ${wide}`, frames: run, views: ['series:lead', 'cells', 'bars:early', 'bars:one', 'bars:two', 'bars:three', 'bars:four', 'bars:five', 'pictures'], phases: [] }); await wait(500); const out = { empty: look() }
      run.push(frame('series:lead', 'bars:one', 'bars:two', 'bars:three', 'bars:four', 'bars:five')); await wait(); run.pause(); run.seek(0); await wait(); out.first = look()
      run.push(frame('bars:one')); run.seek(1); await wait(); out.second = look()
      const two = [...document.querySelectorAll('.mls-panel[data-area=deck]:not([hidden]) [role=tab]')].find((e) => e.textContent.trim() === 'bars:two'); two?.click(); await wait(); out.chosen = look()
      run.push(frame('bars:early')); run.seek(2); await wait(); out.joined = look()
      run.seek(0); await wait(); out.back = look(); document.querySelector('#root').style.width = ''; return out }, wide)
    for (const wide of [360, 1200]) { const p = await parts(wide), at = `parts at ${wide}`, text = JSON.stringify(p)
      same(`${at}: names before the first frame`, [p.empty.names, p.first.names], ['hidden', 'visible'])
      if (p.empty.plot < 100 || Math.abs(p.empty.high - p.first.high) > 2) fail(at, `the large picture jumps from ${p.empty.high} to ${p.first.high} px`); else good++
      if (/Grid|Pictures/.test(JSON.stringify([p.first, p.second, p.joined]))) fail(at, 'a part without a picture has a name', text); else good++
      same(`${at}: nothing came, nothing moves`, p.second, p.first)
      if (!/early/.test(JSON.stringify(p.joined)) || JSON.stringify([p.joined.main, p.joined.deck, p.joined.high]) !== JSON.stringify([p.first.main, ['bars:two'], p.first.high])) fail(at, 'a picture that comes later moves what was chosen', text); else good++
      same(`${at}: back before it came`, p.back, p.chosen) }
    // Until somebody chooses, the first picture of the list is the large one: when the first frame has only curves, and when a clock ran ahead of the first frame
    const leads = await page.evaluate(async () => {
      const wait = (ms = 300) => new Promise((f) => setTimeout(f, ms)), out = [], views = () => ({ 'series:lead': { title: 'The lead', x: [0, 1], lines: [{ label: 'a', y: [0, 1] }] }, 'bars:one': { title: 'One', items: [{ label: 'a', value: 1 }] } })
      const look = () => { const e = document.querySelector('.mls-panel[data-area=main]:not([hidden])'); return `${e.ariaLabel}${e.querySelector('.mls-box')?.host?.view ? '' : ', empty'}` }
      for (const wide of [360, 1000]) for (const way of ['curves first', 'before the first frame']) {
        document.querySelector('#root').style.width = `${wide}px`; const run = new window.Player(); window.tell({ key: `leads ${wide} ${way}`, frames: run, views: ['series:lead', 'cells', 'bars:one', 'values'], phases: [] }); await wait(400); run.pause()
        if (way === 'curves first') { run.push({ step: 0, say: 'Zero.', values: { loss: 2 } }); await wait(); run.push({ step: 1, say: 'One.', values: { loss: 1 }, views: views() }); run.seek(1) } else { run.at = -1; run.push({ step: 0, say: 'Zero.', values: { loss: 2 }, views: views() }) }
        await wait(); out.push(look()) }
      document.querySelector('#root').style.width = ''; return out })
    same('the large picture is the first of the list', leads, Array(4).fill('The lead'))
    // A picture that never rests is described all the same, and its description keeps up with it
    const heard = await page.evaluate(async () => {
      window.tell({ key: 'never at rest', id: 'bars', high: 260, view: { items: [{ label: 'a', value: 0 }] } }); await new Promise((f) => setTimeout(f, 60))
      const box = document.querySelector('.mls-box'), out = []; box.setAttribute('aria-label', 'Nothing to see yet')
      for (let i = 1; i <= 60; i++) { box.host.show({ items: [{ label: 'a', value: i }] }, 60); await new Promise((f) => setTimeout(f, 60)); if (i === 15 || i === 60) out.push([i, box.getAttribute('aria-label')]) }
      await new Promise((f) => setTimeout(f, 700)); return [...out, [60, box.getAttribute('aria-label')]].map(([i, s]) => [i, s, Number(/a: (\d+)/.exec(s)?.[1] ?? NaN)]) })
    if (!(heard[0][2] >= 1) || !(heard[1][2] >= 15) || heard[2][2] !== 60) fail('a picture that never rests', 'is not described', JSON.stringify(heard)); else good++
    // Names of many layers on a phone are whole and don't touch each other
    const many = await page.evaluate(async () => { const out = []; for (const wide of [250, 290, 340, 700]) for (const names of [['points', 'layer 1', 'layer 2', 'middle', 'layer 3', 'layer 4', 'copy'], ['inputs', 'hidden layer 1', 'hidden layer 2', 'hidden layer 3', 'outputs'], ['rows', 'words', 'sums', 'shares']]) {
      document.querySelector('#root').style.width = `${wide}px`; window.tell({ key: `names ${wide} ${names}`, id: 'net', high: 300, view: { layers: names.map((label) => ({ label, size: 24, act: [1, 0.5, 0] })), weights: [] } }); await new Promise((f) => setTimeout(f, 400))
      const pane = document.querySelector('.mls-box').host.pane, all = pane.layers.flatMap((l, i) => l.name.map((s, j) => { const half = pane.wide(s, pane.font1) / 2, x = Math.min(pane.w - half - 1, Math.max(half + 1, l.x)); return { i, s, y: l.foot + (l.name.length - 1 - j) * 15, x0: x - half, x1: x + half } }))
      pane.layers.forEach((l, i) => { if (l.name.join(' ') !== names[i]) out.push(`${wide}: "${l.name.join(' ')}" for ${names[i]}`) }); for (const a of all) for (const b of all) if (a.i < b.i && a.y === b.y && a.x1 + 2 > b.x0 && b.x1 + 2 > a.x0) out.push(`${wide}: ${a.s} touches ${b.s}`) } document.querySelector('#root').style.width = ''; return out })
    if (many.length) fail('net, names of layers', many.join(', ')); else good++
    const layers = await page.evaluate(async () => { window.tell({ key: 'layers', id: 'net', high: 260, view: { layers: ['inputs', 'hidden layer 1', 'hidden layer 2', 'outputs'].map((label, i) => ({ label, size: 3 + i, act: [1, 2, 3] })), weights: [] } }); document.querySelector('#root').style.width = '330px'; await new Promise((f) => setTimeout(f, 700)); const names = document.querySelector('.mls-box').host.pane.layers.map((l) => l.name.join(' ')); document.querySelector('#root').style.width = ''; return names })
    same('the names of the layers on a phone', layers, ['inputs', 'hidden layer 1', 'hidden layer 2', 'outputs'])
    // A long run whose frames lie closer together at its end: the steps under the curves don't touch each other
    const touch = await page.evaluate(async () => {
      const P = CanvasRenderingContext2D.prototype, real = P.fillText; let line = [], worst = []
      P.fillText = function (t, x, y, ...rest) { if (this.textAlign === 'center' && /^[\d,]+$/.test(t)) line.push([t, x, y, this.measureText(t).width]); return real.call(this, t, x, y, ...rest) }
      for (const wide of [260, 330, 480, 900]) for (const n of [40, 90, 160]) {
        document.querySelector('#root').style.width = `${wide}px`; line = []
        window.tell({ key: `long ${wide} ${n}`, id: 'values', high: 260, frames: Array.from({ length: n }, (_, i) => ({ step: Math.round(i < n * 0.8 ? 1.07 ** i * 3 : 60000 - (n - i) * 90), values: { loss: 1 / (i + 1) } })), at: n - 1 })
        await new Promise((f) => setTimeout(f, 500))
        for (const a of line) for (const b of line) if (a[0] !== b[0] && Math.abs(a[2] - b[2]) < 2 && a[1] <= b[1] && a[1] + a[3] / 2 + 4 > b[1] - b[3] / 2) worst.push(`${a[0]} and ${b[0]} at ${wide}`)
      }
      P.fillText = real; document.querySelector('#root').style.width = ''; return [line.length, [...new Set(worst)].slice(0, 3)]
    })
    if (!touch[0] || touch[1].length) fail('curves, the steps of a long run', touch.join(': ')); else good++
    const dark = await page.evaluate(async () => {
      document.documentElement.setAttribute('data-theme', 'light'); window.tell({ key: 'map', id: 'pictures', view: { w: 4, h: 4, count: 4, values: new Uint8Array(64), tone: 'one-sided' } }); await new Promise((f) => setTimeout(f, 700))
      const c = document.querySelector('.mls-box canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] < 120) n++
      document.documentElement.setAttribute('data-theme', 'dark'); return n
    })
    if (dark) fail('pictures with a tone, light', `${dark} black points`); else good++
  }
  // 2. Every width: nothing reaches over the window
  for (const width of [288, 320, 390, 744, 1024, 1366, 1600, 1920]) for (const height of width === 744 ? [320, 900] : [800]) {
    await page.setViewportSize({ width, height })
    const over = () => page.evaluate(() => { const R = document.querySelector('.mls, .mls-view')?.getBoundingClientRect(), out = []; if (document.documentElement.scrollWidth > innerWidth) out.push('the page'); for (const e of document.querySelectorAll('.mls *, .mls-view *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > R.right + (e.closest('.mls-view > .mls-head .mls-acts') ? 13 : 1) && !e.closest('.mls-tex, .mls-table, .mls-tabs-all, .mls-rail-all, .mls-room, [data-ghost], svg, .mls-tip, .ant-slider')) out.push(`${e.tagName}.${String(e.className).slice(0, 40)}`) } for (const h of document.querySelectorAll('.mls-head')) { const low = Math.max(...[...h.querySelectorAll('li, .mls-title, [role=tab]')].map((e) => e.getBoundingClientRect().bottom)), box = h.parentElement.querySelector('.mls-box')?.getBoundingClientRect(); if (box?.height && low > box.top + 1) out.push(`the line over a picture stands ${Math.round(low - box.top)} px in it`) } return out.slice(0, 3) })
    for (const [id, names] of Object.entries(kinds)) {
      if (only && !only.includes(id)) continue
      for (const name of names) {
        await page.evaluate(([id, name]) => new Promise((f) => { window.tell({ key: id, id, view: window.cases[id][name] }); requestAnimationFrame(() => setTimeout(f)) }), [id, name])
        const o = await over(); if (o.length) fail(`${id}, ${name} at ${width}`, o.join(', ')); else good++ // the button for the numbers may hang 12 px over the edge, so that its sign stands on it
      }
    }
    check(`views at ${width}`)
    if (only) continue
    for (const name of await page.evaluate(() => Object.keys(window.runs2))) {
      await page.evaluate((name) => window.tell({ key: name, ...window.runs2[name] }), name); await page.waitForTimeout(160)
      for (const key of ['End', 'ArrowLeft', 'Home', 'ArrowRight']) await page.keyboard.press(key)
      await page.waitForTimeout(60)
      const o = await over(); if (o.length) fail(`run ${name} at ${width}x${height}`, o.join(', '))
      const text = await page.evaluate(() => document.querySelector('.mls')?.innerText ?? ''); if (/NaN|undefined|\[object/.test(text)) fail(`run ${name} at ${width}`, text.match(/.{0,30}(NaN|undefined|\[object).{0,20}/)?.[0])
      const lines = await page.evaluate(() => [...document.querySelectorAll('.mls-track .ant-slider > *')].filter((e) => e.offsetWidth && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)' && !e.matches('.ant-slider-handle')).map((e) => e.offsetTop)); if (new Set(lines).size > 1) fail(`run ${name} at ${width}`, 'the slider has two lines', lines.join(', '))
      if (name === 'nine phases') {
        if (!text.includes('−216,000')) fail(`run ${name} at ${width}`, 'the number in the sentence', text.slice(0, 200))
        const highs = new Set()
        for (let i = 0; i < 9; i++) {
          const [cut, high, lit] = await page.evaluate(async (i) => { document.querySelectorAll('.mls-rail button')[i].click(); await new Promise((f) => setTimeout(f, 30)); const e = document.querySelector('.mls-phase'), b = document.querySelector('.mls-phases'); return [e ? e.scrollWidth > e.clientWidth : b.querySelector('ol').scrollWidth > b.clientWidth, b.clientHeight, e?.textContent ?? ''] }, i)
          highs.add(high); if (cut) fail(`run ${name} at ${width}`, `the name of phase ${i + 1} is cut: ${lit}`)
        }
        const thin = await page.evaluate(() => innerWidth < 700 || matchMedia('(pointer: coarse)').matches ? [...document.querySelectorAll('.mls-rail button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width < 43.5 || r.height < 43.5).length : 0); if (thin) fail(`run ${name} at ${width}`, `${thin} stations are smaller than a finger`)
        if (highs.size > 1) fail(`run ${name} at ${width}`, 'the row of phases changes its height', [...highs].join(', '))
      }
      check(`run ${name} at ${width}x${height}`)
    }
  }
} finally { await browser.close(); await server.close() }
console.log(bad ? `${bad} failed, ${good} good` : `All ${good} checks of the stage are good.`)
process.exit(bad ? 1 : 0)

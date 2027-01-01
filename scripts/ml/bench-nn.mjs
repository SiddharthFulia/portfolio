// How many training steps a second src/ml/core/nn makes: node scripts/ml/bench-nn.mjs [mlp|conv|lstm|transformer] [32|64]
// Each case runs in a process of its own, as in a visitor's browser. A step: batch, forward, backward, Adam.
// Counted in time of the processor, not of the clock, three times: the middle one counts. A busy machine still makes it slower (shared caches, lower clock).
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { makeNet } from '../../src/ml/core/nn/index.js'
import { makeRng } from '../../src/ml/core/rng.js'
import { makeOptimiser } from '../../src/ml/core/optim.js'
import { loadSet } from '../../src/ml/data/index.js'

const names = ['mlp', 'conv', 'lstm', 'transformer']
const [which, bits = '64', seconds = '2'] = process.argv.slice(2)
if (!which) {
  for (const name of names) for (const b of ['64', '32']) process.stdout.write(spawnSync(process.execPath, ['--expose-gc', fileURLToPath(import.meta.url), name, b], { encoding: 'utf8' }).stdout)
  process.exit()
}

const rng = makeRng(1), n = makeNet({ rng, type: bits === '32' ? Float32Array : Float64Array })
const rounds = { mlp: 1, conv: 1 }
let step, test = null, about
if (which in rounds) {
  const { X, y, n: rows } = await loadSet('digits'), order = rng.order(rows), cut = 1437
  const Z = X.map((v) => v / 16)
  let net
  if (which === 'mlp') { net = n.mlp([64, 64, 10]); about = 'MLP 64-64-10 on digits, batches of 32' } else {
    const a = n.conv(1, 8, 3, { pad: 1 }), b = n.conv(8, 16, 3, { pad: 1 }), o = n.dense(64, 10)
    net = (x) => o(n.flat(n.maxPool(n.relu(b(n.maxPool(n.relu(a(n.reshape(x, [x.shape[0], 1, 8, 8]))))))))) 
    about = 'conv 8 and 16 channels of 3 × 3, two pools, dense, on digits, batches of 32'
  }
  let at = 0
  step = () => {
    if (at + 32 > cut) { at = 0; const t = order.subarray(0, cut); rng.shuffle(t) }
    n.start()
    const l = n.crossEntropy(net(n.batch(Z, 64, order, at, at + 32)), n.batch(y, 1, order, at, at + 32))
    at += 32
    return l
  }
  test = () => {
    let right = 0
    n.inChunks(rows - cut, 128, (from, to) => {
      const z = net(n.batch(Z, 64, order, cut + from, cut + to)).data
      for (let i = from; i < to; i++) { let best = 0; for (let j = 1; j < 10; j++) if (z[(i - from) * 10 + j] > z[(i - from) * 10 + best]) best = j; if (best === y[order[cut + i]]) right++ }
    })
    return `${((100 * right) / (rows - cut)).toFixed(1)} % of ${rows - cut} held-out digits right`
  }
} else {
  const [T, B, V] = which === 'lstm' ? [40, 16, 27] : [32, 16, 27]
  const ids = (k) => Int32Array.from({ length: k }, () => rng.int(V))
  const x = ids(T * B), next = ids(T * B)
  if (which === 'lstm') {
    const r = n.lstm(V, 32), o = n.dense(32, V), hot = new n.type(T * B * V)
    x.forEach((c, i) => { hot[i * V + c] = 1 })
    step = () => { n.start(); return n.crossEntropy(o(r(n.input(hot, [T, B, V])).all), next) }
    about = 'LSTM with 32 units over 40 letters, 27 letters, 16 texts at a time'
  } else {
    const e = n.embedding(V, 32), b = n.transformerBlock(32, 4), o = n.dense(32, V)
    step = () => { n.start(); return n.crossEntropy(o(b(n.add(e(x, [B, T]), n.positions(T, 32)), { causal: true })), next) }
    about = 'transformer block 32 wide, 4 heads, 32 long, 16 texts at a time'
  }
}
const go = makeOptimiser('adam', { rate: 0.003 }, n.size)
const all = () => { const l = step(); n.backward(l); go(n.theta, n.grad); return l.item() }
for (let i = 0; i < 100; i++) all()
globalThis.gc?.()
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1e6 }
let steps = 0
const speeds = [0, 1, 2].map(() => {
  const begin = cpu()
  let k = 0, took = 0
  while (took < Number(seconds)) { for (let i = 0; i < 10; i++) all(); k += 10; took = cpu() - begin }
  steps += k
  return Math.round(k / took)
}).sort((a, b) => a - b)
console.log(`${which.padEnd(12)} ${bits} bits ${String(speeds[1]).padStart(6)} steps/s (${speeds[0]} to ${speeds[2]})  ${n.size} parameters, tape ${(n.held / 1e6).toFixed(1)} MB. ${about}${test ? `; after ${steps + 100} steps ${test()}` : ''}`)

// Matches the grains of one body to the next so the change sweeps across.
// Each body is ordered along a direction, roughened with noise so the edge
// breaks in clumps. The n-th grain to leave is the n-th to arrive.
import { fbm, ranks, rng } from './noise'
import { moon, saturn, station } from './shapes'

const keysAlong = (pos, [x, y, z], rough) => {
  const n = pos.length / 3
  const keys = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2]
    keys[i] = -(px * x + py * y + pz * z) + (fbm(px * 2.6 + 5, py * 2.6, pz * 2.6) - 0.5) * rough + (fbm(px * 9, py * 9 + 2, pz * 9) - 0.5) * rough * 0.35
  }
  return keys
}

// Reorder a body and pack it small: order[i] = which source point goes to slot i
const pack = ({ pos, nrm, meta }, order) => {
  const n = order.length
  const out = { pos: new Float32Array(n * 3), nrm: new Int8Array(n * 4), meta: new Uint8Array(n * 4) }
  for (let i = 0; i < n; i++) {
    const s = order[i]
    for (let a = 0; a < 3; a++) {
      out.pos[i * 3 + a] = pos[s * 3 + a]
      out.nrm[i * 4 + a] = Math.round(nrm[s * 3 + a] * 127)
    }
    for (let a = 0; a < 4; a++) out.meta[i * 4 + a] = Math.round(meta[s * 4 + a] * 255)
  }
  return out
}

const invert = (rank) => { const o = new Uint32Array(rank.length); rank.forEach((r, i) => { o[r] = i }); return o }

export default function buildGrains(n) {
  const rand = rng(5)
  const src = [moon(n), saturn(n), station(n)]

  // Shuffle first, so drawing only the first part of the list is a fair sample.
  const shuffled = Uint32Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const bodies = [pack(src[0], shuffled)]
  const sweep = [[0.86, 0.5, 0.05], [-0.45, 0.88, 0.1]]
  const order = sweep.map((dir, m) => {
    const leave = ranks(keysAlong(bodies[m].pos, dir, 0.62))
    const arrive = invert(ranks(keysAlong(src[m + 1].pos, dir, 0.4)))
    bodies.push(pack(src[m + 1], leave.map((r) => arrive[r])))
    return leave
  })

  // Per grain: when it leaves (first change, second change) and two dice rolls
  const seed = new Uint16Array(n * 4)
  for (let i = 0; i < n; i++) {
    seed[i * 4] = (order[0][i] / n) * 65535
    seed[i * 4 + 1] = (order[1][i] / n) * 65535
    seed[i * 4 + 2] = rand() * 65535
    seed[i * 4 + 3] = rand() * 65535
  }
  return { n, bodies, seed }
}

export const buffersOf = (g) => [g.seed.buffer, ...g.bodies.flatMap((b) => [b.pos.buffer, b.nrm.buffer, b.meta.buffer])]

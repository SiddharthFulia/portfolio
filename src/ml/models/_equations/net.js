// A small net with tanh for models in which a differential equation does the work. It is written by hand, without a tape, because both
// models need more than the gradient by the weights:
//   the derivatives of the answer by the inputs, up to the second, carried forward through the layers next to the value itself
//   the way back from any numbers at the output to the weights and to the inputs: aᵀ·∂f/∂θ and aᵀ·∂f/∂x
//
//   const net = smallNet([2, 16, 16, 1]), theta = net.start(rng)
//   const p = net.pass(m, K)              room for m points. p.x: the inputs, K blocks of m × d numbers; the caller fills them
//   net.forward(theta, p)                 → p.out, K blocks of m × outputs
//   net.backward(theta, p, g, grad, gx)   g: d loss / d p.out, same shape, is used up. Adds to grad and to gx; either may be null
// Blocks: K = 1: u.  2: u, ∂u/∂a.  3: u, ∂u/∂a, ∂²u/∂a².  4: u, ∂u/∂a, ∂²u/∂a², ∂u/∂b.  For the direction a the block 1 of p.x holds
// ∂x/∂a for every point (1 in the column of a, or the scale of that column), block 3 the same for b, block 2 zeros.
// theta: for each layer W (inputs × outputs, row by row), then b: the order of core/nn.
import { mulAdd, mulAddT } from '../../core/nn/kernels.js';
import { startWeights } from '../../core/nn/init.js';

export function smallNet(sizes) {
  const L = sizes.length - 1, at = [], spare = [];
  let size = 0;
  for (let l = 0; l < L; l++) { at.push(size); size += (sizes[l] + 1) * sizes[l + 1]; }
  // one array for each layer that every way back uses again
  const room = (l, n) => { if (!spare[l] || spare[l].length !== n) spare[l] = new Float64Array(n); else spare[l].fill(0); return spare[l]; };

  function pass(m, K = 1) {
    const A = sizes.map((s) => new Float64Array(K * m * s)), Z = K > 1 ? sizes.map((s, l) => (l && l < L ? new Float64Array(K * m * s) : null)) : null;
    return { m, K, A, Z, x: A[0], out: A[L] };
  }

  function forward(theta, p) {
    const { m, K, A, Z } = p, rows = K * m;
    for (let l = 0; l < L; l++) {
      const k = sizes[l], n = sizes[l + 1], W = at[l], b = W + k * n, mn = m * n, last = l === L - 1, z = Z && !last ? Z[l + 1] : A[l + 1], h = A[l + 1];
      for (let i = 0, q = 0; i < m; i++) for (let j = 0; j < n; j++) z[q++] = theta[b + j];          // the fixed number belongs to the value, not to its derivatives
      z.fill(0, mn);
      mulAdd(rows, n, k, A[l], 0, k, 1, theta, W, n, z, 0, n);
      if (last) break;
      for (let i = 0; i < mn; i++) {
        const v = Math.tanh(z[i]);
        h[i] = v;
        if (K === 1) continue;
        const d1 = 1 - v * v, za = z[mn + i];
        h[mn + i] = d1 * za;
        if (K > 2) h[2 * mn + i] = d1 * (z[2 * mn + i] - 2 * v * za * za);
        if (K > 3) h[3 * mn + i] = d1 * z[3 * mn + i];
      }
    }
    return p.out;
  }

  function backward(theta, p, g, grad, gx = null) {
    const { m, K, A, Z } = p, rows = K * m;
    for (let l = L - 1; l >= 0; l--) {
      const k = sizes[l], n = sizes[l + 1], W = at[l], b = W + k * n, mn = m * n, h = A[l + 1];
      if (l < L - 1) {
        const z = Z?.[l + 1];
        for (let i = 0; i < mn; i++) {                   // tanh′ = 1 − v², tanh″ = −2v·tanh′, tanh‴ = tanh′·(6v² − 2)
          const v = h[i], d1 = 1 - v * v;
          let back = g[i] * d1;
          if (K > 1) {
            const d2 = -2 * v * d1, za = z[mn + i], ga = g[mn + i];
            let first = ga * d1;
            back += ga * d2 * za;
            if (K > 2) {
              const gaa = g[2 * mn + i];
              back += gaa * (d2 * z[2 * mn + i] + d1 * (6 * v * v - 2) * za * za);
              first += 2 * gaa * d2 * za;
              g[2 * mn + i] = gaa * d1;
              if (K > 3) { const gb = g[3 * mn + i]; back += gb * d2 * z[3 * mn + i]; g[3 * mn + i] = gb * d1; }
            }
            g[mn + i] = first;
          }
          g[i] = back;
        }
      }
      if (grad) {
        mulAdd(k, n, rows, A[l], 0, 1, k, g, 0, n, grad, W, n);
        for (let i = 0, q = 0; i < m; i++) for (let j = 0; j < n; j++) grad[b + j] += g[q++];
      }
      if (l === 0) { if (gx) mulAddT(rows, k, n, g, 0, n, theta, W, n, gx, 0, k); break; }
      const next = room(l, rows * k);
      mulAddT(rows, k, n, g, 0, n, theta, W, n, next, 0, k);
      g = next;
    }
  }

  return {
    sizes, size, at, pass, forward, backward,
    units: sizes.reduce((a, b) => a + b, 0),
    start(rng) {
      const theta = new Float64Array(size);
      for (let l = 0; l < L; l++) startWeights('xavier', sizes[l], sizes[l + 1], 1)(theta.subarray(at[l], at[l] + sizes[l] * sizes[l + 1]), rng);
      return theta;
    },
  };
}
/** The layers of a net with `depth` hidden layers of `width` units. */
export const layersOf = (inputs, { depth, width }, outputs) => [inputs, ...Array.from({ length: depth }, () => width), outputs];
export const countOf = (sizes) => sizes.slice(1).reduce((sum, s, i) => sum + (sizes[i] + 1) * s, 0);

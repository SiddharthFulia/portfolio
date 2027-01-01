// The greatest eigenvalues of a symmetric matrix that is only known by what it does to a vector: Lanczos' method with restarts that keep the
// best directions (Krylov and Schur), every new direction at right angles to all others.
import { eigSym } from '../../core/linalg.js';

/**
 * greatest({ n, times, clean, want, rng }) is a generator. times(x, out): out = B·x. clean(x): takes away the directions that are known already
 * (they are not looked for). free: how many directions are left then.
 * After each step it yields { steps, size, top() }: top(k) gives the k best { values, vectors (rows) } so far. Yield back true to end early.
 * Returns { values, vectors (rows, length n), steps, off: the greatest error |B·v − θ·v| }.
 */
export function* greatest({ n, times, clean, want, free, rng, tol = 1e-10, most = 3000 }) {
  const k = Math.min(want, free), room = Math.min(free, Math.max(80, 4 * k)), Q = new Float64Array((room + 1) * n), H = new Float64Array(room * room), w = new Float64Array(n);
  let m = 0, steps = 0, link = 0, checked = false, next = 0;      // m: directions in Q whose picture B·q is known. link: length of the rest
  const row = (i) => Q.subarray(i * n, i * n + n);
  /** Takes out of w what lies along the first j directions, twice because of rounding. Gives the length that is left. */
  const square = (j, into = -1) => {
    for (let pass = 0; pass < 2; pass++) {
      clean(w);
      for (let i = 0; i < j; i++) {
        const o = i * n;
        let s = 0;
        for (let p = 0; p < n; p++) s += Q[o + p] * w[p];
        for (let p = 0; p < n; p++) w[p] -= s * Q[o + p];
        if (into >= 0) { H[i * room + into] += s; if (i !== into) H[into * room + i] += s; }
      }
    }
    let s = 0;
    for (let p = 0; p < n; p++) s += w[p] * w[p];
    return Math.sqrt(s);
  };
  /** A new random direction at place j, when nothing is left to follow. */
  const fresh = (j) => {
    for (let t = 0; t < 5; t++) {
      for (let p = 0; p < n; p++) w[p] = rng.normal();
      const s = square(j);
      if (s > 1e-8) { const q = row(j); for (let p = 0; p < n; p++) q[p] = w[p] / s; return; }
    }
    row(j).fill(0);
  };
  const small = (size) => { const A = new Float64Array(size * size); for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) A[i * size + j] = H[i * room + j]; return eigSym(A, size); };
  const lift = (S, size, count) => {
    const out = new Float64Array(count * n);
    for (let c = 0; c < count; c++) for (let i = 0; i < size; i++) { const s = S[c * size + i]; if (s === 0) continue; for (let p = 0, o = i * n, t = c * n; p < n; p++) out[t + p] += s * Q[o + p]; }
    return out;
  };
  const top = (count) => { const { values, vectors } = small(m), c = Math.min(count, m); return { values: values.slice(0, c), vectors: lift(vectors, m, c) }; };
  if (k < 1) return { values: new Float64Array(0), vectors: new Float64Array(0), steps: 0, off: 0 };
  fresh(0);
  for (;;) {
    times(row(m), w);
    for (let i = 0; i <= m; i++) H[i * room + m] = H[m * room + i] = 0;
    link = square(m + 1, m);
    m++; steps++;
    if (link > 1e-13) { if (m <= room) { const q = row(m); for (let p = 0; p < n; p++) q[p] = w[p] / link; } } else { link = 0; if (m < free) fresh(m); }
    const over = yield { steps, size: m, top };
    const full = m === room, end = over || steps >= most || m === free;
    if (!end && !full && (m < k || steps < next)) continue;
    next = steps + Math.max(3, Math.ceil(steps * 0.15));
    const { values, vectors } = small(m), rest = (i) => link * Math.abs(vectors[i * m + m - 1]), c = Math.min(k, m);
    let off = 0;
    for (let i = 0; i < c; i++) off = Math.max(off, rest(i));
    const good = c === k && off < tol;
    if (good && checked && !end) {                       // does the second start bring anything new among the best?
      const r = m > k ? rest(k) : Infinity;
      if (values[k] + 10 * r < values[k - 1] || r < tol * 100) return { values: values.slice(0, k), vectors: lift(vectors, m, k), steps, off };
    }
    if (end) return { values: values.slice(0, c), vectors: lift(vectors, m, c), steps, off };
    if ((good && !checked) || full) {
      // keep the best directions, go on with the rest; after the first good answer with a random one, so that equal eigenvalues are not missed
      const some = good && !checked ? k : Math.min(room - 2, k + Math.max(5, Math.floor((room - k) / 3))), kept = lift(vectors, m, some), last = Float64Array.from(row(m));
      Q.set(kept); H.fill(0);
      for (let i = 0; i < some; i++) H[i * room + i] = values[i];
      m = some;
      if (good && !checked) { checked = true; fresh(m); } else row(m).set(last);
      if (link === 0) fresh(m);
    }
  }
}

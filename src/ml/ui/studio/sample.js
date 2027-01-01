// A fair part of a data set: `most` of its rows, drawn by chance from a seed, in their old order. All of it when it is small enough.
import { makeRng } from '../../core/rng.js'

export function sampleOf(data, most, seed = 1) {
  const { X, y, n, d } = data
  if (!(n > most)) return data
  const rows = makeRng(seed).fork('studio').some(n, most).sort(), part = new Float64Array(most * d), answers = y ? new Float64Array(most) : null
  for (let i = 0; i < most; i++) { part.set(X.subarray(rows[i] * d, rows[i] * d + d), i * d); if (answers) answers[i] = y[rows[i]] }
  return { ...data, X: part, y: answers, n: most, of: n, rows }
}

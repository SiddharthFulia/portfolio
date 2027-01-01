// lookAt of a table, once for each table, in pieces: the page before the training and the report use the same one.
import { lookAt } from '../../core/analysis.js'

const known = new WeakMap()
export function* looked(data) {
  const key = data.X
  if (!known.has(key)) known.set(key, yield* lookAt(data))
  return known.get(key)
}

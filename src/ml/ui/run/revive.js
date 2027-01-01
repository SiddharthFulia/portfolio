// What a run on the server or the card says, in the shape a run in this browser has.

const list = (Kind, v) => (Array.isArray(v) ? Kind.from(v, (x) => x ?? NaN) : v ?? null)
const judged = (v) => v && { ...v, predictions: list(Float64Array, v.predictions), proba: list(Float64Array, v.proba) }

/** The result of runModel(), which came as JSON: lists of numbers are typed arrays again. */
export const revive = (result) => result && {
  ...result,
  rows: result.rows && { train: list(Int32Array, result.rows.train), test: list(Int32Array, result.rows.test) },
  held: judged(result.held), seen: judged(result.seen),
}

/**
 * One run.progress as frames. A small event brings them whole. Otherwise there is one for each point of the curves,
 * and only the newest has words, pictures and a phase: in which phase the earlier ones were, nobody has said.
 */
export function framesOf({ frames, phase, step, of, say, eq, put, points = [], views }) {
  if (frames?.length) return frames
  if (!(of > 0) && !points.length && !say && !views && !put) return [] // the card loads its rows: nothing was learned yet
  const list = points.map(({ step: at, ...values }) => ({ step: at, of, values }))
  if (!list.length || list.at(-1).step !== step) list.push({ step, of })
  Object.assign(list.at(-1), { phase, say, eq, put, views })
  return list
}

/** The curves that are kept of a run, as frames: its pictures are gone after a day. */
export function framesOfCurves(curves, { phase = '', of } = {}) {
  const { step = [], ...lines } = curves ?? {}, names = Object.keys(lines)
  return step.map((at, i) => ({ phase, step: at, of: of ?? step.at(-1), values: Object.fromEntries(names.filter((k) => lines[k][i] !== null && lines[k][i] !== undefined).map((k) => [k, lines[k][i]])) }))
}

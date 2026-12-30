// Plays an approach once and keeps every step: { frames, answer, error }.
//
// A frame is what `steps` yielded, with each view as it stands at that moment. A
// view that a step does not mention stays as it was, and is then the very same
// object, so the drawing of it can be skipped.

export const MOST_STEPS = 400
const OWN = new Set(['at', 'say', 'vars'])

// Maps and Sets become plain lists; the live arrays of the algorithm are copied.
const copy = (v) => {
  if (v instanceof Map) return [...v].map(([k, x]) => [copy(k), copy(x)])
  if (v instanceof Set) return [...v].map(copy)
  if (Array.isArray(v)) return Array.from(v, copy)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]))
  return v
}
// map.keys() and the like can be read once only: drawing it would take it from the algorithm.
const once = (v) => typeof v?.next === 'function' || (v && typeof v === 'object' && !(v instanceof Map || v instanceof Set) && Object.values(v).some(once))
const print = (v) => JSON.stringify(v, (_, x) => (x === undefined ? '\u0001' : typeof x === 'number' && !Number.isFinite(x) ? `\u0001${x}` : x))

export function runSteps(approach, input, most = MOST_STEPS) {
  const frames = []
  const names = Object.keys(approach.views)
  let now = {}, prints = {}
  try {
    const walk = approach.steps(copy(input))
    for (;;) {
      const { value, done } = walk.next()
      if (done) return { frames, answer: copy(value) }
      if (frames.length === most) return { frames, tooLong: true }
      const views = { ...now }
      for (const name of names) {
        if (!(name in value)) continue
        if (once(value[name])) throw new Error(`step ${frames.length + 1}, ${name}: holds an iterator, such as map.keys(). Write [...map.keys()]`)
        const state = copy(value[name]), text = print(state)
        if (prints[name] !== text) { views[name] = state; prints = { ...prints, [name]: text } }
      }
      const odd = Object.keys(value).find((k) => !OWN.has(k) && !names.includes(k))
      if (odd) throw new Error(`step ${frames.length + 1} draws "${odd}", which is not in views`)
      now = views
      frames.push({ at: value.at, say: value.say, vars: copy(value.vars ?? {}), views })
    }
  } catch (error) {
    return { frames, error }
  }
}

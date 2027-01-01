// What a run is worth in one number: the first score of its model on rows it has not seen.
//   scoreOf(x)              → { key, label, text }, label null when only the model knows its name
//   scoreOf(x, scoreNames)  → with the names of its model (model.js), { } when it has none
import { SCORES } from '../../core/metrics.js'
import { percent } from '../parts/percent.js'

const words = (key) => key.replace(/(?<=[a-z])[A-Z]/g, (c) => ` ${c}`).toLowerCase().replace(/^./, (c) => c.toUpperCase())

export function scoreOf({ scores }, names = null) {
  const of = scores?.test ?? scores?.train, key = Object.keys(SCORES).find((k) => Number.isFinite(of?.[k])) ?? Object.keys(of ?? {}).find((k) => Number.isFinite(of[k]))
  if (!key) return null
  const how = SCORES[key] ?? names?.[key], v = of[key]
  return { key, label: how?.label ?? (names ? words(key) : null), text: how?.form === 'percent' ? percent(v) : String(Number(v.toPrecision(3))).replace('-', '−') }
}

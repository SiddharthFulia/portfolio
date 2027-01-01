// The trained model of the run on show, ready to be asked: { run, saved, job }, or null
// until there is one. The one before stays until the next can answer. Nothing is fetched
// out of the run before somebody is near enough to ask (`wanted`).
//
//   run     handle of the worker: predict, ask, decided, make (src/ml/core/client.js)
//   saved   the model as plain JSON, for model.load() on the page itself
import { useEffect, useRef, useState } from 'react'
import { wakeModel } from '../../../core/client.js'
import { useRead } from '../../run/training'

export function useTrained(t, slug, data, wanted) {
  const result = useRead(t, (r) => r.result), [got, setGot] = useState(null), held = useRef(null)
  useEffect(() => {
    if (!result || !wanted) return undefined
    let on = true
    const { job } = t
    t.save().then(async (saved) => {
      const run = wakeModel(slug, saved, job.params)
      try { await run.result } catch (e) { run.drop(); throw e }
      if (!on) { run.drop(); return }
      held.current?.drop(); held.current = run
      setGot({ run, saved, job })
    }).catch(() => {}) // the run above says what went wrong
    return () => { on = false }
  }, [result, t, slug, wanted])
  useEffect(() => () => held.current?.drop(), [])
  return got && (got.job.data ?? null) === (data ?? null) ? got : null
}

// Starts a run in the web worker of src/ml/core and passes on what it says.
//
//   startRun({ slug, data, params, way, seed, look, show, share, budget }, { onFrames, onDone, onError })
//     → { stop, end, predict(X, n, { proba }) → { values, proba }, save() → plain JSON }
//
// `data`: a data set as src/ml/data loads it. Without a slug the frames are made up (madeUp.js).
import { startRun as begin } from '../../core/client.js'
import { madeUpRun } from './madeUp.js'

export function startRun({ slug, ...options }, { onFrames, onDone, onError }) {
  if (!slug) return madeUpRun(options, { onFrames, onDone })
  const run = begin(slug, options, { onFrames, onResult: onDone, onError })
  return { stop: run.stop, end: run.drop, predict: run.predict, save: run.save }
}

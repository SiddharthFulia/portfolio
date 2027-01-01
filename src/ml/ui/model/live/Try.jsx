// What can be done with the model once it is trained. Only what this model brings, and each
// box comes when somebody gets near it.
import { lazy, Suspense, useRef, useState } from 'react'
import Hold from '../Hold'
import { useNear } from '../useWayRuns'
import { useTrained } from './useTrained'
import './live.css'

const Play = lazy(() => import('./Play')), Make = lazy(() => import('./Make')), Pad = lazy(() => import('./Pad')), Message = lazy(() => import('./Message')), Ask = lazy(() => import('./Ask'))

/** Which boxes a model has on this data, or will have while the data is still on its way: a part that came in late would push down what stands below it. */
export function boxesOf(model, data) {
  const sorts = model.task === 'classification' && !!model.proba
  return [model.play && 'play', model.make && (!data || data.n) && 'make', sorts && data?.picture && 'pad', sorts && data?.texts && 'message', ...(model.ask ?? []).map((q) => `ask ${q.id}`)].filter(Boolean)
}
const BOX = { play: Play, make: Make, pad: Pad, message: Message }

export default function Try({ loaded, t, data, names }) {
  const { model } = loaded, box = useRef(null), [near, setNear] = useState(false), got = useTrained(t, loaded.page.slug, data, near)
  useNear(box, useRef(() => setNear(true)).current)
  return (
    <div ref={box} className="mlm-try">
      {boxesOf(model, data).map((id) => {
        const One = BOX[id] ?? Ask, wait = <div key={id} className="ml-panel mlm-box" data-wait aria-busy="true"><p className="ml-quiet">This opens when the run is over.</p></div>
        return near && got ? <Hold key={id} of={got}><Suspense fallback={wait}><One model={model} got={got} data={data} names={names} of={model.ask?.find((q) => `ask ${q.id}` === id)} /></Suspense></Hold> : wait
      })}
    </div>
  )
}

// One question to one source: waiting, the answer, or what went wrong.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Bone } from '../ui'
import { Result } from '../redesign/motion'
import Report from './reports'
import Trouble from './Trouble'
import { known, lookUp, pathOf } from './api'

/** state: 'wait' | 'done' | 'trouble' | 'idle' (nothing asked yet) */
export function useAnswer(tool, inputs, { on = true } = {}) {
  const key = pathOf(tool, inputs)
  const [state, setState] = useState(() => {
    const had = known(tool, inputs)
    return had ? { key, is: 'done', answer: had } : { key, is: on ? 'wait' : 'idle' }
  })
  const run = useRef(null)
  const ask = useCallback(async (again) => {
    run.current?.abort()
    const mine = new AbortController()
    run.current = mine
    const had = !again && known(tool, inputs)
    if (had) { setState({ key, is: 'done', answer: had }); return }
    // The old answer of the same question stays until the new one is there.
    setState((s) => (s.key === key && s.is === 'done' ? { ...s, busy: true } : { key, is: 'wait' }))
    try {
      const answer = await lookUp(tool, inputs, { again, signal: mine.signal })
      if (!mine.signal.aborted) setState({ key, is: 'done', answer })
    } catch (error) {
      if (!mine.signal.aborted) setState({ key, is: 'trouble', error })
    }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (on) ask(false); return () => run.current?.abort() }, [ask, on])
  // Between a new question and its effect: never the answer of another one.
  return [state.key === key ? state : { key, is: on ? 'wait' : 'idle' }, ask]
}

function Waiting({ tool, brief }) {
  const [long, setLong] = useState(false)
  useEffect(() => { const t = setTimeout(() => setLong(true), 4000); return () => clearTimeout(t) }, [])
  const who = tool.by?.[0].split(',')[0] || tool.title
  return (
    <div role="status" className="space-y-9">
      <p className="text-body text-ink-2">{long ? `Still waiting for ${who}. Some sources take ten seconds.` : `Asking ${who}`}</p>
      <div aria-hidden className="mo-sweep space-y-9">
        <div className="space-y-3"><Bone className="h-8 w-11/12 sm:h-9" /><Bone className="h-8 w-3/5 sm:h-9" /></div>
        {!brief && <Bone className="h-48 w-full !rounded-2xl sm:h-64" />}
        <div className="grid gap-x-12 gap-y-6 sm:grid-cols-2">{[70, 45, 55, 65].map((w) => <div key={w} className="flex gap-6 border-t border-line-strong pt-5"><Bone className="h-4 w-24" /><span className="flex-1"><Bone className="h-4" /></span></div>)}</div>
      </div>
    </div>
  )
}

export default function Answer({ state, ask, tool, inputs, others, brief }) {
  if (state.is === 'wait') return <Waiting tool={tool} brief={brief} />
  if (state.is === 'trouble') return <Trouble error={state.error} tool={tool} inputs={inputs} others={others} onRetry={() => ask(true)} />
  if (state.is !== 'done') return null
  return (
    <Result on={state.answer.at} how="open">
      <div aria-busy={state.busy || undefined} className={`transition-opacity ${state.busy ? 'opacity-50' : ''}`}><Report tool={tool} inputs={inputs} answer={state.answer} brief={brief} /></div>
    </Result>
  )
}

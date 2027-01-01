// The line in front of the slot, with one's own place in it. Draws nothing for a run that does not wait.
//
//   <Waiting run={t} onHere={() => …} />      onHere: train the same in this browser instead
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { useRead } from '../run/training.js'
import { about, IN } from './fmt.js'
import { useStatus } from './status.js'
import { QUEUED } from './words.js'
import './flow.css'

const SHOWN = 9
const nth = (n) => (n < 4 ? ['', 'next', 'second', 'third'][n] : `${n}th`)

/** The estimate runs down by itself between two words of the server. */
function useEstimate(ms) {
  const [left, setLeft] = useState(ms)
  useEffect(() => {
    setLeft(ms)
    if (!ms) return undefined
    const end = performance.now() + ms, t = setInterval(() => setLeft(Math.max(0, end - performance.now())), 1000)
    return () => clearInterval(t)
  }, [ms])
  return left
}

/** Everybody moves one place up when somebody is done: `gone` counts them, so each keeps its dot. */
function Line({ position, inLine }) {
  const last = useRef(position), gone = useRef(0)
  if (position < last.current) gone.current += last.current - position
  last.current = position
  const n = Math.max(position, inLine ?? position), list = Array.from({ length: Math.min(n, SHOWN) }, (_, i) => i + 1)
  const mine = position <= SHOWN
  return (
    <div className="mlf-line" aria-hidden="true">
      <span className="mlf-slot"><i /><i /><i /></span>
      <span className="mlf-people">
        {list.map((k) => <i key={gone.current + k} data-me={k === position || undefined} style={{ '--k': k - 1 }} />)}
      </span>
      {(n > SHOWN || !mine) && <span className="mlf-more ml-num" style={{ '--k': SHOWN }}>{mine ? `+${n - SHOWN}` : `you: ${position}`}</span>}
    </div>
  )
}

export default function Waiting({ run: t, onHere }) {
  const remote = useRead(t, (x) => x.remote), waits = remote && ['queued', 'feeding'].includes(remote.status) && remote.position > 0
  const left = useEstimate(waits ? remote.estimateMs : null), status = useStatus(Boolean(waits))
  const [moving, setMoving] = useState(false)
  if (!waits) return null
  const { position, inLine, where, why } = remote, other = where === 'gpu' ? 'server' : 'gpu', there = status?.[other]
  const faster = there?.on && !there.warm && !there.busy && !there.waiting && !there.running && (left ?? 0) > 20_000 && (other !== 'gpu' || there.models?.includes(t.job?.slug))
  const move = async () => { setMoving(true); try { await t.move(other) } catch { /* its turn has just come */ } setMoving(false) }
  return (
    <section className="ml-panel mlf-waiting" aria-label="Your place in the line">
      <Line position={position} inLine={inLine} />
      <div className="mlf-waiting-words" role="status">
        <h3 className="text-h3">{position === 1 ? 'You are next' : `You are ${nth(position)} in the line`}</h3>
        <p>{left === null ? 'How long it takes is not known yet.' : left < 4000 ? 'Your turn comes any moment.' : `Your turn comes in ${about(left)}.`} {inLine > position ? `${inLine - position} ${inLine - position === 1 ? 'person waits' : 'people wait'} behind you.` : ''}</p>
        {QUEUED[why] && <p>{QUEUED[why]}</p>}
      </div>
      <p className="ml-small">One run at a time works {IN[where]}. Everybody gets one turn before anybody gets a second.</p>
      <div className="mlf-acts">
        {onHere && <Button variant="secondary" onClick={onHere}>Train in this browser instead</Button>}
        {faster && <Button variant="secondary" loading={moving} onClick={move}>{other === 'server' ? 'Go to the server, it is free' : 'Go to the card, it is free'}</Button>}
        <Button variant="subtle" onClick={() => t.stop()}>Leave the line</Button>
      </div>
    </section>
  )
}

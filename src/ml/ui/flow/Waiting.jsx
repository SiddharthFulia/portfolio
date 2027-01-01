// The line in front of the slot, with one's own place in it. Draws nothing for a run that does not wait.
//
//   <Waiting run={t} onHere={() => …} stays />      onHere: train the same in this browser instead
//                                                    stays: the data lie only in this place, so no other one is offered
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { useRead } from '../run/training.js'
import { about, IN } from './fmt.js'
import { useStatus } from './status.js'
import { LONG } from './need.js'
import { MOVED, QUEUED } from './words.js'
import './flow.css'

const SHOWN = 9
const nth = (n) => (n < 4 ? ['', 'next', 'second', 'third'][n] : `${n}${(n % 100 > 10 && n % 100 < 14 ? '' : ['', 'st', 'nd', 'rd'][n % 10]) || 'th'}`)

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

/** Where a place is free a run stands in the line for a blink only: then nothing is shown that is gone again at once. */
function useReally(waits, first) {
  const [really, setReally] = useState(false)
  useEffect(() => { if (!waits) { setReally(false); return undefined } const t = setTimeout(() => setReally(true), first ? 600 : 0); return () => clearTimeout(t) }, [waits, first])
  return waits && really
}

/** Everybody moves one place up when somebody is done: `gone` counts them, so each keeps its dot. */
function Line({ position, inLine }) {
  const last = useRef(position), gone = useRef(0)
  if (position < last.current) gone.current += last.current - position
  last.current = position
  const n = Math.max(position, inLine ?? position), far = position > SHOWN
  // Far back in a long line: the first ones, a gap, and oneself. `at`: the place in the picture.
  const list = far ? [...Array.from({ length: SHOWN - 3 }, (_, i) => ({ k: i + 1, at: i })), { k: position, at: SHOWN - 1 }] : Array.from({ length: Math.min(n, SHOWN) }, (_, i) => ({ k: i + 1, at: i }))
  return (
    <div className="mlf-line" aria-hidden="true">
      <span className="mlf-slot"><i /><i /><i /><small>At work</small></span>
      <span className="mlf-people">
        {list.map(({ k, at }) => <i key={gone.current + k} data-me={k === position || undefined} style={{ '--k': at }}>{k === position && <small>You</small>}</i>)}
        {far && [0, 1, 2].map((i) => <i key={`gap${i}`} data-gap="" style={{ '--k': SHOWN - 3 + 0.18 + i * 0.5 }} />)}
        {!far && n > SHOWN && <b className="ml-num" style={{ '--k': SHOWN }}>+{n - SHOWN}</b>}
      </span>
    </div>
  )
}

export default function Waiting({ run: t, onHere, stays = false }) {
  const remote = useRead(t, (x) => x.remote), waits = remote && ['queued', 'feeding'].includes(remote.status) && remote.position > 0
  const left = useEstimate(waits ? remote.estimateMs : null), status = useStatus(Boolean(waits))
  const really = useReally(Boolean(waits), remote?.position === 1)
  const [moving, setMoving] = useState(false), long = useRef(false) // once said it stays: nothing moves when the wait gets shorter
  if (!waits) long.current = false
  if (!really) return null
  if (left > LONG && onHere) long.current = true
  const { position, inLine, where, why, auto } = remote, other = where === 'gpu' ? 'server' : 'gpu', there = status?.[other], slots = status?.[where]?.slots ?? 0, word = why === 'moved' && auto ? MOVED : QUEUED[why]
  // Whoever left the choice to us is moved without a button.
  const faster = !auto && !stays && there?.on && !there.warm && there.busy !== 'other' && there.estimateMs === 0 && (left ?? 0) > 20_000 && (other !== 'gpu' || there.models?.includes(t.job?.slug))
  const move = async () => { setMoving(true); try { await t.move(other) } catch { /* its turn has just come */ } setMoving(false) }
  return (
    <section className="ml-panel mlf-waiting" aria-label="Your place in the line">
      <div className="mlf-waiting-words" role="status">
        <h3 className="text-h3">{position === 1 ? 'You are next' : `You are ${nth(position)} in the line`}</h3>
        <p>{left === null ? 'How long it takes is not known yet.' : left < 4000 ? 'Your turn comes any moment.' : `Your turn comes in ${about(left)}.`} {inLine > position ? `${inLine - position} more behind you.` : ''}</p>
        {long.current && <p>You don’t have to wait: this browser can begin at once.</p>}
        {word && <p>{word}</p>}
      </div>
      <Line position={position} inLine={inLine} />
      <p className="ml-small">{slots > 0 && `${slots === 1 ? 'One run at a time works' : `Up to ${slots} runs work at the same time`} ${IN[where]}. `}Everybody gets one turn before anybody gets a second.</p>
      <div className="mlf-acts">
        {onHere && <Button variant={long.current ? 'primary' : 'secondary'} onClick={onHere}>Train in this browser instead</Button>}
        {faster && <Button variant="secondary" loading={moving} onClick={move}>{other === 'server' ? 'Go to the server, it is free' : 'Go to the card, it is free'}</Button>}
        <Button variant="subtle" onClick={() => t.stop()}>Leave the line</Button>
      </div>
    </section>
  )
}

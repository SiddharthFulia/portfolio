// Settings → Queues: does everything move, or is something stuck? Every line with what is ready, at work and
// done, the messages in it, and one message with its content, its way and its log. Live, as long as somebody
// looks (queues/store.js). What failed can be tried again, what waits or is at work can be taken out,
// and all that waits in one queue at once.
import { useEffect, useRef, useState } from 'react'
import { openVault } from '../../api/care'
import useMedia from '../../hooks/useMedia'
import { Bone, Button } from '../ui'
import { trouble } from './care/rules'
import Question from './care/Question'
import { overIt } from './house/Beside'
import useChosen from './house/useChosen'
import { Figures } from './house/parts'
import { number } from './house/say'
import { NoAnswer, Nothing } from './house/States'
import Lines from './queues/Lines'
import Messages from './queues/Messages'
import { emptyFails, emptyOrder, emptySays, outOrder, overall, pcSays, pressSays, sums } from './queues/say'
import useQueues, { again, empty, press, show } from './queues/store'
import useNow from './queues/useNow'
import './house/house.css'
import './care/care.css'
import './queues/queues.css'

const SUMS = ['Ready', 'At work', 'Finished today', 'Failed today']

function Lead({ state, now, onLine }) {
  const { lines, pc, live, error } = state, { tone, head, text, bad } = overall(lines, now, pc), numbers = sums(lines)
  return (
    <section aria-label="Queues at a glance" className="hs-panel hs-lead">
      <div className="hs-top"><h2 className="text-h3 text-ink-1">Queues</h2>{pc && <p className="qu-pc" data-on={pc.on || undefined}><i aria-hidden />{pcSays(pc, now)}</p>}</div>
      <div className="qu-glance">
        <div>
          <p className="qu-head" data-tone={tone} role="status"><i aria-hidden />{head}</p>
          {text && <p className="qu-text">{text}</p>}
          {bad.length > 0 && <ul className="qu-bad">{bad.map(({ line, word, why }) => <li key={line.queue}><p>{bad.length > 1 && <b>{line.label}: {word.toLowerCase()}. </b>}{why}</p><Button className="!min-h-11" aria-label={`Show the messages of ${line.label}`} onClick={() => onLine(line.queue, word === 'Stuck' || word === 'Slow' ? 'queued' : 'failed')}>Show them</Button></li>)}</ul>}
        </div>
        <Figures className="qu-sums" of={SUMS.map((name, i) => ({ name, value: i === 3 && numbers[3] > 0 ? <b data-bad>{number(numbers[3])}</b> : number(numbers[i]) }))} />
      </div>
      {!live && (error?.code === 'VAULT'
        ? <div className="cr-away sv-shut"><p role="alert"><b>The vault is closed</b> <span>These are the numbers from before.</span></p><Button onClick={async () => { if (await openVault()) again() }}>Open the vault</Button></div>
        : <p role="alert" className="hs-stale">{error?.code === 'AWAY' ? 'The server doesn\'t answer right now.' : trouble(error)} These are the numbers from before. It goes on by itself.</p>)}
    </section>
  )
}

/** Nothing is there yet. Waits the server for something itself, that is said after a while. */
function Waiting() {
  const [long, setLong] = useState(false)
  useEffect(() => { const t = setTimeout(setLong, 6000, true); return () => clearTimeout(t) }, [])
  return <><section className="hs-panel sv-wait"><Bone className="h-40" /><p role="status">{long && 'The server takes its time. It may be busy.'}</p></section><Bone className="h-72" /></>
}

export default function QueuesTab() {
  const state = useQueues(), now = useNow(), wide = useMedia('(min-width: 1024px)'), [chosen, choose, back] = useChosen('message', wide)
  const { lines, items, error, live, filter } = state, [ask, setAsk] = useState(null), [said, setSaid] = useState(null), list = useRef(null)
  const alone = (inside) => <div className="hs"><section className="hs-panel">{inside}</section></div>
  useEffect(() => setAsk(null), [wide, chosen]) // the question stands over the message, and goes with it
  useEffect(() => { if (!said) return undefined; const t = setTimeout(setSaid, 8000, null); return () => clearTimeout(t) }, [said])
  if (!lines) {
    if (error?.code === 'VAULT') return alone(<div role="alert" className="hs-state"><p className="hs-state-head">The vault is closed</p><p>Open it again to see the queues.</p><Button size="large" onClick={async () => { if (await openVault()) again() }}>Open the vault</Button></div>)
    if (error?.code === 'OLD') return alone(<Nothing head="This server can't show that yet">Its queues stand here as soon as its next version runs.</Nothing>)
    return error && !live ? alone(<NoAnswer status={error.status === 404 ? 0 : error.status} what="The queues" onAgain={again} />) : <div className="hs"><Waiting /></div>
  }

  const onLine = (queue, only = '') => {
    if (chosen && wide) back()
    show({ queue, state: only, q: '' })
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    list.current?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); list.current?.focus({ preventScroll: true })
  }
  // What the question is about goes on while it is open: a job that waited may be at work by now. Once it is pressed it
  // stands still (`pressed`): the queue is empty before the broker has answered, and "nothing waits any more" would sound like a no.
  const whole = ask?.line && (ask.pressed ?? lines.find((l) => l.queue === ask.line) ?? null)
  const asked = ask && !ask.line && (items?.find((m) => m.id === ask.id && ['queued', 'processing'].includes(m.state)) ?? ask)
  const carry = async (verb, m) => {
    try { await press(verb, m.id) } catch (e) { const say = pressSays(e, verb); throw say ? Object.assign(new Error(say), { code: e.code }) : e }
    setSaid(verb === 'again' ? `${m.label}, number ${m.job}: back in line.` : `${m.label}, number ${m.job}: taken out.`)
  }
  const clear = async (line) => {
    setAsk({ line: line.queue, pressed: line })
    try { setSaid(emptySays(line, await empty(line.queue))) } catch (e) { setAsk((was) => was?.pressed === line ? { line: line.queue } : was); throw ['VAULT', 'OLD'].includes(e.code) ? e : Object.assign(new Error(emptyFails(e)), { code: 'SAID' }) }
  }
  return (
    <div className="hs">
      <Lead state={state} now={now} onLine={onLine} />
      <Lines lines={lines} pc={state.pc} now={now} chosen={filter.queue} onLine={onLine} />
      <Messages box={list} state={state} now={now} wide={wide} chosen={chosen} said={said} onChoose={choose} onBack={back} onAgain={(m) => carry('again', m)} onOut={setAsk} onEmpty={(line) => { setSaid(null); setAsk({ line: line.queue }) }} />
      <Question getContainer={overIt} order={whole ? emptyOrder(whole) : asked ? outOrder(asked, now) : null} begin={() => (whole ? clear(whole) : carry('out', asked))} onClose={() => setAsk(null)} onDone={() => { if (!document.activeElement || document.activeElement === document.body) list.current?.focus({ preventScroll: true }) }} />
    </div>
  )
}

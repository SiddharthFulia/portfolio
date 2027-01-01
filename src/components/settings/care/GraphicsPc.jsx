// Settings → Server: the PC with the graphics card. What runs there, how the card is, and
// start, stop and restart. The PC asks the server for its orders, so a press can take a
// moment, and while it is off nothing is offered that couldn't work.
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { openVault } from '../../../api/care'
import { Bone, Button } from '../../ui'
import { canAll, canDo, cardOf, DOES, ONCE, standing, stateOf, workSays } from './pc'
import { look, orderOf } from './pcStore'
import { moment, size, trouble, upFor } from './rules'
import './work.css'

const VERB = { start: 'Start', stop: 'Stop', restart: 'Restart' }

function Card({ card }) {
  const all = cardOf(card)
  if (!all.length) return null
  return (
    <dl className="pc-card">
      {all.map((c) => <div key={c.key}><dt>{c.name}</dt><dd>{c.value}</dd>{c.part != null && <dd aria-hidden className="pc-bar" data-tone={c.tone}><i style={{ transform: `scaleX(${Math.min(1, Math.max(0.01, c.part))})` }} /></dd>}</div>)}
    </dl>
  )
}

function Program({ p, pc, order, onAsk }) {
  const [word, tone] = stateOf(p), work = workSays(p), at = order && !order.end, last = order && (order.end?.say ? order.end : order.lines.filter((l) => l.say && (!l.id || l.id === p.name || l.id === 'all')).at(-1)), verbs = at ? [] : canDo(pc, p)
  // A normal stop or restart that waits for its work can still be done at once.
  const waits = at && order.lines.some((l) => l.step === 'item' && l.state === 'finishing'), verb = waits && (order.verb ?? (/^Stop/.test(order.lines[0]?.say ?? '') ? 'stop' : 'restart'))
  const say = order?.away ? 'No answer right now. The order goes on without this page.' : last?.say, bad = order?.end?.end === 'failed'
  return (
    <li className="pc-row" id={`pc-${p.name}`} tabIndex={-1}>
      <div className="sv-name"><b>{p.label}</b><span aria-hidden={!!say || undefined} data-say={say ? (bad ? 'bad' : 'yes') : undefined}>{say || DOES[p.name]}</span><span role="status" className="sr-only">{say}</span></div>
      <div className="pc-now">
        <p className="sv-status" data-tone={tone}><i aria-hidden />{word}</p>
        <p>{[work, pc.watcher && p.state !== 'off' && p.since && `for ${upFor(p.since)}`, p.memory > 0 && size(p.memory)].filter(Boolean).join(', ')}</p>
      </div>
      <div className="pc-do">
        {verbs.map((v) => <Button key={v} className="!min-h-11" variant={v === 'start' ? 'primary' : 'secondary'} aria-label={`${VERB[v]} ${p.label}`} onClick={() => onAsk(v, p.name, 'normal')}>{VERB[v]}</Button>)}
        {waits && <Button className="!min-h-11" variant="danger" aria-label={`${VERB[verb]} ${p.label} at once`} onClick={() => onAsk(verb, p.name, 'force')}>At once</Button>}
      </div>
    </li>
  )
}

function Log({ log }) {
  const [open, setOpen] = useState(false)
  if (!log?.length) return null
  return (
    <div className="pc-log">
      <Button variant="subtle" className="!min-h-11 !px-0" aria-expanded={open} onClick={() => setOpen(!open)} icon={<ChevronDown size={16} className={open ? 'rotate-180' : ''} />}>{open ? 'Hide what was done there' : 'Show what was done there'}</Button>
      {open && <ol tabIndex={0} role="log" aria-label="Log of the PC" data-lenis-prevent>{[...log].reverse().map((l, i) => <li key={`${l.at}${i}`}><time dateTime={l.at}>{moment(l.at)}</time><span>{l.say}</span></li>)}</ol>}
    </div>
  )
}

//   state   usePc()     onAsk(verb, program, mode)   opens the question
export default function GraphicsPc({ state: { pc, error, jobs }, onAsk }) {
  if (error?.code === 'OLD' && !pc) return null
  const how = pc && standing(pc, moment), all = pc ? canAll(pc) : [], busy = pc?.on && pc.programs.some((p) => p.job)
  return (
    <section aria-label="Graphics PC" className="hs-panel sv-box">
      <div className="sv-box-head wk-head">
        <div><h3 id="pc-all" tabIndex={-1}>Graphics PC</h3>{how && <p className="pc-stand" data-on={pc.on || undefined}><i aria-hidden /><b>{how.head}</b></p>}</div>
        {all.length > 0 && <div className="wk-do">{all.map((v) => <Button key={v} className="!min-h-11" disabled={busy} onClick={() => onAsk(v, 'all', 'normal')}>{VERB[v]} all</Button>)}</div>}
      </div>
      {error && <p role="alert" className="cr-why">{trouble(error)}{pc ? ' This is from before.' : ''} {!pc && (error.code === 'VAULT' ? <Button className="!min-h-11" onClick={async () => { if (await openVault()) look() }}>Open the vault</Button> : <Button className="!min-h-11" onClick={look}>Try again</Button>)}</p>}
      {!pc ? !error && <Bone className="h-40" /> : (
        <>
          {how.text && <p className="pc-text">{how.text}</p>}
          {how.once && <p className="pc-once">{ONCE}</p>}
          {pc.on && <Card card={pc.card} />}
          {pc.on && <ul className="sv-list">{pc.programs.map((p) => <Program key={p.name} p={p} pc={pc} order={orderOf(jobs, p.name)} onAsk={onAsk} />)}</ul>}
          <Log log={pc.log} />
        </>
      )}
    </section>
  )
}

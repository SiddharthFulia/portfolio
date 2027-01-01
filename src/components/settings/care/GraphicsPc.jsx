// Settings → Server: the PC with the graphics card. What runs there, how the card is, and
// start, stop and restart. The PC asks the server for its orders, so a press can take a
// moment, and while it is off nothing is offered that couldn't work.
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { openVault } from '../../../api/care'
import { Bone, Button } from '../../ui'
import { cameTo, canAll, canDo, cardOf, DOES, ONCE, SCRIPT, scriptCan, scriptOf, standing, stateOf, unheard, workSays } from './pc'
import { isForced, verbOf } from './pcLines'
import PcLogs from './PcLogs'
import { look, orderOf } from './pcStore'
import { moment, size, trouble, upFor } from './rules'
import './work.css'

const VERB = { start: 'Start', stop: 'Stop', restart: 'Restart' }, WHOLE_VERB = { ...VERB, stop: 'Shut down' }

function Card({ card }) {
  const all = cardOf(card)
  if (!all.length) return null
  return (
    <dl className="pc-card">
      {all.map((c) => <div key={c.key}><dt>{c.name}</dt><dd>{c.value}</dd>{c.part != null && <dd aria-hidden className="pc-bar" data-tone={c.tone}><i style={{ transform: `scaleX(${Math.min(1, Math.max(0.01, c.part))})` }} /></dd>}</div>)}
    </dl>
  )
}

/** What becomes of an order for it: { at: it is being carried out, waits: it could still be done at once, say, bad }. The
    script may hang, so that can be asked for from the beginning; a program has to be waiting for its work. */
function told(order, name) {
  const at = !!order && !order.end, last = order && (order.end?.say ? order.end : order.lines.filter((l) => l.say && (name === 'script' || !l.id || l.id === name || l.id === 'all')).at(-1))
  return { at, waits: at && !isForced(order) && (name === 'script' ? ['stop', 'restart'].includes(verbOf(order)) : order.lines.some((l) => l.step === 'item' && l.state === 'finishing')), say: order?.away ? 'No answer right now. The order goes on without this page.' : last?.say, bad: order?.end?.end === 'failed' }
}

/** One row: what it is and does, how it stands, and its buttons. What was last said about an order stands where it says what it does. */
function Line({ name, label, does, say, bad, word, tone, facts, children }) {
  return (
    <li className="pc-row" id={`pc-${name}`} tabIndex={-1}>
      <div className="sv-name"><b>{label}</b><span aria-hidden={!!say || undefined} data-say={say ? (bad ? 'bad' : 'yes') : undefined}>{say || does}</span><span role="status" className="sr-only">{say}</span></div>
      <div className="pc-now">
        <p className="sv-status" data-tone={tone}><i aria-hidden />{word}</p>
        <p>{facts.filter(Boolean).join(', ')}</p>
      </div>
      <div className="pc-do">{children}</div>
    </li>
  )
}
const Do = ({ verb, children = VERB[verb], label, onClick, look }) => <Button className="!min-h-11" variant={look ?? (verb === 'start' ? 'primary' : 'secondary')} aria-label={label} onClick={onClick}>{children}</Button>

/** The script as a whole stands first. Without it nothing below it runs. */
function Script({ pc, order, onAsk }) {
  const how = scriptOf(pc)
  if (!how) return null
  const [word, tone, more] = how, { at, waits, ...said } = told(order, 'script')
  if (!at && pc.script.state === 'silent') said.say = null // "It runs again." is over when it doesn't answer any more
  else if (order?.end?.end === 'done') said.say = order.end.say || cameTo(verbOf(order), isForced(order)) || said.say
  return (
    <Line name="script" label={SCRIPT.name} does={SCRIPT.does} {...said} word={word} tone={tone} facts={[more, pc.script.state === 'running' && pc.script.since && `for ${upFor(pc.script.since)}`]}>
      {!at && scriptCan(pc).map((v) => <Do key={v} verb={v} label={`${WHOLE_VERB[v]} the program on the PC`} onClick={() => onAsk(v, 'script', 'normal')}>{WHOLE_VERB[v]}</Do>)}
      {waits && <Do look="danger" label="Force it now: the program on the PC" onClick={() => onAsk(verbOf(order), 'script', 'force')}>Force it now</Do>}
    </Line>
  )
}

//   held   the script as a whole is being ended or started, so its programs take no orders
function Program({ p, pc, order, held, onAsk }) {
  const quiet = unheard(pc), [word, tone] = quiet ? ['Not known right now', 'open'] : stateOf(p), { at, waits, ...said } = told(order, p.name)
  return (
    <Line name={p.name} label={p.label} does={DOES[p.name]} {...said} word={word} tone={tone} facts={quiet ? [] : [workSays(p), pc.watcher && p.state !== 'off' && p.since && `for ${upFor(p.since)}`, p.memory > 0 && size(p.memory)]}>
      {!at && !held && canDo(pc, p).map((v) => <Do key={v} verb={v} label={`${VERB[v]} ${p.label}`} onClick={() => onAsk(v, p.name, 'normal')} />)}
      {waits && <Do look="danger" label={`${VERB[verbOf(order) ?? 'restart']} ${p.label} at once`} onClick={() => onAsk(verbOf(order) ?? 'restart', p.name, 'force')}>At once</Do>}
    </Line>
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
  const how = pc && standing(pc, moment), held = !!pc?.script && (!!pc.script.job || ['stopping', 'silent'].includes(pc.script.state)), all = pc && !(pc.script && pc.script.state !== 'running') ? canAll(pc) : [], busy = held || (pc?.on && pc.programs.some((p) => p.job))
  return (
    <section aria-label="Graphics PC" className="hs-panel sv-box">
      <div className="sv-box-head wk-head">
        <div><h3 id="pc-all" tabIndex={-1}>Graphics PC</h3>{how && <p className="pc-stand" data-on={pc.on || undefined}><i aria-hidden /><b>{how.head}</b></p>}</div>
        {all.length > 0 && <div className="wk-do pc-every">{all.map((v) => <Button key={v} className="!min-h-11" disabled={busy} aria-label={pc.script ? `${VERB[v]} all programs` : undefined} onClick={() => onAsk(v, 'all', 'normal')}><span>{VERB[v]} all{pc.script && <span className="pc-word"> programs</span>}</span></Button>)}</div>}
      </div>
      {error && <p role="alert" className="cr-why">{trouble(error)}{pc ? ' This is from before.' : ''} {!pc && (error.code === 'VAULT' ? <Button className="!min-h-11" onClick={async () => { if (await openVault()) look() }}>Open the vault</Button> : <Button className="!min-h-11" onClick={look}>Try again</Button>)}</p>}
      {!pc ? !error && <Bone className="h-40" /> : (
        <>
          {how.text && <p className="pc-text">{how.text}</p>}
          {how.once && <p className="pc-once">{ONCE}</p>}
          {pc.on && <Card card={pc.card} />}
          {pc.on && (
            <ul className="sv-list">
              <Script pc={pc} order={orderOf(jobs, 'script')} onAsk={onAsk} />
              {pc.programs.map((p) => <Program key={p.name} p={p} pc={pc} order={orderOf(jobs, p.name)} held={held} onAsk={onAsk} />)}
            </ul>
          )}
          {pc.logs && <PcLogs pc={pc} jobs={jobs} />}
          <Log log={pc.log} />
        </>
      )}
    </section>
  )
}

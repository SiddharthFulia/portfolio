// Settings → Server: the code runner, the closed room in which programs of visitors run. Its
// owner sets it up here, renews it, and takes it away again, without a line to type. How it
// stands and what helps is decided in room.js; the steps of a job stand at the lower edge.
import { useEffect, useId, useRef, useState } from 'react'
import { Switch } from 'antd'
import { ChevronDown } from 'lucide-react'
import { getJudge, openVault } from '../../../api/care'
import { Bone, Button } from '../../ui'
import { Box, Figures, Mark, Pad } from '../house/parts'
import { addOrder, choices, details, ENDED, figures, installOrder, lacking, missing, orderFor, rights, shortOf, standing, whatOf, works } from './room'
import { jobTitle, moment, size, trouble } from './rules'
import './work.css'
import './room.css'

const isIts = (job) => job?.kind === 'judge'
/** The newest job for the code runner that this page knows of. */
const newest = ({ job, jobs, care }) => (isIts(job) ? job : isIts(care?.busy) ? care.busy : jobs?.find(isIts))

const isAtWork = (job, { gone }) => !!job && !job.end && !gone

/** { room, error, again }. Each question lets a script look on the server, so it is asked once, after each job for it, and on a press. */
export function useCodeRunner(state) {
  const [room, setRoom] = useState(null), [error, setError] = useState(null), [turn, setTurn] = useState(0), known = useRef(false)
  const on = !!state.care?.supported, job = newest(state), atWork = isAtWork(job, state), key = job && `${job.id} ${job.end ?? ''}`
  useEffect(() => {
    if (!on || (atWork && known.current)) return undefined
    let mine = true
    getJudge().then((d) => { if (mine) { known.current = true; setRoom(d); setError(null) } }, (e) => { if (mine) setError(e) })
    return () => { mine = false }
  }, [on, atWork, key, turn])
  return { room, error, again: () => setTurn((n) => n + 1) }
}

const WHAT_FOR = 'Runs the programs that visitors write, in a closed room.'
const Says = ({ bad, children, button }) => <div className="rr-says" data-bad={bad || undefined}><p role={bad ? 'alert' : undefined}>{children}</p>{button}</div>

/** Nothing is set up yet: two sizes to choose from, and the one button. */
function Choose({ room, off, onAsk, onStorage }) {
  const all = choices(room), [id, setId] = useState('small'), group = useId(), one = all.find((c) => c.id === id) ?? all[0], { disk } = room
  if (!one) return <p className="pt-none">This version of the server has nothing to set up.</p>
  return (
    <>
      <fieldset className="cr-modes rr-choices">
        <legend className="sr-only">How much</legend>
        {all.map((c) => (
          <label key={c.id}>
            <input type="radio" name={group} value={c.id} checked={c === one} disabled={off} onChange={() => setId(c.id)} /><b>{c.name}</b>
            <span>{c.languages}. {c.each}</span>
            <span className="rr-size"><b>{size(c.bytes)}</b> on the disk, <b>{size(c.loadBytes)}</b> to download</span>
          </label>
        ))}
      </fieldset>
      <div className="rr-go">
        {one.short ? <Button size="large" variant="primary" onClick={onStorage}>Go to Storage</Button> : <Button size="large" variant="primary" disabled={off} onClick={() => onAsk(installOrder(one, disk))}>Set up the code runner</Button>}
        {disk?.freeBytes != null && <p>{size(disk.freeBytes)} {/^1 /.test(size(disk.freeBytes)) ? 'is' : 'are'} free on the disk.{one.short > 0 && ` This needs ${size(one.short)} more, so clean something first.`}</p>}
      </div>
    </>
  )
}

/** What is there, and everything that can be done with it. `press`: what already has a button above. */
function There({ room, off, press, switching, onPress, onAsk, onStorage }) {
  const { state, disk } = room, langs = works(state.works), more = missing(room), short = more.length ? shortOf(disk, whatOf(more).needs) : 0, name = useId(), first = press === 'add' ? null : lacking(room)
  return (
    <>
      {state.ready && <Figures of={figures(state)} className="rr-figures" />}
      {langs.length > 0 && state.ready && <ul aria-label="Languages" className="rr-langs">{langs.map((l) => <li key={l.id}><b>{l.name}</b><span>{l.versions}</span></li>)}</ul>}
      <div className="rr-do">
        {press !== 'renew' && <Button disabled={off} onClick={() => onPress('renew')}>Renew</Button>}
        {press !== 'check' && <Button disabled={off} onClick={() => onPress('check')}>Check everything</Button>}
        {first && !first.short && <Button disabled={off} onClick={() => onPress('add')}>Add {first.name}</Button>}
        {state.ready && more.length > 0 && !short && <Button disabled={off} onClick={() => onAsk(addOrder(more, disk))}>Add more languages</Button>}
      </div>
      {state.ready && short > 0 && <div className="rr-short"><p>For more languages, {size(short)} more have to be free on the disk.</p><Button onClick={onStorage}>Go to Storage</Button></div>}
      <div className="rr-daily">
        <label htmlFor={name}><b>Renew once a day by itself</b><span>It looks for newer walls and uses them only when every one holds.</span></label>
        <Switch id={name} checked={state.daily === true} loading={switching} disabled={off} onChange={(on) => onPress(on ? 'switch-on' : 'switch-off')} />
      </div>
    </>
  )
}

function Exactly({ room }) {
  const facts = details(room), renewals = (room.state.renewals ?? []).slice(-5).reverse()
  if (!facts.length) return null
  return (
    <details className="rr-more">
      <summary><ChevronDown aria-hidden size={16} className="hs-turn" />Details</summary>
      <dl>
        {facts.map(([what, value]) => <div key={what}><dt>{what}</dt><dd>{value}</dd></div>)}
        {renewals.length > 0 && <div><dt>The last renewals</dt>{renewals.map((r) => <dd key={r.at}>{moment(r.at)}: {ENDED[r.end] ?? r.end}</dd>)}</div>}
      </dl>
    </details>
  )
}

//   runner       what useCodeRunner() says           state   what useCare() says          busy   the server takes no order right now
//   onAsk(order)   opens the question     onPress(what)   does it, or asks first        onStorage()   leads to where the disk can be cleaned
export default function CodeRunner({ runner, state, busy, onAsk, onPress, onStorage }) {
  const { room, error, again } = runner, job = newest(state), atWork = isAtWork(job, state), switching = atWork && /^switch/.test(job.ids?.[0])
  const box = (inside, tools, note = WHAT_FOR) => <Box title="Code runner" note={note} tools={tools} className="rr">{inside}</Box>
  if (error?.code === 'OLD' || room?.supported === false) return box(<Pad><p className="pt-none">{room?.why ?? 'This server can\'t do that yet. It comes with its next version.'}</p></Pad>)
  if (!room && !error) return box(<Pad><Bone className="h-52" /></Pad>)
  const ask = async () => { if (error?.code !== 'VAULT' || await openVault()) again() }
  if (!room) return box(<Pad><Says bad button={<Button onClick={ask}>{error.code === 'VAULT' ? 'Open the vault' : 'Try again'}</Button>}>{trouble(error)}</Says></Pad>)

  const how = standing(room), { kind } = how, [press, label] = how.press ?? [], off = busy || atWork, says = atWork && !switching ? null : how.says
  const help = { again: ask, storage: onStorage }[press] ?? (() => onPress(press))
  const note = atWork ? `${jobTitle(job)}. The steps are below.` : busy ? trouble({ code: 'BUSY' }) : WHAT_FOR
  return box(
    <Pad>
      {(says || press) && <Says bad={!!says && how.tone === 'bad'} button={press && <Button size="large" variant={press === 'again' ? 'secondary' : 'primary'} disabled={off && press !== 'storage'} onClick={help}>{label}</Button>}>{says ?? 'This is being worked on right now.'}</Says>}
      {kind === 'none' && <Choose room={room} off={off} onAsk={onAsk} onStorage={onStorage} />}
      {room.state?.at && <There room={room} off={off} press={press} switching={switching} onPress={onPress} onAsk={onAsk} onStorage={onStorage} />}
      {rights(room) && <p className="rr-note">{rights(room)}</p>}
      {room.state && kind !== 'none' && (
        <div className="rr-end">
          <Exactly room={room} />
          <Button variant="danger" disabled={off} onClick={() => onPress('undo')}>Remove the code runner</Button>
        </div>
      )}
    </Pad>,
    <Mark tone={atWork ? 'now' : how.tone}>{atWork ? 'At work' : how.word}</Mark>, note,
  )
}

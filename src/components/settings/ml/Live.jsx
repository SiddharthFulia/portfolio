// How it stands now: both places with who is training, the line, and the numbers of the machines.
// A new picture comes every second. Every row has its height before anything is in it, so nothing
// on the page moves when a run begins or ends.
import { memo, useState } from 'react'
import { DownOutlined, StopOutlined } from '@ant-design/icons'
import { time, when } from '../../../ml/ui/flow/fmt.js'
import { Bone, Button } from '../../ui'
import Face from '../house/Face'
import { askPlace, askStop } from './ask'
import { count, lineWords, nameOf, number, PLACE, placeWords, size, titleOf, todayWords, wayOf } from './say'

const LINK = { wait: 'Connecting', open: 'Live', lost: 'No connection', locked: 'The vault is closed', off: 'Not available' }
const degrees = (t) => `${Math.round(t)} °C`

function Slot({ run, onShow, onStop }) {
  if (!run) return <li className="mlo-slot mlo-free">Free</li>
  const { words, part } = wayOf(run), name = nameOf('runs', run)
  const facts = [words, run.memory > 0 && size(run.memory), run.temperature != null && degrees(run.temperature)].filter(Boolean)
  return (
    <li className="mlo-slot">
      <Button variant="bare" className="mlo-who" aria-label={`${name}, of ${run.person.name}. Show it in the list`} onClick={() => onShow(run)}>
        <Face figure={run.person.figure} name={run.person.kind === 'guest' ? run.person.name.slice(6) : run.person.name} size={38} />
        <span className="hs-who"><b>{name}</b><span>{[run.person.name, run.name && titleOf(run.model), run.rows > 0 && count(run.rows, 'row')].filter(Boolean).join(', ')}</span><span>{facts.join(', ') || 'Just begun'}</span></span>
        <span className="hs-fact"><b>{time(run.ms)}</b></span>
      </Button>
      <Button variant="subtle" className="mlo-stop" icon={<StopOutlined aria-hidden />} disabled={run.stopping} aria-label={run.stopping ? `${name} is stopping` : `Stop ${name}`} title={run.stopping ? 'It is stopping' : 'Stop'} onClick={() => onStop(run)} />
      <i aria-hidden className="mlo-bar" style={{ '--part': part ?? 0 }} />
    </li>
  )
}

function Line({ list, place, at, onShow }) {
  const words = lineWords(place)
  if (!list?.length) return <p className="mlo-line">{words}</p>
  return (
    <details className="mlo-lines">
      <summary className="mlo-line"><span>{words}</span><DownOutlined aria-hidden className="hs-turn" /></summary>
      <ol data-lenis-prevent>
        {list.map((run, i) => (
          <li key={run.id}>
            <Button variant="bare" className="hs-row" onClick={() => onShow(run)}>
              <span className="mlo-nr">{i + 1}</span>
              <span className="hs-who"><b>{nameOf('runs', run)}</b><span>{run.person.name}{run.goesOn ? ', goes on after a pause' : ''}</span></span>
              <span className="hs-fact"><b>{time(Math.max(0, at - run.since))}</b><span>{run.estimateMs ? `in about ${time(run.estimateMs)}` : place.closed ? 'waits' : 'soon'}</span></span>
            </Button>
          </li>
        ))}
      </ol>
    </details>
  )
}

function Place({ where, p, line, today, at, other, onShow, onStop, tell }) {
  const [busy, setBusy] = useState(false), slots = Math.max(p.slots, p.working.length)
  const press = () => { if (p.closed) setBusy(true); askPlace(where, p.closed, other, ({ error }) => { setBusy(false); tell(error ?? '') }) }
  return (
    <section aria-label={PLACE[where]} className="mlo-place" data-off={(where === 'gpu' && !p.on) || undefined} data-closed={p.closed ? '' : undefined}>
      <header><h3><i aria-hidden />{PLACE[where]}</h3><Button className="!min-h-[44px]" loading={busy} onClick={press}>{p.closed ? 'Take runs again' : 'Take no new runs'}</Button></header>
      <p className="mlo-words">{placeWords(where, p, at)}</p>
      <ul className="mlo-slots">{Array.from({ length: slots }, (_, i) => <Slot key={i} run={p.working[i]} onShow={onShow} onStop={onStop} />)}</ul>
      <Line list={line} place={p} at={at} onShow={onShow} />
      <p className="mlo-today">{todayWords(today)}</p>
    </section>
  )
}

const Fact = ({ name, value, under, part }) => <div><dt>{name}</dt><dd><b>{value}</b><span>{under}</span>{part != null && <i className="hs-meter" aria-hidden>{part > 0 && <i style={{ width: `${Math.min(100, part * 100)}%` }} />}</i>}</dd></div>
function Facts({ now }) {
  const { pieces, gpu, memory, room, listening } = now
  return (
    <dl className="mlo-facts">
      <Fact name="Pieces a second" value={pieces.perSecond.toLocaleString('en-GB')} under={`${number(pieces.coming)} on the way, ${size(pieces.held)} held`} />
      <Fact name="Card" value={gpu.temperature == null ? gpu.on ? 'unknown' : 'off' : degrees(gpu.temperature)} under={gpu.memoryTotal ? `${size(gpu.memoryFree)} of ${size(gpu.memoryTotal)} free` : 'no numbers from it'} />
      <Fact name="Memory of the API" value={size(memory.server)} under={`${size(memory.free)} of ${size(memory.all)} free`} />
      <Fact name="Room taken" value={size(room.bytes)} under={`of ${size(room.mostNow)}`} part={room.mostNow ? room.bytes / room.mostNow : 0} />
      <Fact name="Kept" value={count(room.runs, 'run')} under={`${count(room.datasets, 'table')}, ${count(room.models, 'model')}`} />
      <Fact name="Pages that follow a run" value={number(listening)} under="right now" />
    </dl>
  )
}

const Failed = memo(function Failed({ list, minute, onShow }) {
  if (!list) return <Bone className="h-12" />
  if (!list.length) return <p className="mlo-line">Nothing went wrong lately.</p>
  return (
    <details className="mlo-lines">
      <summary className="mlo-line"><span>What went wrong last: {nameOf('runs', list[0])}, {when(list[0].at, minute)}</span><DownOutlined aria-hidden className="hs-turn" /></summary>
      <ul data-lenis-prevent>
        {list.map((run) => (
          <li key={run.id}>
            <Button variant="bare" className="hs-row" onClick={() => onShow(run)}>
              <span className="hs-who mlo-full"><b>{nameOf('runs', run)}, {run.person.name}</b><span>{run.error}</span></span>
              <span className="hs-fact"><b>{when(run.at, minute)}</b><span>{PLACE[run.where]}</span></span>
            </Button>
          </li>
        ))}
      </ul>
    </details>
  )
})

const Waiting = () => (
  <div aria-busy className="mlo-places">{[0, 1].map((i) => <div key={i} className="mlo-place"><Bone className="h-11" /><Bone className="mt-4 h-20" /><Bone className="mt-3 h-20" /><Bone className="mt-3 h-12" /></div>)}</div>
)
/** No picture at all: why, and that it tries again by itself, unless somebody has to do something. */
function None({ link, words, again }) {
  const [head, text] = {
    lost: ['The server doesn\'t answer', 'It may be busy, or the connection is down. This tries again by itself.'],
    locked: ['The vault is closed', 'What goes on here is only for you. Open the vault to see it.'],
    off: ['Nothing to see right now', words || 'The server says this part is off, or it doesn\'t have it yet. This tries again by itself.'],
  }[link]
  return <div role="alert" className="hs-state"><p className="hs-state-head">{head}</p><p>{text}</p><Button size="large" className="!min-h-[44px]" onClick={again}>{link === 'locked' ? 'Open the vault' : 'Try now'}</Button></div>
}

export default function Live({ live, onShow, onStopped }) {
  const { now, line, failed, link, words, again } = live, [said, setSaid] = useState('')
  const stop = (run) => askStop(run, ({ error, run: after }) => { setSaid(error ?? ''); if (after) onStopped(after) })
  const openPlaces = now?.on ? ['server', 'gpu'].filter((w) => !now[w].closed && now[w].on) : []
  return (
    <section aria-label="Right now" className="hs-panel hs-lead mlo-now">
      <div className="hs-top">
        <h2 className="text-h3 text-ink-1">Machine learning</h2>
        <p role="status" className="mlo-link" data-link={link}><i aria-hidden />{LINK[link]}</p>
      </div>
      {!now ? link === 'wait' || link === 'open' ? <Waiting /> : <None link={link} words={words} again={again} /> : !now.on ? (
        <div className="hs-state"><p className="hs-state-head">Machine learning is off on the server</p><p>It begins by itself as soon as a good copy of the database is there.</p></div>
      ) : (
        <>
          {link !== 'open' && link !== 'wait' && <p role="alert" className="hs-stale mlo-stale">{link === 'locked' ? 'The vault is closed.' : 'The server doesn\'t answer.'} This is how it was {when(now.at)}. <Button variant="bare" className="mlo-again" onClick={again}>{link === 'locked' ? 'Open the vault' : 'Try now'}</Button></p>}
          {said && <p role="alert" className="hs-stale mlo-stale">{said}</p>}
          <div data-old={!['open', 'wait'].includes(link) || undefined}>
            <div className="mlo-places">
              {['server', 'gpu'].map((w) => <Place key={w} where={w} p={now[w]} line={line?.[w]} today={now.today[w]} at={now.at} other={openPlaces.find((o) => o !== w)} onShow={onShow} onStop={stop} tell={setSaid} />)}
            </div>
            <Facts now={now} />
            <Failed list={failed?.items} minute={Math.floor(now.at / 60_000) * 60_000 + 60_000} onShow={onShow} />
          </div>
        </>
      )}
    </section>
  )
}

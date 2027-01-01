// The messages, newest first, of one queue or of all: filtered by state, found by the number of the job. One
// of them stands beside the list, on a phone over it: its way, its content, its log, and what can be done.
import { useEffect, useRef, useState } from 'react'
import { Input, Select } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { Bone, Button } from '../../ui'
import { trouble } from '../care/rules'
import Beside from '../house/Beside'
import Message from './Message'
import { STATES, brokerSays, canEmpty, isLong, numberOf, stateOf, timesOf } from './say'
import { again, older, show } from './store'

const FEW = 12 // on a phone the list stands in the page, and the way down stays short
const ONLY = [{ key: '', label: 'All' }, ...STATES.map(([key, label]) => ({ key, label }))]
const NONE = { queued: 'Nothing waits.', processing: 'Nothing is at work.', finished: 'Nothing was finished in the last 14 days.', failed: 'Nothing has failed in the last 14 days.', stopped: 'Nothing was stopped in the last 14 days.' }

function Row({ m, line, pc, now, on, onPick }) {
  const { word, tone } = stateOf(m), { brief, long, tries } = timesOf(m, now), over = m.finishedAt && m.state !== 'stopped', slow = isLong(m, line, now, pc)
  return (
    <li>
      <Button variant="bare" className="hs-row qu-row" aria-pressed={on} onClick={() => onPick(m.id)}>
        <i aria-hidden className="qu-dot" data-tone={tone} />
        <span className="hs-who"><b>{m.order?.text || m.label}</b><span>{[m.order?.text && m.label, numberOf(m.job), over && long, tries].filter(Boolean).join(', ')}</span>{m.error && <span className="qu-why" data-tone={tone}>{m.error}</span>}</span>
        <span className="hs-fact"><b data-tone={tone}>{word}</b><span data-slow={slow || undefined}>{brief}</span></span>
      </Button>
    </li>
  )
}

export default function Messages({ box, state, now, wide, chosen, said, onChoose, onBack, onAgain, onOut, onEmpty }) {
  const { lines, items, next, messages, more, filter, pc, live, error } = state, line = lines.find((l) => l.queue === filter.queue)
  const [text, setText] = useState(filter.q), q = useDebouncedValue(text.trim().replace(/^#/, ''), 300)
  useEffect(() => { show({ q }) }, [q])
  useEffect(() => { if (!filter.q) setText('') }, [filter.queue, filter.state]) // eslint-disable-line react-hooks/exhaustive-deps
  // Beside the list stands the message somebody chose, or the first one there was. New ones don't push it away.
  const first = useRef(null), last = useRef(null), key = `${filter.queue}|${filter.state}|${filter.q}`
  if (first.current?.key !== key || first.current.id == null) first.current = { key, id: items?.[0]?.id ?? null }
  const id = chosen ?? (wide ? first.current.id : null), found = items?.find((m) => m.id === id) ?? null
  if (found) last.current = found
  const one = found ?? (last.current?.id === id ? last.current : null) // it doesn't fit the filter any more, but somebody is reading it
  const [many, setMany] = useState(FEW), rest = !wide && items?.length > many, seen = rest ? items.slice(0, many) : items
  useEffect(() => setMany(FEW), [key])
  const filtered = filter.q || filter.state || filter.queue
  return (
    <div className="hs-two">
      <section ref={box} tabIndex={-1} aria-label={line ? `Messages of ${line.label}` : 'Messages'} className="hs-panel hs-side qu-side">
        <div className="hs-tools">
          <div className="qu-title"><div><h3>{line ? line.label : 'All messages'}</h3>{line?.broker && <p>{brokerSays(line.broker)}</p>}</div>{line && canEmpty(line) && <Button className="!min-h-11" onClick={() => onEmpty(line)}>Empty this queue</Button>}</div>
          <div className="qu-find">
            <Select size="large" aria-label="Queue" value={filter.queue} onChange={(queue) => show({ queue })} options={[{ value: '', label: 'Every queue' }, ...lines.map((l) => ({ value: l.queue, label: l.label }))]} />
            <Input allowClear size="large" className="hs-find" prefix={<SearchOutlined aria-hidden />} placeholder="Number" aria-label="Find a message by the beginning of its number" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <CategoryRail label="State" value={filter.state} onChange={(s) => show({ state: s })} options={ONLY} small marks={false} />
          <p role="status" className="qu-said">{said}</p>
        </div>
        <div className="hs-scroll" data-lenis-prevent={wide || undefined}>
          {!messages ? <p className="hs-none hs-center">The server hasn't made its list of messages yet. That happens by itself with the next copy of the database.</p>
            : !items ? (live ? <div aria-busy>{[0, 1, 2, 3].map((i) => <Bone key={i} className="my-2 h-14" />)}</div> : <div className="hs-none hs-center"><p>{trouble(error)}</p><Button className="mt-3 !min-h-11" onClick={again}>Try again</Button></div>)
              : items.length ? <ul aria-label="Messages">{seen.map((m) => <Row key={m.id} m={m} line={lines.find((l) => l.queue === m.queue)} pc={pc} now={now} on={m.id === id} onPick={onChoose} />)}</ul>
                : <p className="hs-none hs-center">{filter.q ? `No number begins with "${filter.q}".` : NONE[filter.state] ?? 'There are no messages.'}</p>}
          {rest ? <Button className="qu-more" onClick={() => setMany(many + 25)}>Show more</Button> : items && messages && (next || (next === undefined && items.length >= 50)) && <Button className="qu-more" loading={more === 'busy'} onClick={() => { setMany(many + 25); older() }}>Show older ones</Button>}
          {more && more !== 'busy' && <p role="alert" className="cr-wrong">{trouble(more)}</p>}
          {items?.length === 0 && filtered && <Button className="qu-more" onClick={() => { setText(''); show({ queue: '', state: '', q: '' }) }}>Show all messages</Button>}
        </div>
      </section>
      <Beside wide={wide} sheet open={!!chosen && !!one} onBack={onBack} back="All messages" label="The chosen message">
        {one ? <Message key={one.id} m={one} now={now} onAgain={onAgain} onOut={onOut} /> : wide && <div className="hs-state"><p className="hs-state-head">{items && !items.length ? 'Nothing to show' : 'No message chosen'}</p></div>}
      </Beside>
    </div>
  )
}

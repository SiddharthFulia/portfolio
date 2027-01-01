// Every line as a row: who works on it, how it stands, what is ready, at work and done. A row leads to its
// messages. Lines where nothing waits and nothing came today stand together at the end, behind one line.
import { DownOutlined, RightOutlined } from '@ant-design/icons'
import { Button } from '../../ui'
import { count } from '../care/rules'
import { isIdle, short, span, standing, whoSays } from './say'

const number = (n) => (n ?? 0).toLocaleString('en-GB')
const FACTS = [['Ready', 'waiting'], ['At work', 'working'], ['Total', null], ['Done today', 'finishedToday'], ['Failed today', 'failedToday']]

function Line({ line, pc, now, on, onLine }) {
  const { tone, word } = standing(line, now, pc), oldest = line.waiting && line.oldestAt ? short(Math.max(0, now - Date.parse(line.oldestAt))) : null
  return (
    <li className="qu-line" data-on={on || undefined}>
      <div className="sv-name">
        <b><Button variant="bare" className="qu-open" aria-current={on || undefined} onClick={() => onLine(line.queue)}>{line.label}</Button></b>
        {line.at?.length > 0 && <code>{line.at.join(', ')}</code>}
        <span>{whoSays(line, pc, now)}</span>
      </div>
      <p className="qu-state" data-tone={tone}><i aria-hidden /><span>{word}</span></p>
      <dl>
        {FACTS.map(([name, key]) => { const n = key ? line[key] : (line.waiting ?? 0) + (line.working ?? 0); return <div key={name} data-none={!n || undefined} data-bad={(key === 'failedToday' && n > 0) || undefined}><dt>{name}</dt><dd>{number(n)}</dd></div> })}
        <div data-wide data-none={line.typicalMs == null || undefined}><dt>Usually takes</dt><dd>{span(line.typicalMs) ?? 'not known'}</dd></div>
        <div data-wide data-none={!oldest || undefined}><dt>Oldest waits</dt><dd>{oldest ?? 'none'}</dd></div>
      </dl>
      <RightOutlined aria-hidden className="qu-go" />
    </li>
  )
}

export default function Lines({ lines, pc, now, chosen, onLine }) {
  const busy = lines.filter((l) => !isIdle(l)), idle = lines.filter(isIdle), row = (l) => <Line key={l.queue} line={l} pc={pc} now={now} on={l.queue === chosen} onLine={onLine} />
  return (
    <section aria-label="Every queue" className="hs-panel sv-box">
      <div className="sv-box-head"><h3>Every queue</h3></div>
      {busy.length > 0 && <div aria-hidden className="qu-cols"><span>Queue</span><span>State</span>{FACTS.map(([name]) => <span key={name}>{name}</span>)}<span>Usually takes</span><span>Oldest waits</span><span /></div>}
      {busy.length > 0 ? <ul>{busy.map(row)}</ul> : <p className="hs-none qu-rest-none">Nothing waits, and nothing came today.</p>}
      {idle.length > 0 && (
        <details className="qu-idle">
          <summary><DownOutlined aria-hidden className="hs-turn" />{count(idle.length, 'queue', 'queues')} with nothing today</summary>
          <ul>{idle.map(row)}</ul>
        </details>
      )}
    </section>
  )
}

// The top of the guide: how much is going on, and where.
import { ReloadOutlined, WarningOutlined } from '@ant-design/icons'
import { Bone, Button } from '../../ui'
import CategoryRail from '../../redesign/ui/CategoryRail'
import CountRoll from '../../redesign/ui/CountRoll'
import Columns from './charts/Columns'
import { EVERY } from './useGuide'
import { SPANS, calls, count, number, percent, share, time, wait } from './guide'

const HOUR = 36e5
const TITLE = { 60: 'Right now', 24: 'The last 24 hours', 168: 'The last 7 days' }

/** How fresh the figures are, in a few words. The minutes and the hours come from two different questions. */
function Pulse({ live, usage, minutes, onAgain }) {
  const since = live.data?.since && new Date(live.data.since), young = since && Date.now() - since < HOUR
  if (live.state === 'locked') return <p className="ag-state" role="status">The vault is closed. <Button variant="subtle" onClick={onAgain}>Open it</Button></p>
  const { state, at } = minutes ? live : usage
  if (state === 'away') return <p className="ag-state" role="status"><WarningOutlined aria-hidden className="ag-bad" /> {at ? `No answer since ${time(at)}. Asking again.` : 'No figures at the moment. Asking again.'}</p>
  if (state === 'asking') return <p className="ag-state">Asking the server</p>
  if (!minutes) return <p className="ag-state">{live.state === 'none' && 'This server only counts by the hour. '}Renewed every minute, last at {time(at)}</p>
  return <p className="ag-state"><i key={live.at} aria-hidden className="ag-beat" />Live, renewed every {EVERY / 1000} seconds{young && `. The server started at ${time(since)}.`}</p>
}

function Fact({ name, children }) {
  return <div><dt>{name}</dt><dd>{children}</dd></div>
}

export default function ApisOverview({ shown, live, usage, span, spans, onSpan, onOpen, onAgain, away }) {
  const { whole, busiest, minutes, columns, bad, at } = shown ?? {}, rooms = live.data?.rooms
  const errors = whole && (whole.errors ? <><WarningOutlined aria-hidden className="ag-bad" /> {number(whole.errors)} <small>{share(whole.errors / Math.max(1, whole.calls))}</small></> : 'None')
  const most = columns?.length ? columns.indexOf(Math.max(...columns)) : -1
  const rest = whole && { value: whole.calls ? calls(whole.calls) : 'Nobody has asked for anything', words: SPANS[span].over, more: minutes && whole.calls && most < columns.length - 1 ? `, the most at ${time(at[most])}` : '' }
  const last = minutes && !whole.now ? columns.map(Boolean).lastIndexOf(true) : -1
  return (
    <section className="ag-panel ag-lead" aria-label={TITLE[span]} data-stale={(shown && (minutes ? live : usage).state === 'away') || undefined}>
      <header className="ag-top">
        <h2 className="text-panel font-semibold">{TITLE[span]}</h2>
        <Pulse live={live} usage={usage} minutes={span === '60'} onAgain={onAgain} />
        {spans.length > 1 && <CategoryRail small marks={false} label="Time" value={span} onChange={onSpan} options={spans.map((key) => ({ key, label: SPANS[key].label }))} />}
      </header>
      {!shown ? away ? <p className="ag-none" role="status">{span !== '60' ? 'The server doesn\'t answer for these hours.' : live.state === 'locked' ? 'The figures are behind the vault.' : 'There are no live figures at the moment.'} <Button variant="subtle" icon={<ReloadOutlined />} onClick={onAgain}>Try again</Button></p>
        : <div className="ag-lead-in"><div className="grid content-start gap-4"><Bone className="h-20" /><Bone className="h-32" /></div><Bone className="h-56" /></div> : (
        <>
          <div className="ag-lead-in">
            <div>
              <p className="ag-hero"><CountRoll value={minutes ? whole.now : whole.calls} /><span>{minutes ? `${whole.now === 1 ? 'call' : 'calls'} in the last 5 minutes` : `${whole.calls === 1 ? 'call' : 'calls'} ${SPANS[span].over}`}</span></p>
              <dl className="ag-facts">
                {minutes ? <Fact name="In the last hour">{number(whole.calls)}</Fact> : <Fact name="An average answer">{whole.avg == null ? 'Nothing asked' : wait(whole.avg)}</Fact>}
                <Fact name="Errors">{errors}</Fact>
                {minutes ? rooms && <Fact name="Playing with others">{rooms.players ? count(rooms.players, 'person', 'people') : 'Nobody'}</Fact> : <Fact name="From memory">{whole.cached == null ? 'Nothing asked' : percent(whole.cached)}</Fact>}
              </dl>
            </div>
            <Columns at={at} values={columns} bad={bad} span={span} rest={rest} label={`Calls ${SPANS[span].over}`} />
          </div>
          {whole.calls > 0 && (<div className="ag-where">
            <h3>{minutes ? 'Where, in the last 5 minutes' : 'Where'}</h3>
            {busiest.length ? (
              <ul>
                {busiest.map((s) => (
                  <li key={s.id}>
                    <Button variant="bare" onClick={() => onOpen(s.id)}>
                      <span>{s.title}</span><b>{number(s.n)}</b>
                      <i aria-hidden style={{ '--part': s.n / busiest[0].n }} />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : <p>Nobody has asked for anything.{last >= 0 && ` The last call came at ${time(at[last])}.`}</p>}
          </div>)}
        </>
      )}
    </section>
  )
}

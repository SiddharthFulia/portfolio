// Every queue as a row of the table of the settings: who works on it, how it stands, what is ready, at work and
// done. A row leads to its messages. Queues where nothing waits and nothing came today stand at the end.
import { Button } from '../../ui'
import { Box, Mark } from '../house/parts'
import { number } from '../house/say'
import Table from '../house/Table'
import { isIdle, short, span, standing, whoSays } from './say'

const MARKS = { bad: 'bad', slow: 'now', now: 'now', wait: 'open', none: 'open' }, FIRST = ['bad', 'slow', 'now', 'wait', 'none']
const FEW = 5 // so many are on show, also on a day when nothing came at all
const quiet = (text) => <span className="qu-zero">{text}</span>
/** A zero is quiet, and a card on a phone leaves it out, unless something is in this queue right now (`now`). */
const sum = (name, key, { now, tone } = {}) => ({ key, name, num: true, sort: true, cell: (l) => (l[key] ? <span data-tone={tone}>{number(l[key])}</span> : now && l.total ? '0' : quiet('0')) })
const waits = (l, now) => (l.waiting && l.oldestAt ? Math.max(0, now - Date.parse(l.oldestAt)) : null)

export default function Lines({ lines, pc, now, chosen, onLine }) {
  const rows = [...lines.filter((l) => !isIdle(l)), ...lines.filter(isIdle)].map((l) => ({ ...l, total: (l.waiting ?? 0) + (l.working ?? 0) })), busy = rows.filter((l) => !isIdle(l)).length
  return (
    <Box title="Every queue" note={busy ? null : 'Nothing waits, and nothing came today.'}>
      <Table
        label="Every queue" className="qu-table" rows={rows} id={(l) => l.queue} first={Math.max(FEW, busy)} cards={860}
        columns={[
          { key: 'label', name: 'Queue', sort: true, cell: (l) => <div><Button variant="bare" className="qu-open" aria-current={l.queue === chosen || undefined} onClick={() => onLine(l.queue)}>{l.label}</Button><small>{whoSays(l, pc, now)}</small>{l.at?.length > 0 && <small><code>{l.at.join(', ')}</code></small>}</div> },
          { key: 'state', name: 'State', side: true, sort: (l) => FIRST.indexOf(standing(l, now, pc).tone), cell: (l) => { const { tone, word } = standing(l, now, pc); return <span className="qu-state" data-tone={tone}><Mark tone={MARKS[tone]}>{word}</Mark></span> } },
          sum('Ready', 'waiting', { now: true }), sum('At work', 'working', { now: true }), sum('Total', 'total'), sum('Done today', 'finishedToday'), sum('Failed today', 'failedToday', { tone: 'bad' }),
          { key: 'typicalMs', name: 'Usually takes', num: true, sort: true, cell: (l) => span(l.typicalMs) ?? quiet('not known') },
          { key: 'oldest', name: 'Oldest waits', num: true, sort: (l) => waits(l, now), cell: (l) => (waits(l, now) == null ? quiet('none') : short(waits(l, now))) },
        ]}
      />
    </Box>
  )
}

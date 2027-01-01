// May more live rooms run at once (ROOMS_LIVE)? The answer first, then the ten seconds it rests on,
// then the busiest hours.
import { DownOutlined } from '@ant-design/icons'
import { Bone } from '../../ui'
import { moreRooms } from '../moreRooms'
import { Figures } from '../house/parts'
import { number, size } from '../house/say'
import Table from '../house/Table'
import { ms, percent, when } from './say'

const HOURS = [
  { key: 'hour', name: 'Hour', sort: true, cell: (h) => <time dateTime={h.hour}>{when(h.hour)}</time> },
  { key: 'load', name: 'Of a core', num: true, sort: true, side: true, hint: 'How much of one processor core the rooms needed', cell: (h) => percent(h.load) },
  { key: 'live', name: 'Live rooms', num: true, sort: true, cell: (h) => number(h.live) },
  { key: 'people', name: 'People', num: true, sort: true, cell: (h) => number(h.people) },
  { key: 'late99', name: 'Late by', num: true, sort: true, hint: '99 of 100 steps were late by less than this', cell: (h) => ms(h.late99) },
  { key: 'rate', name: 'Pictures a second', num: true, cell: (h) => number(h.rate) },
]

export default function More({ days, limits, span }) {
  const hard = (days?.hard ?? []).filter((h) => h.live), { answer, why, hour } = moreRooms(hard, limits)
  return (
    <section aria-label="May more live rooms run at once?" className="hs-panel ro-more">
      <div className="ro-pad">
        <h3>May more live rooms run at once?</h3>
        {!days ? <Bone className="mt-4 h-40" /> : (
          <div className="ro-answer">
            <div><p className="ro-say">{answer}</p><p className="ro-why">{why}</p></div>
            {hour && (
              <div>
                <p className="ro-hour">The hardest ten seconds of the last {Math.min(span, 31)} days, {when(hour.hour)}</p>
                <Figures of={[
                  { name: 'Live rooms', value: number(hour.live), note: `with ${number(hour.people)} ${hour.people === 1 ? 'person' : 'people'}` },
                  { name: 'Of one processor core', value: percent(hour.load), part: hour.load / 0.45, tone: hour.load > 0.45 ? 'bad' : undefined },
                  { name: '99 of 100 steps late by less than', value: ms(hour.late99), note: `the longest delay ${ms(hour.longest)}` },
                  { name: 'Pictures a second', value: number(hour.rate), note: `${size(hour.memory)} of memory` },
                ]} />
              </div>
            )}
          </div>
        )}
      </div>
      {hard.length > 1 && (
        <details>
          <summary className="hs-rest"><DownOutlined aria-hidden className="hs-turn" />The busiest hours</summary>
          <Table label="The busiest hours" columns={HOURS} rows={hard} id={(h) => h.hour} start={['load', 'desc']} first={8} tall={440} />
        </details>
      )}
    </section>
  )
}

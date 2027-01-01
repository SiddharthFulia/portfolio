// The topics on their shelves, to choose as many as somebody likes. A shelf chooses all
// of its topics at once.
//
//   <TopicPick value={['arrays']} counts={{ arrays: 63 }} onChange={setTopics} />
import { Button } from '../../../components/ui'
import { SHELVES } from '../topic/topics.js'
import { toggle, TOPICS } from './select.js'

const Box = ({ on }) => <i className="as-box" data-on={on} aria-hidden />

export default function TopicPick({ value, counts, onChange }) {
  return (
    <div className="as-topics" role="group" aria-label="Topics" data-lenis-prevent>
      {SHELVES.map((shelf) => {
        const ids = shelf.topics.map((s) => s.id), n = ids.filter((id) => value.includes(id)).length, state = n === ids.length ? 'true' : n ? 'mixed' : 'false'
        return (
          <div key={shelf.id} role="group" aria-label={shelf.name}>
            <Button variant="bare" role="checkbox" aria-checked={state} className="as-shelf" aria-label={`All of ${shelf.name}`} onClick={() => onChange(n === ids.length ? value.filter((id) => !ids.includes(id)) : TOPICS.filter((id) => ids.includes(id) || value.includes(id)))}><Box on={state} /><span>{shelf.name}</span></Button>
            {shelf.topics.map((s) => {
              const on = value.includes(s.id), count = counts[s.id] ?? 0
              return <Button key={s.id} variant="bare" role="checkbox" aria-checked={on} aria-label={`${s.name}, ${count} ${count === 1 ? 'problem' : 'problems'}`} className="as-topic" data-none={!count || undefined} onClick={() => onChange(toggle(value, s.id, TOPICS))}><Box on={on ? 'true' : 'false'} /><span>{s.name}</span><small>{count}</small></Button>
            })}
          </div>
        )
      })}
    </div>
  )
}

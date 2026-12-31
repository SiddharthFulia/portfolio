// What a search finds besides problems: topics and their parts, then lessons.
import { memo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BY_SECTION } from 'virtual:algorithms/counts'
import { Button } from '../../../components/ui'
import { useSiteTheme } from '../../../components/redesign/theme'
import { sectionPath } from '../../entry.js'
import { partPath } from './find.js'
import { moveIn } from './arrows.js'
import { Lesson } from './Lessons'
import Sign from './Sign'

const FIRST = 9
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

function Group({ title, all, children }) {
  const [open, setOpen] = useState(false), rest = all.length - FIRST
  if (!all.length) return null
  return (
    <section className="tp-hub-hits" aria-label={title}>
      <h2>{title}<span>{all.length}</span></h2>
      <ul className="tp-hub-rows" onKeyDown={moveIn}>{(open ? all : all.slice(0, FIRST)).map(children)}</ul>
      {rest > 0 && !open && <Button className="!min-h-[44px]" onClick={() => setOpen(true)}>Show {rest} more</Button>}
    </section>
  )
}

export default memo(function Hits({ places, lessons }) {
  const theme = useSiteTheme() === 'light' ? 'light' : 'dark'
  return (
    <>
      <Group title="Topics" all={places}>
        {({ key, s, part }) => (
          <li key={key}>
            <Link to={part ? partPath(s.id, part.id) : sectionPath(s.id)} className="tp-hub-hit" data-stay={`hit-${key}`} style={{ '--hue': s.hue }}>
              <Sign id={s.id} />
              <span><b>{part ? part.title : s.name}</b><small>{part ? `${s.name}, ${many(part.count, 'problem')}` : many(BY_SECTION[s.id], 'problem')}</small></span>
            </Link>
          </li>
        )}
      </Group>
      <Group title="Lessons" all={lessons}>{(t) => <li key={t.slug}><Lesson t={t} theme={theme} /></li>}</Group>
    </>
  )
})

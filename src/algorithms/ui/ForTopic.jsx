// The practice set at the end of a lesson, topic by topic. The topic somebody is in is
// open, the others open where they stand.
import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { heldIn } from '../../components/redesign/motion/usePlace'
import { loadForTopic } from '../data.js'
import { stayOf } from './Practice'
import { useProgress } from './progress'
import Rows from './topic/Rows'
import { topicOf } from './topic/topics.js'

export default function ForTopic({ slug, topic }) {
  const { solved } = useProgress(), { key } = useLocation()
  const [set, setSet] = useState(null), [open, setOpen] = useState({})
  useEffect(() => {
    let here = true
    loadForTopic(slug).then((list) => here && setSet({ slug, list }), () => {})
    return () => { here = false }
  }, [slug])
  const list = set?.slug === slug ? set.list : null
  const groups = useMemo(() => {
    const of = new Map()
    for (const p of list ?? []) of.set(p.section, [...(of.get(p.section) ?? []), p])
    return [...of].map(([id, rows]) => ({ s: topicOf(id), rows })).sort((a, b) => (b.s === topic) - (a.s === topic) || b.rows.length - a.rows.length)
  }, [list, topic])
  if (!groups.length) return null

  // Whoever comes back from a problem finds its topic open.
  const back = heldIn(key)
  const isOpen = ({ s, rows }, i) => open[s.id] ?? (i === 0 || rows.some((p) => stayOf(p) === back))
  return (
    <section className="mt-20" aria-labelledby="practice">
      <h2 id="practice" className="mb-6 text-h2 font-semibold">Problems to practise</h2>
      <div className="tp-groups">
        {groups.map((g, i) => {
          const on = isOpen(g, i), n = g.rows.filter((p) => solved[p.slug]).length
          return (
            <details key={g.s.id} open={on} onToggle={(e) => { const now = e.currentTarget.open; if (now !== on) setOpen((was) => ({ ...was, [g.s.id]: now })) }}>
              <summary><b>{g.s.name}</b><span>{n > 0 ? `${n} of ${g.rows.length} solved` : g.rows.length}</span><ChevronDown size={18} aria-hidden /></summary>
              {on && <Rows list={g.rows} solved={solved} />}
            </details>
          )
        })}
      </div>
    </section>
  )
}

// All lessons with the filter of their kinds: /algorithms?kind=trees#lessons.
import { memo, useDeferredValue, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FILTERS, TOPICS } from '../../../components/algorithms/topics'
import { Arrive } from '../../../components/redesign/motion'
import { useSiteTheme } from '../../../components/redesign/theme'
import KindRail from '../../../components/redesign/ui/KindRail'
import { pathOf } from '../../entry.js'

const HUES = { ds: 'var(--cat-eng)', algos: 'var(--cat-ai)', sorting: 'var(--cat-game)', graphs: 'var(--cat-sim)', dp: 'var(--cat-tool)', trees: '#a9d64b', greedy: '#fb8a5c', strings: '#6ea8fe', geometry: '#d97bf0', math: '#5ed6c1' }
const UNIT = ['lesson', 'lessons']
const OPTIONS = FILTERS.map((f) => ({ key: f.key, label: f.label, short: f.key === 'ds' ? 'Structures' : undefined, hue: HUES[f.key], whole: f.key === 'all' && ['ds', 'algos'], count: f.match ? TOPICS.filter(f.match).length : TOPICS.length }))
export const KINDS = FILTERS.map((f) => f.key)

export const Lesson = memo(function Lesson({ t, theme }) {
  return (
    <Link to={pathOf(t.slug)} className="tp-hub-lesson" data-stay={t.slug}>
      <img src={`/media/algorithms-${t.slug}.${theme}-400.webp`} alt="" width="104" height="65" loading="lazy" decoding="async" draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
      <span className="tp-hub-lesson-name"><b>{t.title}</b><code>{t.complexity}</code></span>
    </Link>
  )
})

export default function Lessons() {
  const theme = useSiteTheme() === 'light' ? 'light' : 'dark', [params] = useSearchParams(), go = useNavigate()
  const kind = KINDS.includes(params.get('kind')) ? params.get('kind') : 'all'
  const listed = useDeferredValue(kind) // the row answers at once, the list when it is built
  const rows = useMemo(() => { const f = FILTERS.find((x) => x.key === listed); return f.match ? TOPICS.filter(f.match) : TOPICS }, [listed])
  const choose = (id) => {
    const now = new URLSearchParams(window.location.search)
    now.set('view', 'lessons')
    if (id === 'all') now.delete('kind'); else now.set('kind', id)
    go({ search: now.toString() }, { replace: true, preventScrollReset: true })
  }
  return (
    <section id="lessons" className="tp-hub-lessons" aria-label="Lessons">
      <KindRail kind="filter" label="Filter lessons" unit={UNIT} options={OPTIONS} value={kind} shown={listed} onChange={choose} panelId="lessons-list" />
      <div id="lessons-list" className="kind-panel">
        <Arrive watch={rows}><ul className="tp-hub-rows">{rows.map((t) => <li key={t.slug}><Lesson t={t} theme={theme} /></li>)}</ul></Arrive>
      </div>
    </section>
  )
}

// The problems with the visitor's star, topic by topic and from easy to very hard. A
// view of the hub: /algorithms?view=starred&level=hard
import { useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/ui'
import { homeOf } from '../ui/hub/find.js'
import Levels from '../ui/set/Levels'
import List from '../ui/set/List'
import { arranged, fitting, put, read } from '../ui/set/select.js'
import { useProblems } from '../ui/useProblems.js'
import { again } from './store.js'
import useWork from './useWork.js'
import { many } from './words.js'
import '../ui/library.css'
import '../ui/topic/topic.css'
import './mine.css'

export default function Starred() {
  const work = useWork(), { phase, stars, solved } = work, some = Object.keys(stars).length > 0
  const { list, error, again: load } = useProblems(some)
  const [params, setParams] = useSearchParams(), asked = read(params), levels = asked.levels.join()
  const change = (what) => setParams(() => { const now = put(new URLSearchParams(window.location.search), what); now.set('view', 'starred'); return now }, { replace: true, preventScrollReset: true })
  // What loses its star stays until the page is left: it can be pressed again.
  const kept = useRef({})
  Object.assign(kept.current, stars)
  const held = Object.keys(kept.current).length

  const all = useMemo(() => (list ?? []).filter((p) => p.slug in kept.current), [list, held]) // eslint-disable-line react-hooks/exhaustive-deps
  const groups = useMemo(() => { const f = { ...read(new URLSearchParams()), levels: levels ? levels.split(',') : [] }; return arranged(fitting(all, f, { solved: {}, solvedIn: {}, tried: {}, stars: {} }), f) }, [all, levels])

  if (phase === 'old') return <p className="am-none">Stars can’t be kept right now.</p>
  if (phase === 'away' && !held) return <div className="am-none" role="alert"><p>Your stars can’t be shown right now.</p><Button className="!min-h-[44px]" onClick={again}>Try again</Button></div>
  if (error) return <div className="am-none" role="alert"><p>The list could not be loaded.</p><Button className="!min-h-[44px]" onClick={load}>Try again</Button></div>
  if (phase === 'ready' && !held) return <div className="am-none"><p>Nothing starred yet. Press the star beside a problem and it stands here, in the order of topics and levels.</p><Link to="/algorithms?view=problems" className="am-to">Look at the problems</Link></div>
  if (!list || !held) return <div className="as-wait" data-page-boot aria-label="Loading your stars" />
  const n = Object.keys(stars).length
  return (
    <section className="am-starred" aria-label="Starred">
      <Levels rows={all} solved={solved} value={asked.levels} onChange={(value) => change({ levels: value })} />
      {groups.length ? <List groups={groups} page={asked.page} onPage={(page) => change({ page })} solved={solved} noteOf={(p) => p.part?.title ?? homeOf(p)} head={<p className="as-total"><b>{many(n, 'problem')} starred</b></p>} />
        : <div className="am-none"><p>None of your starred problems has this level.</p><Button className="!min-h-[44px]" onClick={() => change({ levels: [] })}>Show all levels</Button></div>}
    </section>
  )
}

// The essence of the history on /player: the last weeks, how much of each level is
// solved, and the last three runs. Somebody who never solved, tried or starred a
// problem doesn't see it.
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { pathOf } from '../entry.js'
import { levelOf } from '../sections.js'
import { useProblems } from '../ui/useProblems.js'
import LevelBars from './LevelBars'
import Run from './Run'
import useRuns from './useRuns.js'
import useWork from './useWork.js'
import Weeks from './Weeks'
import '../ui/library.css'
import './mine.css'

const LAST = 3, ALL = {}

export default function PlayerPart() {
  const work = useWork(), { solved, tried, stars, phase } = work, { runs, drop } = useRuns(ALL), go = useNavigate()
  const settled = ['ready', 'away', 'old'].includes(phase), some = settled && Object.keys(solved).length + Object.keys(tried).length + Object.keys(stars).length + runs.length > 0
  const { list } = useProblems(some), bySlug = useMemo(() => new Map((list ?? []).map((p) => [p.slug, p])), [list])
  if (!some) return null
  const keeps = phase !== 'old', open = ({ slug, lang, version, code }) => go(`${pathOf(slug)}?lang=${lang}`, { state: { given: { lang, version, code } } })
  return (
    <section className="am-player" aria-labelledby="am-player">
      <div className="am-runs-top"><h2 id="am-player">Algorithms</h2><Link to={keeps ? '/algorithms?view=history' : '/algorithms'} className="am-go">{keeps ? 'All of your history' : 'To the problems'}<ArrowRight size={17} aria-hidden /></Link></div>
      <div className="am-two">
        <div className="am-card"><h3>Solved</h3><LevelBars rows={list} solved={solved} /></div>
        {keeps && <div className="am-card"><h3>The last weeks</h3><Weeks /></div>}
      </div>
      {runs.length > 0 && (
        <>
          <h3 className="am-last">The last runs</h3>
          <div className="am-runs"><ul>{runs.slice(0, LAST).map((r) => { const p = bySlug.get(r.slug); return <Run key={r.key ?? r.id} run={r} title={p?.title ?? '…'} note={p && levelOf(p.level).name} onOpen={open} onDelete={() => drop(r)} /> })}</ul></div>
        </>
      )}
    </section>
  )
}

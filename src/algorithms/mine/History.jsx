// What somebody did in the library: the last weeks, how much of each level is solved, and
// every run with its result, the test it failed, the error and the code. A view of the hub:
// /algorithms?view=history&verdict=wrong-answer&lang=java&level=hard&section=graphs
import { useCallback, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Select } from 'antd'
import { Button } from '../../components/ui'
import { useWho } from '../../lib/player/card'
import { pathOf } from '../entry.js'
import { FAMILIES, LEVELS, levelOf, SECTION_BY_ID, sectionsOf } from '../sections.js'
import { useProblems } from '../ui/useProblems.js'
import { LANGS, TOPICS } from '../ui/set/select.js'
import DeleteAll from './DeleteAll'
import LevelBars from './LevelBars'
import Run from './Run'
import useRuns from './useRuns.js'
import useWork from './useWork.js'
import { VERDICTS } from './verdicts.js'
import { daySaid, langSaid } from './words.js'
import Weeks from './Weeks'
import './mine.css'
import '../ui/set/set.css'

const KEYS = { verdict: VERDICTS.map((v) => v.id), lang: LANGS, level: LEVELS.map((l) => l.path), section: TOPICS }
const OPTIONS = {
  verdict: [{ value: '', label: 'Any result' }, ...VERDICTS.map((v) => ({ value: v.id, label: v.name }))],
  lang: [{ value: '', label: 'Any language' }, ...LANGS.map((id) => ({ value: id, label: langSaid(id) }))],
  level: [{ value: '', label: 'Any level' }, ...LEVELS.map((l) => ({ value: l.path, label: l.name }))],
  section: [{ value: '', label: 'Any topic' }, ...FAMILIES.map((f) => ({ label: f.name, options: f.topics.map((id) => ({ value: id, label: SECTION_BY_ID[id].name })) }))],
}
const NAMES = { verdict: 'Result', lang: 'Language', level: 'Level', section: 'Topic' }
const words = (slug) => { const text = slug.replaceAll('-', ' '); return text[0].toUpperCase() + text.slice(1) }

export default function History() {
  const { list } = useProblems(true), work = useWork(), me = useWho(), go = useNavigate()
  const [params, setParams] = useSearchParams()
  const where = useMemo(() => Object.fromEntries(Object.entries(KEYS).map(([k, allowed]) => [k, allowed.includes(params.get(k)) ? params.get(k) : ''])), [params])
  const change = (key, value) => setParams(() => { const now = new URLSearchParams(window.location.search); if (value) now.set(key, value); else now.delete(key); return now }, { replace: true, preventScrollReset: true })
  const clear = () => setParams({ view: 'history' }, { replace: true, preventScrollReset: true })
  const filtered = Object.values(where).some(Boolean)

  const bySlug = useMemo(() => new Map((list ?? []).map((p) => [p.slug, p])), [list])
  const placeOf = useCallback((slug) => { const p = bySlug.get(slug); return p && { level: levelOf(p.level).path, sections: sectionsOf(p) } }, [bySlug])
  const { runs, total, state, say, missed, more, busy, again, drop } = useRuns(where, placeOf)
  const days = useMemo(() => { const out = []; for (const r of runs) { const name = daySaid(r.at); if (out.at(-1)?.name !== name) out.push({ name, runs: [] }); out.at(-1).runs.push(r) } return out }, [runs])
  const open = ({ slug, lang, version, code }) => go(`${pathOf(slug)}?lang=${lang}`, { state: { given: { lang, version, code } } })

  const settled = ['ready', 'away', 'old'].includes(work.phase) // before that every number would be too small
  const solved = Object.keys(work.solved).filter((slug) => !list || bySlug.has(slug)).length, tried = Object.keys(work.tried).filter((slug) => !work.solved[slug]).length, stars = Object.keys(work.stars).length
  return (
    <section className="am-history" aria-label="History">
      <div className="am-two">
        <div className="am-card"><h2>The last weeks</h2><Weeks /></div>
        <div className="am-card">
          <h2>Solved</h2>
          <LevelBars rows={settled ? list : null} solved={work.solved} />
          {settled && <p className="am-ways"><Link to="/algorithms?view=problems&state=solved&order=last">{solved.toLocaleString('en-US')} solved</Link>{work.phase !== 'old' && <><Link to="/algorithms?view=problems&state=tried&order=last">{tried.toLocaleString('en-US')} tried</Link><Link to="/algorithms?view=starred">{stars.toLocaleString('en-US')} starred</Link></>}</p>}
        </div>
      </div>
      <div className="am-runs-top">
        <h2>Runs{state === 'ready' && <span>{total.toLocaleString('en-US')}</span>}</h2>
        {(total > 0 || solved > 0 || stars > 0) && state !== 'old' && <DeleteAll runs={filtered ? null : total} solved={solved} stars={stars} onDone={again} />}
      </div>
      {state !== 'old' && (total > 0 || filtered) && (
        <div className="as-selects am-filters">
          {Object.keys(KEYS).map((k) => <Select key={k} size="large" aria-label={NAMES[k]} value={where[k]} onChange={(v) => change(k, v)} options={OPTIONS[k]} popupMatchSelectWidth={false} listHeight={320} />)}
        </div>
      )}
      <div className="am-runs">
        {state === 'away' && <div className="am-none" role="alert"><p>Your runs can’t be shown right now. {say}</p><Button className="!min-h-[44px]" onClick={again}>Try again</Button></div>}
        {state === 'loading' && !runs.length && <div className="am-wait" data-tall aria-label="Loading your runs" />}
        {days.map((d) => (
          <section key={d.name} aria-label={d.name} className="am-day">
            <h3>{d.name}</h3>
            <ul>{d.runs.map((r) => { const p = bySlug.get(r.slug); return <Run key={r.key ?? r.id} run={r} title={p?.title ?? words(r.slug)} note={p && levelOf(p.level).name} underDay onOpen={open} onDelete={() => drop(r)} /> })}</ul>
          </section>
        ))}
        {!runs.length && state === 'ready' && (filtered ? <div className="am-none"><p>No run fits all of this.</p><Button className="!min-h-[44px]" onClick={clear}>Show all runs</Button></div>
          : <div className="am-none"><p>Nothing yet. Every time you run or submit a solution it shows up here, with its result and its code.</p><Link to="/algorithms" className="am-to">Choose a topic</Link></div>)}
        {!runs.length && state === 'old' && <p className="am-none">Runs can’t be kept right now.</p>}
        {more && <Button className="!min-h-[44px]" disabled={busy} onClick={more}>{busy ? 'Loading' : `Older runs, ${(total - runs.length).toLocaleString('en-US')} more`}</Button>}
        {missed && <p role="alert" className="am-not">{missed}</p>}
        {me.kind === 'guest' && runs.length > 0 && state === 'ready' && <p className="am-note">You are here as a guest. Your runs are kept for 90 days after your last visit, <Link to="/player" className="am-to">an account</Link> keeps them longer.</p>}
      </div>
    </section>
  )
}

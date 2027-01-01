// How much the section is used: by day, by topic and level, and with what.
import { useState } from 'react'
import { Bone, Button } from '../../ui'
import DayChart from '../house/DayChart'
import Measures from '../house/Measures'
import { count, longDay, number, peak } from '../house/say'
import { NoAnswer, Nothing, Stale } from '../house/States'
import Bars from './Bars'
import { acceptedSaid, bySaid, kindSaid, langSaid, levelSaid, shareSaid, topicSaid, verdictSaid } from './words'

const MEASURES = {
  runs: { name: 'Runs', say: (n) => count(n, 'run', 'runs'), none: 'Nobody ran a program', note: 'With the samples and submitted, on our server and in the browser.' },
  solved: { name: 'Solved', say: (n) => `${number(n)} solved`, none: 'Nobody solved a question', note: 'Each person and question once, when our own server has checked it.' },
  stars: { name: 'New stars', say: (n) => count(n, 'star', 'stars'), none: 'No new stars', note: 'Stars that were taken back are not in here.' },
  people: { name: 'Most people in a day', say: (n) => count(n, 'person', 'people'), none: 'Nobody came', note: 'Who ran a program on that day, counted once. The topics below stand by their runs then.' },
}
const FIRST = 8
const sum = (rows) => rows.reduce((n, r) => n + r.n, 0)
const shares = (rows, say) => { const all = sum(rows); return rows.map((r) => ({ name: say(r.name), n: r.n, more: shareSaid(r.n, all) })) }

function Lead({ data, by, onBy, busy, old }) {
  const { period, now, byDay } = data, days = byDay.map((d) => ({ ...d, people: d.guests + d.accounts })), fresh = sum(period.newPeople)
  const m = MEASURES[by], best = peak(days, by)
  const options = [
    { key: 'runs', parts: [number(period.runs)], under: period.runs ? acceptedSaid(period.accepted, period.runs) : 'none in these days' },
    { key: 'solved', parts: [number(period.solved)], under: `${number(now.solved)} in all` },
    { key: 'stars', parts: [number(period.stars)], under: `${number(now.stars)} in all` },
    { key: 'people', parts: [number(peak(days, 'people').most)], under: `${number(fresh)} new, ${number(now.people)} in all` },
  ].map((o) => ({ ...o, name: MEASURES[o.key].name }))
  return (
    <>
      <div className="hs-lead-in ha-four" data-old={old || undefined}>
        <Measures items={options} by={by} onBy={onBy} />
        {best.most ? <DayChart days={days} field={by} say={(n) => (n ? m.say(n) : m.none)} label={`${m.name}, by day`} busy={busy} rest={{ value: m.say(best.most), words: `${best.day ? `on ${longDay(best.day)}` : 'in one day'}, the most in ${days.length} days` }} />
          : <Nothing head={`${m.none} in these ${days.length} days`} />}
      </div>
      <p className="hs-note ha-note">{m.note}</p>
    </>
  )
}

/** The topics, in the order of what was chosen above. People aren't counted for a topic: then it is the runs. */
function Topics({ rows, by, onTopic, wide }) {
  const [whole, setWhole] = useState(false)
  const field = by === 'people' ? 'runs' : by, m = MEASURES[field], list = [...rows].sort((a, b) => b[field] - a[field] || b.runs - a.runs || topicSaid(a.name).localeCompare(topicSaid(b.name))), most = list[0]?.[field] || 1
  // Beside the other numbers the list scrolls. Under each other it would be three screens high.
  const shown = wide || whole ? list : list.slice(0, FIRST)
  return (
    <>
      <ul>
        {shown.map((t) => (
          <li key={t.name}>
            <Button variant="bare" className="hs-row hs-rank ha-topic" onClick={() => onTopic(t.name)}>
              <span className="hs-who"><b>{topicSaid(t.name)}</b><span>{t.used ? `${t.used} of ${t.questions} questions used` : `${count(t.questions, 'question', 'questions')}, none used`}</span></span>
              <span className="hs-fact"><b>{m.say(t[field])}</b>{field === 'runs' && t.runs > 0 && <span>{acceptedSaid(t.accepted, t.runs)}</span>}</span>
              {t[field] > 0 && <i aria-hidden className="hs-bar" style={{ '--part': t[field] / most }} />}
            </Button>
          </li>
        ))}
      </ul>
      {!wide && list.length > FIRST && <Button size="large" className="ha-more" aria-expanded={whole} onClick={() => setWhole(!whole)}>{whole ? 'Fewer topics' : `All ${list.length} topics`}</Button>}
    </>
  )
}

export default function Use({ answer, by, onBy, onTopic, wide, head }) {
  const { data, error, status, busy, old, again } = answer
  if (error && !data) return <section className="hs-panel"><NoAnswer status={status} what="The numbers of the algorithms" onAgain={again} /></section>
  return (
    <>
      <section aria-label="All questions" className="hs-panel hs-lead">
        {head}
        {data ? <Lead data={data} by={by} onBy={onBy} busy={busy} old={old} /> : <div className="hs-lead-in ha-four" aria-busy><Bone className="h-[352px]" /><Bone className="h-[352px]" /></div>}
        {data && <Stale error={error} />}
      </section>
      {data && (
        <div className="hs-two ha-pair" data-old={old || undefined}>
          <section aria-label="Topics" className="hs-panel hs-side">
            <h3 className="hs-side-head">Topics</h3>
            <div className="hs-scroll" data-lenis-prevent={wide || undefined}><Topics rows={data.byTopic} by={by} onTopic={onTopic} wide={wide} /></div>
          </section>
          <section aria-label="What the runs were" className="hs-panel ha-what">
            <div className="ha-stack">
              <Bars title="Levels" rows={data.byLevel.map((l) => ({ name: levelSaid(l.name), n: l.runs, more: l.runs ? acceptedSaid(l.accepted, l.runs) : '' }))} />
              <Bars title="Languages" rows={shares(data.byLang, langSaid)} empty="No run in these days." />
            </div>
            <div className="ha-stack">
              <Bars title="Results" rows={shares(data.byVerdict, verdictSaid).map((r) => ({ ...r, good: r.name === verdictSaid('accepted') }))} empty="No run in these days." />
              <Bars title="Where it ran" rows={shares(data.by, bySaid)} empty="No run in these days." />
              <Bars title="What for" rows={shares(data.byKind, kindSaid)} empty="No run in these days." />
            </div>
          </section>
        </div>
      )}
    </>
  )
}

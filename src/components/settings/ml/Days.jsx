// The last days: how many runs, how long they were at work and how many went wrong. Counts only,
// nothing of anybody. Each of the three numbers is also the choice of what the chart shows.
import { useMemo, useState } from 'react'
import { ReloadOutlined } from '@ant-design/icons'
import { mlDays } from '../../../api/mlOwner'
import { time } from '../../../ml/ui/flow/fmt.js'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { Bone, Button } from '../../ui'
import DayChart from '../house/DayChart'
import Measures from '../house/Measures'
import { longDay, peak, spent, spentParts } from '../house/say'
import { NoAnswer, Nothing, Stale } from '../house/States'
import useAnswer from '../house/useAnswer'
import { daysOf } from './byDay.js'
import { count, number, settingsWords, size, titleOf, watchWords } from './say'

const SPANS = [7, 30, 90].map((n) => ({ key: n, label: `${n} days` })), MODELS = 6
const MEASURES = {
  runs: { name: 'Runs', say: (n) => count(n, 'run'), none: 'Nobody trained anything' },
  seconds: { name: 'Time at work', say: (n) => `${spent(n)} at work`, none: 'Nothing was at work', time: true },
  failed: { name: 'Went wrong', say: (n) => `${number(n)} went wrong`, none: 'Nothing went wrong' },
}

function Chart({ days, by, busy }) {
  const m = MEASURES[by], best = peak(days, by)
  if (!best.most) return <Nothing head={`${m.none} in these ${days.length} days`} />
  return <DayChart days={days} field={by} time={m.time} say={(n) => (n ? m.say(n) : m.none)} label={`${m.name}, by day`} busy={busy} rest={{ value: m.say(best.most), words: `${best.day ? `on ${longDay(best.day)}` : 'in one day'}, the most in ${days.length} days` }} />
}

/** How near the server is to its limits. A server from before doesn't say it, and then nothing stands here. */
function Limits({ watching, settings }) {
  const words = watching && watchWords(watching)
  if (!words && !settings?.length) return null
  return (
    <div className="mlo-most mlo-limits">
      {words && <p>{words.open}</p>}
      {words?.away && <p className="mlo-away">{words.away}</p>}
      {settings?.length > 0 && <><p id="mlo-limits">{settingsWords(settings.length)}</p><dl aria-labelledby="mlo-limits">{settings.map((s) => <div key={s.name}><dt>{s.name}</dt><dd><b>{String(s.value)}</b> instead of {String(s.standard)}</dd></div>)}</dl></>}
    </div>
  )
}

export default function Days({ turn, onModel }) {
  const [span, setSpan] = useState(30), [by, setBy] = useState('runs')
  const { data, error, status, busy, old, again } = useAnswer(`${span}|${turn}`, () => mlDays(span).then((a) => (a.data ? { ...a, data: { ...a.data, span } } : a)))
  const got = useMemo(() => (data?.on ? daysOf(data.days, data.span) : null), [data])
  if (data && !data.on) return null // the part above has said it
  const { all, days, models } = got ?? {}
  const items = all && [
    { key: 'runs', name: MEASURES.runs.name, parts: [number(all.runs)], under: `${number(all.server)} on the server, ${number(all.gpu)} on the card` },
    { key: 'seconds', name: MEASURES.seconds.name, parts: spentParts(all.seconds), under: `${spent(all.serverSeconds)} the server, ${spent(all.gpuSeconds)} the card` },
    { key: 'failed', name: MEASURES.failed.name, parts: [number(all.failed)], under: all.runs ? `${(all.failed / all.runs * 100).toLocaleString('en-GB', { maximumFractionDigits: 1 })} % of all runs` : 'no runs' },
  ]
  return (
    <section aria-label="The last days" className="hs-panel hs-lead">
      <div className="hs-top">
        <h2 className="text-h3 text-ink-1">The last days</h2>
        <CategoryRail label="The last days" value={span} onChange={setSpan} options={SPANS} small marks={false} />
        <Button variant="subtle" className="hs-icon" aria-label="Refresh" title="Refresh" loading={busy && !!data} icon={<ReloadOutlined />} onClick={again} />
      </div>
      {error && !data ? <NoAnswer status={status} what="The numbers of these days" onAgain={again} /> : !got ? <div className="hs-lead-in" aria-busy><Bone className="h-60" /><Bone className="h-60" /></div> : (
        <>
          <div className="hs-lead-in" data-old={(old && data.span !== span) || undefined}>
            <Measures items={items} by={by} onBy={setBy} />
            <Chart days={days} by={by} busy={busy} />
          </div>
          {all.runs > 0 && (
            <div className="mlo-most">
              <p>{[`A run waited ${time(all.waitedMs / all.runs)} and took ${time(all.seconds * 1000 / all.runs)} on average.`, all.memory > 0 && `The largest on the server needed ${size(all.memory)}.`, all.temperature != null && `The card was ${Math.round(all.temperature)} °C at most.`].filter(Boolean).join(' ')}</p>
              <ul aria-label="Most trained">{models.slice(0, MODELS).map((m) => <li key={m.model}><Button variant="bare" title={`Show the runs of ${titleOf(m.model)}`} onClick={() => onModel(m.model)}>{titleOf(m.model)} <b>{number(m.runs)}</b></Button></li>)}</ul>
            </div>
          )}
          <Limits watching={data.watching} settings={data.settings} />
        </>
      )}
      {data && <Stale error={error} />}
    </section>
  )
}

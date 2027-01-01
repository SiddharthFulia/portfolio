// Settings, Visualize: which code of the Lab gets copied, by week. A week that is pressed
// narrows the two lists beside it to itself; pressed again it gives the others back.
import { useMemo, useState } from 'react'
import { ReloadOutlined } from '@ant-design/icons'
import { adminLabCopies } from '../../api/ai'
import { LAB_DEMOS } from '../../data/labDemos'
import { KITS } from '../../data/labKits'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Bone, Button } from '../ui'
import Bins from './house/Bins'
import { Bars } from './house/parts'
import { count, number, shortDay } from './house/say'
import { NoAnswer, Stale } from './house/States'
import useAnswer from './house/useAnswer'
import './house/house.css'
import './copies.css'

const WINDOWS = [4, 12, 26].map((n) => ({ key: n, label: `${n} weeks` })), FEW = 7
const demoName = (id) => LAB_DEMOS.find((d) => d.id === id)?.title ?? id
const kitName = (id) => KITS.find((k) => k.id === id)?.name ?? id
const copies = (n) => count(n, 'copy', 'copies')

/** Adds the counts up by one field, the largest first. */
function sumBy(rows, field) {
  const sums = new Map()
  for (const row of rows) sums.set(row[field], (sums.get(row[field]) ?? 0) + row.count)
  return [...sums].map(([id, value]) => ({ id, value })).sort((a, b) => b.value - a.value)
}

function List({ name, of }) {
  const [all, setAll] = useState(false)
  return (
    <div>
      <h4>{name}</h4>
      <Bars label={name} of={all || of.length <= FEW + 1 ? of : of.slice(0, FEW)} />
      {of.length > FEW + 1 && <Button variant="subtle" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${of.length}`}</Button>}
    </div>
  )
}

export default function LabCopies() {
  const [weeks, setWeeks] = useState(12), [chosen, setChosen] = useState({ weeks: 12, week: null }) // a Monday, or null for all of them
  const { data, error, status, busy, old, again } = useAnswer(weeks, () => adminLabCopies(weeks))
  const picked = chosen.weeks === weeks ? chosen.week : null, pick = (week) => setChosen({ weeks, week })

  const { bins, demos, kits, total } = useMemo(() => {
    const all = data?.rows ?? [], rows = picked ? all.filter((r) => r.week === picked) : all, mondays = data?.weeks ?? [], byWeek = new Map(sumBy(all, 'week').map((w) => [w.id, w.value]))
    const last = mondays.length - 1, between = mondays.length > 4 ? Math.round(last / 2) : -1
    return {
      bins: mondays.map((week, i) => ({ key: week, value: byWeek.get(week) ?? 0, name: i === last ? 'this week so far' : `in the week of ${shortDay(week)}`, under: i === last ? 'This week' : i === 0 || i === between ? shortDay(week) : '' })),
      demos: sumBy(rows, 'demo').map(({ id, value }) => {
        const [first] = sumBy(rows.filter((r) => r.demo === id), 'framework')
        return { key: id, value, name: <>{demoName(id)}{first.value === value ? <small>{kitName(first.id)}</small> : first.value * 2 > value && <small>mostly {kitName(first.id)}</small>}</> }
      }),
      kits: sumBy(rows, 'framework').map(({ id, value }) => ({ key: id, name: kitName(id), value })),
      total: rows.reduce((sum, r) => sum + r.count, 0),
    }
  }, [data, picked])
  const week = bins.find((b) => b.key === picked)

  return (
    <div className="hs">
      <section aria-label="Copied code of the Lab" className="hs-panel hs-lead lc">
        <div className="hs-top">
          <h3>Copied code of the Lab</h3>
          <CategoryRail small marks={false} label="Weeks shown" value={weeks} onChange={setWeeks} options={WINDOWS} />
          <Button variant="subtle" className="hs-icon" aria-label="Refresh the copies" title="Refresh" loading={busy && !!data} icon={<ReloadOutlined />} onClick={again} />
        </div>
        {!data ? (error ? <NoAnswer status={status} what="The copies" onAgain={again} /> : <div className="hs-lead-in" aria-busy><Bone className="h-52" /><Bone className="h-52" /></div>) : (
          <div data-old={old || undefined}>
            <div className="hs-lead-in">
              <div>
                <p className="hs-hero" role="status">{number(total)}<span>{total === 1 ? 'copy' : 'copies'} {week ? week.name : `in ${bins.length} weeks`}</span></p>
                {week ? <Button variant="ghost" className="!min-h-[44px] mt-5" onClick={() => pick(null)}>Show all weeks</Button>
                  : total > 0 && <dl className="hs-facts"><div><dt>Most copied</dt><dd>{demoName(demos[0].key)}</dd></div><div><dt>Most wanted</dt><dd>{kits[0].name}</dd></div></dl>}
              </div>
              <Bins bins={bins} say={copies} label="Copies by week" picked={picked} onPick={pick} rest={week ? { value: copies(week.value), words: `${week.name}. Press it again for all weeks.` } : { value: copies(total), words: `in ${bins.length} weeks. Press a week to see only that one.` }} />
            </div>
            {total ? <div className="lc-lists"><List name="Demos" of={demos} /><List name="Frameworks and languages" of={kits} /></div>
              : <p className="hs-none">Nobody has copied any code {week ? 'in this week' : 'in this time'}.</p>}
          </div>
        )}
        {data && <Stale error={error} />}
      </section>
    </div>
  )
}

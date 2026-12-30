// Settings, Visualize: which code of the Lab gets copied, by week. The columns are
// the weeks; one that is pressed narrows the two lists below to itself.
import { useEffect, useMemo, useState } from 'react'
import { adminLabCopies } from '../../api/ai'
import { KITS } from '../../data/labKits'
import { LAB_DEMOS } from '../../data/labDemos'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Bone, Button } from '../ui'
import BarList from './apis/charts/BarChart'

const WINDOWS = [4, 12, 26].map((n) => ({ key: n, label: `${n} weeks` }))
const FILL = 'rgb(var(--accent-c))'
const demoName = (id) => LAB_DEMOS.find((d) => d.id === id)?.label ?? id
const kitName = (id) => KITS.find((k) => k.id === id)?.name ?? id
const dayName = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })
const copies = (n) => `${n.toLocaleString()} ${n === 1 ? 'copy' : 'copies'}`

/** Adds the counts up by one field, the largest first. */
function sumBy(rows, field) {
  const sums = new Map()
  for (const row of rows) sums.set(row[field], (sums.get(row[field]) ?? 0) + row.count)
  return [...sums].map(([id, value]) => ({ id, value })).sort((a, b) => b.value - a.value)
}

const Heading = ({ children }) => <h3 className="mb-3 text-[15px] font-medium text-ink-1">{children}</h3>

export default function LabCopies() {
  const [weeks, setWeeks] = useState(12)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [picked, setPicked] = useState(null) // a Monday, or null for all of them

  useEffect(() => {
    let gone = false
    adminLabCopies(weeks).then((r) => {
      if (gone) return
      setError(r.error)
      if (r.data) setData(r.data)
      setPicked(null)
    })
    return () => { gone = true }
  }, [weeks])

  const { columns, demos, kits, total } = useMemo(() => {
    const all = data?.rows ?? []
    const rows = picked ? all.filter((r) => r.week === picked) : all
    const byWeek = new Map(sumBy(all, 'week').map((w) => [w.id, w.value]))
    return {
      columns: (data?.weeks ?? []).map((week) => ({ week, count: byWeek.get(week) ?? 0 })),
      demos: sumBy(rows, 'demo').map(({ id, value }) => {
        const [first] = sumBy(rows.filter((r) => r.demo === id), 'framework')
        const say = first.value === value ? `, ${kitName(first.id)}` : first.value * 2 > value ? `, mostly ${kitName(first.id)}` : ''
        return { label: demoName(id) + say, value }
      }),
      kits: sumBy(rows, 'framework').map(({ id, value }) => ({ label: kitName(id), value })),
      total: rows.reduce((sum, r) => sum + r.count, 0),
    }
  }, [data, picked])

  if (!data) return error ? <p className="py-6 text-center text-sm text-ink-2">No numbers from the server: {error}</p> : <Bone className="h-48 w-full rounded-xl" />

  const most = Math.max(...columns.map((c) => c.count), 1)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] text-ink-2" role="status">
          <b className="text-2xl font-semibold tabular-nums text-ink-1">{copies(total)}</b>{' '}
          {picked ? `in the week of ${dayName(picked)}` : `in ${columns.length} weeks`}
        </p>
        <CategoryRail small label="Weeks shown" value={weeks} onChange={setWeeks} options={WINDOWS} />
      </div>

      <div>
        <div className="flex h-36 items-stretch gap-[2px] border-b border-line-strong">
          {columns.map(({ week, count }) => (
            <Button
              key={week} variant="bare" onClick={() => setPicked(picked === week ? null : week)}
              aria-pressed={picked === week} aria-label={`Week of ${dayName(week)}: ${copies(count)}`} title={`Week of ${dayName(week)}: ${copies(count)}`}
              className="group !flex min-w-0 flex-1 flex-col !items-center !justify-end rounded-t-md pt-1 hover:bg-ink-1/[0.05]"
            >
              {count > 0 && (count === most || picked === week) && <span className="text-[13px] tabular-nums text-ink-1">{count.toLocaleString()}</span>}
              <span
                aria-hidden className="w-full max-w-[36px] rounded-t transition-opacity duration-200"
                style={{ height: `${(count / most) * 82}%`, minHeight: count ? 3 : 0, background: FILL, opacity: picked && picked !== week ? 0.35 : 1 }}
              />
            </Button>
          ))}
        </div>
        <div aria-hidden className="mt-2 flex justify-between text-[13px] text-ink-2">
          <span>{dayName(columns[0].week)}</span>
          <span>This week</span>
        </div>
      </div>

      {total === 0 ? (
        <p className="text-[15px] text-ink-2">Nobody has copied any code in this time.</p>
      ) : (
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
          <div><Heading>Demos</Heading><BarList data={demos} color={FILL} /></div>
          <div><Heading>Frameworks and languages</Heading><BarList data={kits} color={FILL} /></div>
        </div>
      )}
    </div>
  )
}

// The last weeks as a calendar: one small square for each day, darker the more runs it
// had. The line below it says what the day under the pointer was. Arrow keys go through
// the days, and a table says the same for screen readers.
import { useEffect, useMemo, useState } from 'react'
import { getDays } from './api.js'
import { known } from './begun.js'
import { useMine } from './store.js'
import { many } from './words.js'

const WEEKS = 16, DAY = 86_400_000
const pad = (n) => String(n).padStart(2, '0')
const nameOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const said = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const STEP = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }
/** 1 to 4: how dark. */
const strength = (n) => (n > 10 ? 4 : n > 5 ? 3 : n > 2 ? 2 : n > 0 ? 1 : 0)

/** All days from the Monday 15 weeks ago until today. At noon, because of the days with 23 and 25 hours. */
function calendar(now = new Date()) {
  const noon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12), back = (noon.getDay() + 6) % 7 + (WEEKS - 1) * 7
  return Array.from({ length: back + 1 }, (_, i) => { const d = new Date(noon); d.setDate(d.getDate() - back + i); return { d, name: nameOf(d) } })
}

export default function Weeks() {
  const { fresh, phase } = useMine(), [got, setGot] = useState(null), [at, setAt] = useState(null)
  const days = useMemo(() => calendar(), [])
  const saved = fresh.filter((r) => r.id).length // after a run the picture is asked for again
  useEffect(() => {
    if (phase !== 'ready') return undefined
    let here = true
    const asked = known() ? getDays(WEEKS) : Promise.resolve({ days: [] })
    asked.then((x) => here && setGot(Object.fromEntries(x.days.map((d) => [d.day, d]))), () => here && setGot('away'))
    return () => { here = false }
  }, [phase, saved])

  const filled = got && got !== 'away' ? days.filter((x) => got[x.name]?.runs) : []
  const runs = filled.reduce((n, x) => n + got[x.name].runs, 0)
  const line = (x) => { const d = got?.[x.name]; return `${said(x.d)}: ${d?.runs ? `${many(d.runs, 'run')}, ${d.accepted} accepted` : 'nothing'}` }
  const all = got === 'away' || phase === 'away' ? 'The last weeks can’t be shown right now.' : !got ? '' : runs ? `${many(runs, 'run')} on ${many(filled.length, 'day')} in the last ${WEEKS} weeks` : `Nothing in the last ${WEEKS} weeks yet`
  const onKeyDown = (e) => {
    if (!STEP[e.key]) return
    e.preventDefault()
    setAt((now) => Math.max(0, Math.min(days.length - 1, (now ?? days.length - 1) + (now === null ? 0 : STEP[e.key]))))
  }
  const months = days.filter((x, i) => i % 7 === 0).map((x, week, mondays) => ({ week, text: x.d.toLocaleDateString('en-GB', { month: 'short' }), first: !week ? mondays[1]?.d.getMonth() === x.d.getMonth() && mondays[2]?.d.getMonth() === x.d.getMonth() : x.d.getMonth() !== mondays[week - 1].d.getMonth() })).filter((m) => m.first && m.week < WEEKS - 1)
  return (
    <figure className="am-weeks">
      <div className="am-weeks-months" aria-hidden>{months.map((m) => <span key={m.week} style={{ gridColumn: m.week + 1 }}>{m.text}</span>)}</div>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="am-weeks-days" tabIndex={0} role="group" aria-label={`The last ${WEEKS} weeks, arrow keys go from day to day`} onKeyDown={onKeyDown} onBlur={() => setAt(null)} onPointerLeave={() => setAt(null)} onPointerOver={(e) => { const i = e.target.dataset?.i; if (i) setAt(Number(i)) }}>
        {days.map((x, i) => <i key={x.name} data-i={i} data-on={i === at || undefined} data-much={strength(got?.[x.name]?.runs ?? 0)} />)}
      </div>
      <figcaption>
        <span aria-live="polite">{at === null ? all : line(days[at])}</span>
        {runs > 0 && <span className="am-weeks-key" aria-hidden>Fewer<i data-much="0" /><i data-much="1" /><i data-much="2" /><i data-much="3" /><i data-much="4" />More</span>}
      </figcaption>
      {filled.length > 0 && <table className="sr-only"><caption>Runs in the last {WEEKS} weeks</caption><thead><tr><th>Day</th><th>Runs</th><th>Accepted</th></tr></thead><tbody>{filled.map((x) => <tr key={x.name}><td>{said(x.d)}</td><td>{got[x.name].runs}</td><td>{got[x.name].accepted}</td></tr>)}</tbody></table>}
    </figure>
  )
}

// Everything about one clue: the lookups that fit are asked together and each
// writes its part of one report.
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { TopRow } from '../science/ModuleShell'
import Answer, { useAnswer } from './Answer'
import Board from './Board'
import { TOOLS, hrefFor, toolOf } from './tools'
import { readClue } from './clue'

function Chapter({ id, inputs, fits }) {
  const tool = toolOf(id)
  const [state, ask] = useAnswer(tool, inputs)
  const others = (tool.or || []).map((o) => fits.find((f) => f.id === o)).filter(Boolean)
  return (
    <section aria-label={tool.title} className="grid gap-x-12 gap-y-6 border-t border-line-strong py-10 sm:py-14 lg:grid-cols-[14rem_minmax(0,1fr)]" style={{ '--hue': tool.hue }}>
      <div className="flex items-center justify-between gap-4 lg:block">
        <p className="flex items-center gap-3 text-lg font-semibold leading-snug text-ink-1 lg:sticky lg:top-28 lg:block"><tool.icon aria-hidden size={28} strokeWidth={1.6} className="shrink-0 lg:mb-3" style={{ color: 'var(--hue-text)' }} />{tool.title}</p>
        <Link to={hrefFor(id, inputs)} className="rep-out lg:sticky lg:top-[12.5rem] lg:mt-1">Full report<ArrowRight aria-hidden size={18} /></Link>
      </div>
      <div className="min-w-0"><Answer state={state} ask={ask} tool={tool} inputs={inputs} others={others} brief /></div>
    </section>
  )
}

const size = (n) => (n > 40 ? 'text-2xl sm:text-3xl' : n > 18 ? 'text-3xl sm:text-5xl' : 'text-[length:var(--fs-h1)]')

export default function CaseFile({ q }) {
  const clue = readClue(q)
  const fits = clue?.fits || []
  const run = (clue?.run || []).map((id) => fits.find((f) => f.id === id))
  const [others, lit] = useMemo(() => {
    const rest = fits.filter((f) => !clue.run.includes(f.id))
    return [TOOLS.filter((t) => rest.some((f) => f.id === t.id)), new Map(rest.map((f) => [f.id, f.inputs]))]
  }, [clue]) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = clue?.value || q
  return (
    <div>
      <TopRow to="/osint" back="Another clue" />
      <header className="pb-10 sm:pb-14">
        <h1 className={`${size(shown.length)} font-semibold leading-[1.04] tracking-[-0.015em] text-ink-1 [overflow-wrap:anywhere]`}>{shown}</h1>
        <p className="mt-4 max-w-2xl text-pretty text-[17px] leading-relaxed text-ink-2">{run.length ? `${clue.label}. ${run.length === 1 ? 'One source was asked' : `${run.length} sources were asked`}, each answers for itself.` : clue ? `${clue.label}.` : 'That is no clue this page can read.'} {clue?.note}</p>
      </header>
      {run.map((f) => <Chapter key={`${f.id}${q}`} {...f} fits={fits} />)}
      {others.length > 0 && (
        <section className="border-t border-line-strong pt-10 sm:pt-14">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight text-ink-1">These can answer it too</h2>
          <Board label="More lookups" tools={others} lit={lit} />
        </section>
      )}
    </div>
  )
}

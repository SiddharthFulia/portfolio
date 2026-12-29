// ComplexityTable — best, average, worst and memory cost of each operation.
//
//   <ComplexityTable rows={[{ op: 'Bubble Sort', best: 'O(n)', avg: 'O(n^2)', worst: 'O(n^2)', space: 'O(1)' }]} />
//
// `label` and `average` work too, and a single row may come without the array.
// Cells go through KaTeX; plain text ("n/a") is shown as it is.

import { useMemo } from 'react'
import katex from 'katex'
import { Arrive } from '../redesign/motion'

const renderTex = (src) => {
  if (typeof src !== 'string') return { __html: '' }
  const clean = src.trim()
  if (!clean) return { __html: '–' }
  try {
    return { __html: katex.renderToString(clean, { throwOnError: false, output: 'html' }) }
  } catch {
    return { __html: clean }
  }
}

const COLUMNS = [
  ['best', 'At best', 'var(--cat-game)'],
  ['average', 'Usually', 'var(--cat-ai)'],
  ['worst', 'At worst', 'var(--rose)'],
  ['space', 'Memory', 'var(--cat-eng)'],
]

export default function ComplexityTable({ rows }) {
  const normalized = useMemo(() => {
    if (!rows) return []
    const arr = Array.isArray(rows) ? rows : [rows]
    return arr.map((r) => ({
      label:   r.label   ?? r.op     ?? '–',
      best:    r.best    ?? '',
      average: r.average ?? r.avg    ?? '',
      worst:   r.worst   ?? '',
      space:   r.space   ?? '',
    }))
  }, [rows])

  return (
    <section aria-labelledby="topic-cost">
      <h2 id="topic-cost" className="text-h2 font-semibold">What it <span className="serif-accent text-grad">costs</span></h2>
      <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" data-lenis-prevent-wheel tabIndex={0} role="region" aria-label="Cost table">
        <table className="w-full min-w-[560px] text-body">
          <thead>
            <tr className="border-b border-line-strong text-left text-sm text-ink-2">
              <th className="py-3 pr-4 font-medium">Operation</th>
              {COLUMNS.map(([key, name, hue]) => (
                <th key={key} className="px-4 py-3 font-medium">
                  <span aria-hidden className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: hue }} />{name}
                </th>
              ))}
            </tr>
          </thead>
          <Arrive how="row" watch={normalized}>
          <tbody>
            {normalized.map((r, i) => (
              <tr key={r.label + '-' + i} className="border-b border-line transition-colors hover:bg-ink-1/[0.03]">
                <td className="py-3.5 pr-4 font-medium text-ink-1">{r.label}</td>
                {COLUMNS.map(([key]) => (
                  <td key={key} className="whitespace-nowrap px-4 py-3.5 text-ink-1"><span dangerouslySetInnerHTML={renderTex(r[key])} /></td>
                ))}
              </tr>
            ))}
          </tbody>
          </Arrive>
        </table>
      </div>
    </section>
  )
}

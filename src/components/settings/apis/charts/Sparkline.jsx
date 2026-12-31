// The same columns as in Columns.jsx, as small as a word: for a row of a list. Every one has a scale of
// its own; how much it is stands beside it in figures.
import { memo } from 'react'

const Sparkline = memo(function Sparkline({ of }) {
  const values = of ? of.split(',').map(Number) : [], most = Math.max(...values, 0)
  return (
    <svg aria-hidden className="ag-spark" viewBox={`0 0 ${Math.max(1, values.length)} 100`} preserveAspectRatio="none">
      {most > 0 && <path d={values.map((v, i) => (v ? `M${i + 0.18} 100V${100 - Math.max(7, (v / most) * 100)}H${i + 0.82}V100Z` : '')).join('')} />}
    </svg>
  )
})
/** series: numbers. As text, so that an unchanged one isn't drawn again. */
export default ({ series }) => <Sparkline of={series.join(',')} />

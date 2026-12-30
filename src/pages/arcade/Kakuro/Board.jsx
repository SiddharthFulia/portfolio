import { memo } from 'react'
import { digitsIn } from './engine'

// What one touches of the till, and the board in words; what one sees is in the
// picture (till.js, wheels.js). Row and column numbers start at 1 for the first
// line of wheels, because line 0 is the border that holds the sums.
const Cell = memo(function Cell({ i, w, digit, notes, chosen, bad }) {
  return (
    <div
      role="gridcell" id={`kk-${i}`} data-cell={i} aria-selected={chosen}
      aria-label={`Row ${Math.floor(i / w)}, column ${i % w}, ${digit || (notes ? `empty, notes ${digitsIn(notes).join(' ')}` : 'empty')}${bad ? ', wrong' : ''}`}
    />
  )
})

const Sum = memo(function Sum({ id, sum, down, length, state }) {
  return <div role="button" className={down ? 'kk-sum-down' : 'kk-sum-across'} data-run={id} aria-label={`${sum} ${down ? 'down' : 'across'}, ${length} cells${state === 'done' ? ', done' : state === 'broken' ? ', cannot add up' : ''}`} />
})

export default function Board({ field, grid, marks, read, sel, bad, won, onCell, onRun, onPoint }) {
  const { w, h, runs, runsAt } = grid, sums = {}
  for (const run of runs) (sums[run.at] ??= []).push(run)
  const press = (e) => {
    if (won) return
    const { run, cell } = e.target.dataset
    if (run) onRun(runs[run])
    else if (cell) onCell(Number(cell))
  }
  return (
    <div
      ref={field} role="grid" aria-label={`Kakuro board, ${w - 1} by ${h - 1}`} tabIndex={0} aria-activedescendant={won ? undefined : `kk-${sel}`}
      className="kk-field" style={{ '--w': w, '--h': h }} data-won={won || undefined} onClick={press}
      onPointerMove={(e) => { if (e.pointerType === 'mouse') onPoint(Number(e.target.dataset.cell ?? -1)) }} onPointerLeave={() => onPoint(-1)}
    >
      {Array.from({ length: h }, (_, r) => (
        <div role="row" key={r} className="contents">
          {Array.from({ length: w }, (_, c) => {
            const i = r * w + c
            if (runsAt[i].length) return <Cell key={c} i={i} w={w} digit={marks.d[i]} notes={marks.p[i]} chosen={!won && i === sel} bad={bad.has(i)} />
            return (
              <div key={c} role="gridcell" className="kk-black">
                {sums[i]?.map((run) => <Sum key={run.id} id={run.id} sum={run.sum} down={run.down} length={run.cells.length} state={read[run.id].done ? 'done' : read[run.id].broken ? 'broken' : ''} />)}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

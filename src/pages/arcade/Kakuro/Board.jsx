import { memo } from 'react'
import { digitsIn, readRun } from './engine'

// Row and column numbers start at 1 for the first white line, because line 0
// is the black border that holds the clues.
const where = (w, i) => `Row ${Math.floor(i / w)}, column ${i % w}`

// `across` and `down` are the cell's place in the lit runs, or undefined.
const Cell = memo(function Cell({ i, w, digit, notes, across, down, chosen, bad, order }) {
  return (
    <button
      type="button" role="gridcell" tabIndex={-1} className="kk-cell" id={`kk-${i}`} data-cell={i}
      data-across={across != null ? '' : undefined} data-down={down != null ? '' : undefined}
      data-chosen={chosen ? '' : undefined} data-bad={bad ? '' : undefined} aria-selected={chosen}
      style={{ '--a': across ?? 0, '--d': down ?? 0, '--o': order }}
      aria-label={`${where(w, i)}, ${digit || (notes ? `empty, notes ${digitsIn(notes).join(' ')}` : 'empty')}${bad ? ', wrong' : ''}`}
    >
      {digit ? <span key={digit} className="kk-digit">{digit}</span> : notes ? (
        <span className="kk-notes" aria-hidden="true">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <i key={d}>{notes & (1 << d) ? d : ''}</i>)}</span>
      ) : null}
    </button>
  )
})

const Clue = memo(function Clue({ id, sum, down, length, state, lit }) {
  return (
    <button
      type="button" tabIndex={-1} className={`kk-clue ${down ? 'kk-clue-down' : 'kk-clue-across'}`} data-run={id} data-state={state} data-lit={lit ? '' : undefined}
      aria-label={`${sum} ${down ? 'down' : 'across'}, ${length} cells${state === 'done' ? ', done' : state === 'broken' ? ', cannot add up' : ''}`}
    ><b>{sum}</b></button>
  )
})

export default function Board({ grid, marks, sel, down, wrong, won, onCell, onRun }) {
  const { w, h, runs, runsAt } = grid
  const read = runs.map((run) => readRun(run, marks.d))
  const clues = {}
  for (const run of runs) (clues[run.at] ??= []).push(run)
  const [across, downRun] = won ? [] : runsAt[sel]
  // A digit used twice in a run is marked in every cell that holds it.
  const twice = (i) => marks.d[i] && runsAt[i].some((run) => read[run.id].twice & (1 << marks.d[i]))
  const place = (run, i) => { const k = run ? run.cells.indexOf(i) : -1; return k < 0 ? undefined : k }

  // Between the cells and at their round corners a tap lands on the grid. It
  // counts for the cell whose square it is in.
  const under = ({ currentTarget: g, clientX, clientY }) => {
    const q = g.getBoundingClientRect()
    const c = Math.floor(((clientX - q.left) / q.width) * w), r = Math.floor(((clientY - q.top) / q.height) * h)
    return g.querySelector(`[data-cell="${r * w + c}"]`)
  }
  const press = (e) => {
    const el = e.target.closest('[data-cell], [data-run]') || under(e)
    if (!el || won) return
    if (el.dataset.run) onRun(runs[el.dataset.run]); else onCell(Number(el.dataset.cell))
  }

  return (
    <div className="kk-board" style={{ '--w': w, '--h': h }}>
      <div role="grid" aria-label="Kakuro" tabIndex={0} aria-activedescendant={won ? undefined : `kk-${sel}`} className="kk-grid" data-turn={down ? 'down' : 'across'} data-won={won ? '' : undefined} onClick={press}>
        {Array.from({ length: h }, (_, r) => (
          <div role="row" key={r} className="contents">
            {Array.from({ length: w }, (_, c) => {
              const i = r * w + c
              if (runsAt[i].length) {
                return (
                  <Cell
                    key={c} i={i} w={w} digit={marks.d[i]} notes={marks.p[i]} order={r + c} chosen={!won && i === sel}
                    across={place(across, i)} down={place(downRun, i)} bad={Boolean(twice(i)) || wrong.includes(i)}
                  />
                )
              }
              return (
                <div key={c} role="gridcell" className="kk-black" data-clue={clues[i] ? '' : undefined}>
                  {clues[i]?.map((run) => (
                    <Clue
                      key={run.id} id={run.id} sum={run.sum} down={run.down} length={run.cells.length} lit={run === across || run === downRun}
                      state={read[run.id].done ? 'done' : read[run.id].broken ? 'broken' : 'open'}
                    />
                  ))}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

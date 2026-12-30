// /codex/kakuro: a crossword of sums, on the number wheels of an old cash register.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../../components/arcade/GameShell'
import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import NumberPad from '../../../components/arcade/puzzle/NumberPad'
import Place from '../../../components/arcade/puzzle/Place'
import PuzzleDesk from '../../../components/arcade/puzzle/PuzzleDesk'
import useCoach, { isNew } from '../../../components/arcade/puzzle/useCoach'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import { Button } from '../../../components/ui'
import { BANK } from './bank'
import Board from './Board'
import { digitsIn, layout, LEVELS, note, readRun, solved, start, vary, write } from './engine'
import { nextStep, runName } from './logic'
import { RULES } from './rules'
import till, { RIM } from './till'
import makeWheels from './wheels'
import './kakuro.css'

// The very first till is always the same: 3 across and 4 down meet in its first row.
const FIRST = 63, LESSONS = 3
const deal = (mode) => {
  const all = BANK[mode], first = isNew('kakuro') && mode === 'Easy'
  return vary(all[pickFresh('kakuro', mode, all.length, first ? () => FIRST / all.length : Math.random)], LEVELS[mode], first ? 0 : Math.floor(Math.random() * 16))
}

const GOAL = 'Fill in 1 to 9 so that each run adds up to its sum, with no digit twice.'
const CONTROLS = [{ key: '← ↑ ↓ →', label: 'Move' }, { key: '1-9', label: 'Digit' }, { key: 'P', label: 'Notes' }, { key: 'H', label: 'Hint' }]
const STEP = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }
const SOUNDS = { undo: 'slide', redo: 'place', clear: 'slide', fresh: 'paper' }

// A key goes down and a wheel turns; a small bell when a run adds up.
const press = (sfx) => { sfx.noise({ dur: 0.03, gain: 0.12, filterFreq: 1900, filter: 'bandpass', filterQ: 0.9 }); sfx.beep({ freq: 170, type: 'sine', dur: 0.07, gain: 0.14, sweep: -60 }); for (let k = 0; k < 3; k++) sfx.noise({ dur: 0.014, gain: 0.05, filterFreq: 3300, filter: 'bandpass', filterQ: 1.4, delay: 0.05 + k * 0.045 }) }
const ring = (sfx) => { for (const [freq, gain, dur] of [[2093, 0.05, 0.7], [3140, 0.03, 0.45], [5230, 0.012, 0.25]]) sfx.beep({ freq, type: 'sine', dur, gain, delay: 0.2 }) }

// On the paper: the run in turn and the sets of digits that still fit it.
function Sets({ run, d }) {
  const { sets, used, done, twice } = readRun(run, d)
  return (
    <span className="kk-sets">
      <b>{runName(run)}</b>
      {done ? <span>adds up</span> : !sets.length ? <span className="kk-no">{twice ? 'has a digit twice' : 'can no longer add up'}</span>
        : sets.map((m) => <span key={m} className="kk-set">{digitsIn(m).map((x) => <i key={x} data-used={used & (1 << x) ? '' : undefined}>{x}</i>)}</span>)}
    </span>
  )
}

export default function Kakuro() {
  const [coach, leave] = useCoach('kakuro') // before the first deal, which leaves a trace in storage
  const game = usePuzzle({ slug: 'kakuro', deal, start, solved, sounds: SOUNDS })
  const { puzzle, marks, won, sfx } = game
  const grid = layout(puzzle)
  const [notes, setNotes] = useState(false)
  // The chosen cell and direction, and what Check found. Each belongs to one
  // puzzle or one position, and is ignored once that has changed.
  const [picked, setPicked] = useState({})
  const [checked, setChecked] = useState({})
  const { i: sel, down } = picked.puzzle === puzzle ? picked : { i: grid.white[0], down: false }
  const field = useRef(null), picture = useRef(null), hover = useRef(-1)
  const [live] = useState(() => makeWheels(sfx))
  const read = useMemo(() => grid.runs.map((run) => readRun(run, marks.d)), [grid, marks])
  // Wrong by Check, or a digit that stands twice in its run.
  const bad = useMemo(() => new Set(grid.white.filter((i) => marks.d[i] && ((checked.marks === marks && checked.wrong.includes(i)) || grid.runsAt[i].some((run) => read[run.id].twice & (1 << marks.d[i]))))), [grid, marks, read, checked])

  const point = useCallback((i, dir) => setPicked({ puzzle, i, down: dir }), [puzzle])
  const choose = (i, dir) => { game.say(''); point(i, dir) }

  // The first puzzle points at one digit after the other and says why it must be
  // that one. Whoever plays on alone is left alone.
  const [lead, setLead] = useState(null)
  useEffect(() => {
    if (!coach) return
    const same = lead?.puzzle === puzzle, made = same && marks.d[lead.step.i] === lead.step.digit
    if (same && !made && game.moves < 12 && !won) return
    const turn = made ? lead.turn + 1 : 0, right = grid.white.every((i) => !marks.d[i] || marks.d[i] === puzzle.sol[i])
    const step = won || turn === LESSONS || game.moves >= 12 || !right ? null : nextStep(puzzle, marks.d)
    if (step) { setLead({ puzzle, turn, step }); point(step.i, step.down ?? false) } else leave()
  }, [coach, lead, puzzle, grid, marks, won, game.moves, leave, point])
  const leading = coach && lead?.puzzle === puzzle && !won ? lead.step : null

  const enter = (digit, asNote = notes) => {
    if (won) return
    const next = asNote && digit ? note(marks, sel, digit) : write(puzzle, marks, sel, digit)
    if (next === marks) return
    game.play((m) => (asNote && digit ? note(m, sel, digit) : write(puzzle, m, sel, digit)))
    if (asNote && digit) return sfx.tick()
    press(sfx)
    sfx.buzz(6)
    if (grid.runsAt[sel].some((run) => readRun(run, next.d).done && !read[run.id].done)) ring(sfx)
  }

  const mistakes = () => grid.white.filter((i) => marks.d[i] && marks.d[i] !== puzzle.sol[i])
  const hint = () => {
    const [first] = mistakes()
    if (first != null) {
      point(first, down)
      game.hint((m) => write(puzzle, m, first, 0), `Row ${Math.floor(first / grid.w)}, column ${first % grid.w} cannot be ${marks.d[first]}, so that digit is gone.`)
      return
    }
    const step = nextStep(puzzle, marks.d)
    if (!step) return
    point(step.i, step.down ?? down)
    press(sfx)
    game.hint((m) => write(puzzle, m, step.i, step.digit), step.why)
  }
  const check = () => {
    const wrong = mistakes()
    if (wrong.length) sfx.beep({ freq: 220, type: 'triangle', dur: 0.2, gain: 0.08, sweep: -60 })
    else sfx.level()
    setChecked({ marks, wrong })
    game.say(wrong.length ? `${wrong.length === 1 ? '1 digit is' : `${wrong.length} digits are`} wrong, marked in red.` : 'No mistakes so far.')
  }
  const solution = () => game.reveal({ d: puzzle.sol.slice(), p: puzzle.sol.map(() => 0) })

  usePuzzleKeys(game, {
    onHint: hint,
    more: (key, e) => {
      if (won) return
      const digit = Number(/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? (/^[1-9]$/.test(key) ? key : 0))
      if (STEP[key]) {
        if (e.target.closest?.('[role="radiogroup"], [role="tablist"]')) return // arrows choose there
        e.preventDefault()
        // On to the next white cell that way, over any black ones.
        const [x, y] = STEP[key]
        let c = sel % grid.w, r = Math.floor(sel / grid.w)
        do { c += x; r += y } while (c > 0 && r > 0 && c < grid.w && r < grid.h && !puzzle.sol[r * grid.w + c])
        const inside = c > 0 && r > 0 && c < grid.w && r < grid.h
        choose(inside ? r * grid.w + c : sel, Boolean(y))
      } else if (digit) enter(digit, notes !== e.shiftKey)
      else if (key === 'backspace' || key === 'delete' || key === '0') { e.preventDefault(); enter(0) }
      else if (key === 'p') setNotes((on) => !on)
      else if ((key === 'enter' || key === ' ') && e.target.tagName !== 'BUTTON') { e.preventDefault(); choose(sel, !down) }
    },
  })

  const state = useMemo(() => ({ puzzle, grid, marks, read, bad, sel, down, won, hover, lead: leading }), [puzzle, grid, marks, read, bad, sel, down, won, leading])
  const board = (
    <div className="kk-frame" style={{ '--w': grid.w, '--h': grid.h, '--rim': RIM }}>
      <Board
        field={field} grid={grid} marks={marks} read={read} sel={sel} bad={bad} won={won}
        onCell={(i) => choose(i, i === sel ? !down : down)} onSlide={(i) => choose(i, down)}
        onRun={(run) => choose(run.cells.includes(sel) ? sel : run.cells.find((i) => !marks.d[i]) ?? run.cells[0], run.down)}
        onPoint={(i) => { if (hover.current !== i) { hover.current = i; picture.current?.wake() } }}
      />
    </div>
  )
  const total = puzzle.sol.reduce((a, x) => a + x, 0)
  return (
    <GameShell title="Kakuro" goal={GOAL} rules={RULES} controls={CONTROLS} hue="#e2b04a" {...game.shell}>
      <PuzzleDesk
        game={game} theme="till" goal={GOAL} shape={(grid.w + 2 * RIM) / (grid.h + 2 * RIM)} ending={1500} board={board} again={['Next puzzle', 'New']}
        scene={<Place board={field} of={puzzle} still={till} live={live} state={state} handle={picture} />}
        status={won ? 'Every sum is right.' : leading ? leading.why.replace(/^Row \d+, column \d+ is (\d)[:,]/, 'Press $1:') : <Sets run={grid.runsAt[sel][down ? 1 : 0]} d={marks.d} />}
        action={leading && !game.message && <Button onClick={leave}>Skip</Button>} note={won && `${grid.runs.length} sums, and ${total} in the drawer`}
        tools={<NumberPad notes={notes} onNotes={() => setNotes((on) => !on)} onDigit={(x) => enter(x)} onErase={() => enter(0)} disabled={won} />}
        onHint={hint} onCheck={check} onSolution={solution}
      />
    </GameShell>
  )
}

// /codex/sudoku: a wall of glazed tiles in a sunny courtyard, with gaps in it.
//
//   sudoku/engine.js      dealing and checking; scripts/test-sudoku.mjs plays it
//   sudoku/useSudoku.js   one game: clock, best time, notes, hints, undo
//   sudoku/painter.js     puts it on the wall, with wall.js, tiles.js, strokes.js
//   sudoku/rules.js       words and settings
//
// Every wall has exactly one solution. It is dealt in a worker: Expert looks for
// half a second for a wall with as few tiles as it can.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Eraser, Infinity as NoLimit, Lightbulb, PencilLine, Plus, Redo2, Undo2 } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import NewBest from '../../components/arcade/NewBest'
import { EndChip } from '../../components/arcade/scoreboard/EndLine'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import { Button } from '../../components/ui'
import { CELLS, boxOf, clashes, colOf, forBest, rowOf } from './sudoku/engine'
import makePainter from './sudoku/painter'
import { CONTROLS, CUSTOM_SCHEMA, DIFFICULTIES, MODES, RULES } from './sudoku/rules'
import useSudoku, { clock } from './sudoku/useSudoku'
import './sudoku/sudoku.css'

const STEP = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }
const px = ({ x, y, w, h, size }) => ({ left: x, top: y, width: w ?? size, height: h ?? size })
const TOOLS = [
  { name: 'Notes', Icon: PencilLine, act: 'notes', full: 'Notes (P)' },
  { name: 'Erase', Icon: Eraser, act: 'erase', quick: true, full: 'Erase (0)' },
  { name: 'Hint', Icon: Lightbulb, act: 'hint', full: 'Hint (H)', can: (g, cfg) => cfg.endless || g.hints > 0 },
  { name: 'Undo', Icon: Undo2, act: 'undo', quick: true, full: 'Undo (Z)', can: (g) => g.past.length > 0 },
  { name: 'Redo', Icon: Redo2, act: 'redo', quick: true, full: 'Redo (Y)', can: (g) => g.future.length > 0 },
  { name: 'New', Icon: Plus, act: 'begin', full: 'New puzzle' },
]

export default function Sudoku() {
  const [mode, setMode] = useState(() => savedDifficulty('sudoku', 'Medium', MODES))
  const [custom, setCustom] = useState(() => savedCustom('sudoku', CUSTOM_SCHEMA))
  const cfg = useMemo(() => (mode === 'Custom' ? custom : DIFFICULTIES[mode]), [mode, custom])
  const { game, chosen, notes, status, paused, seconds, best, record, hands } = useSudoku(mode, cfg)
  const [soundOn, toggleSound] = useSound()
  const [plan, setPlan] = useState(null)
  const canvas = useRef(null), painter = useRef(null)
  const won = status === 'won', off = !game || won || paused

  useEffect(() => {
    painter.current = makePainter(canvas.current, setPlan)
    return () => painter.current.stop()
  }, [])
  useEffect(() => { painter.current.show({ game, chosen, notes, won, blank: paused }) }, [game, chosen, notes, won, paused])

  // The card waits until the last tile lies: both in one frame would make a phone stumble.
  const [card, setCard] = useState(false)
  useEffect(() => {
    if (!won) { setCard(false); return undefined }
    const id = setTimeout(() => setCard(true), 500)
    return () => clearTimeout(id)
  }, [won])

  const at = useRef(chosen)
  at.current = chosen
  useEffect(() => {
    const onKey = (e) => {
      const { key } = e
      if (e.altKey || ((e.ctrlKey || e.metaKey) && !/^[zy]$/i.test(key))) return
      if (STEP[key]) { const to = at.current + STEP[key]; e.preventDefault(); hands.choose(Math.max(0, Math.min(CELLS - 1, to))); return }
      if (e.repeat) return
      if (/^[1-9]$/.test(key)) hands.digit(Number(key))
      else if (key === '0' || key === 'Backspace' || key === 'Delete') hands.erase()
      else if (key === 'p' || key === 'P') hands.notes()
      else if (key === 'h' || key === 'H') hands.hint()
      else if (key === 'z') hands.undo()
      else if (/^[yYZ]$/.test(key)) hands.redo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hands])

  const left = useMemo(() => { const n = Array(10).fill(9); if (game) for (const v of game.board) n[v]--; return n }, [game])
  const empty = game ? game.board.filter((v) => !v).length : 0
  const twin = game && chosen >= 0 ? clashes(game.board, chosen)[0] : undefined
  const says = !game ? 'The wall is being set.'
    : twin !== undefined ? `There is another ${game.board[chosen]} in this ${rowOf(twin) === rowOf(chosen) ? 'row' : colOf(twin) === colOf(chosen) ? 'column' : 'box'}.`
      : notes ? 'Notes are on: digits go in as chalk.'
        : !game.past.length ? 'Choose a gap, then a tile for it.'
          : empty ? `${empty} ${empty === 1 ? 'gap' : 'gaps'} to go.` : 'All gaps are full, but not all is right.'

  // On pointerdown: the tile lies in the wall when the finger comes up again.
  const press = (act) => ({ onPointerDown: (e) => { if (!e.button) act() }, onClick: (e) => { if (!e.detail) act() } })
  const showsClock = Boolean(cfg.timerVisible)

  return (
    <GameShell
      slug="sudoku"
      title="Sudoku"
      goal="Every row, column and box holds 1 to 9 once."
      category="Puzzle"
      hue="#f0b32c"
      score={showsClock ? clock(seconds) : null}
      best={best ? clock(best) : '—'}
      scoreLabel="Time"
      bestLabel="Best time"
      trackBest={false}
      newBest={record}
      ownEndScreen
      // For the scoreboard: solved without a hint, and by a clock one could see.
      result={showsClock && game?.hints === cfg.hintBudget ? { value: Math.max(1, seconds) * 1000 } : null}
      status={paused && !won ? 'paused' : status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={hands.begin}
      onPause={hands.pause}
      onModeRestart={() => {}} // useSudoku deals a new wall for a new difficulty
      controls={CONTROLS}
      rules={RULES}
      difficulty={mode}
      onDifficultyChange={setMode}
      difficultyModes={MODES}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
    >
      <div className="sdk" data-wide={plan?.wide || undefined} data-small={plan?.small || undefined}>
        <canvas ref={canvas} data-scenery style={fillStage} aria-hidden="true" />
        {plan && (
          <>
            <Cells plan={plan} game={game} chosen={chosen} hidden={paused} choose={hands.choose} />
            {won ? card && (
              <div className="sdk-end" style={px(plan.end)} role="status">
                <NewBest row={!plan.wide} />
                <h2>Solved in {clock(Math.max(1, seconds))}</h2>
                {!record && <p>{forBest(game) ? `Your best time is ${clock(best)}.` : `A best time needs ${cfg.hintBudget} hints or fewer.`}</p>}
                <div className="sdk-on">
                  <Button variant="primary" size="large" onClick={hands.begin}>New puzzle</Button>
                  <EndChip />
                </div>
              </div>
            ) : (
              <>
                <p className="sdk-plate" role="status" data-bad={twin !== undefined || undefined} style={px(plan.plate)}><span>{says}</span></p>
                <div role="group" aria-label={notes ? 'Digits for notes' : 'Tiles'}>
                  {plan.tilesAt.map((place, k) => {
                    const n = k + 1, letGo = () => painter.current.press(0)
                    return (
                      <Button key={n} variant="bare" className="sdk-key" style={px(place)} disabled={off || !left[n]} aria-label={`${notes ? 'Note' : 'Tile'} ${n}, ${left[n]} left`}
                        onPointerDown={(e) => { if (!e.button) { painter.current.press(n); hands.digit(n) } }} onPointerUp={letGo} onPointerLeave={letGo} onPointerCancel={letGo} onClick={(e) => { if (!e.detail) hands.digit(n) }} />
                    )
                  })}
                </div>
                {TOOLS.map(({ name, Icon, act, quick, can, full }) => plan.toolsAt[name] && (
                  <Button key={name} variant="bare" className="sdk-tool" style={px(plan.toolsAt[name])} disabled={name === 'New' ? !game : off || !(can?.(game, cfg) ?? true)} title={name === 'Hint' && cfg.endless ? 'As many hints as you like (H)' : full}
                    aria-label={name === 'Hint' ? (cfg.endless ? 'Hint, as many as you like' : `Hint, ${game?.hints ?? 0} left`) : full} aria-pressed={name === 'Notes' ? notes : undefined}
                    {...(quick ? press(hands[act]) : { onClick: hands[act] })}>
                    <Icon size="1.3em" aria-hidden="true" /><span>{name}{name === 'Hint' && game && <b>{cfg.endless ? <NoLimit aria-hidden="true" /> : game.hints}</b>}</span>
                  </Button>
                ))}
              </>
            )}
          </>
        )}
      </div>
    </GameShell>
  )
}

// The cells: buttons without a look of their own, for fingers and screen readers.
function Cells({ plan, game, chosen, hidden, choose }) {
  const { C, joint } = plan, [x, y] = plan.at(0), lines = `repeat(3, ${C}px)`, grid = `${lines} ${joint}px ${lines} ${joint}px ${lines}`
  const cellOf = (e) => Number(e.target.closest('[data-i]')?.dataset.i ?? -1)
  // Who came here with Tab stays on the cell the arrows choose.
  const box = useRef(null)
  useEffect(() => { if (box.current.querySelector(':focus-visible')) box.current.querySelector(`[data-i="${chosen}"]`)?.focus() }, [chosen])
  return (
    <div ref={box} role="group" aria-label="Sudoku, 9 by 9" className="sdk-cells" style={{ left: x, top: y, gridTemplateColumns: grid, gridTemplateRows: grid }}
      onPointerDown={(e) => { if (!e.button) choose(cellOf(e)) }} onClick={(e) => { if (!e.detail) choose(cellOf(e)) }}>
      {Array.from({ length: CELLS }, (_, i) => <Cell key={i} i={i} value={hidden ? 'covered' : game?.board[i] || 'empty'} on={i === chosen} />)}
    </div>
  )
}
const Cell = memo(function Cell({ i, value, on }) {
  const r = rowOf(i), c = colOf(i)
  return <button type="button" data-i={i} tabIndex={on ? 0 : -1} aria-pressed={on} className="sdk-cell" aria-label={`Row ${r + 1}, column ${c + 1}, box ${boxOf(i) + 1}, ${value}`} style={{ gridArea: `${r + 1 + Math.floor(r / 3)} / ${c + 1 + Math.floor(c / 3)}` }} />
})

// Tetris: seven kinds of cast glass in the mould of a glassworks at night.
//
//   tetris/engine.js   the game itself; scripts/test-tetris.mjs plays it
//   tetris/board.js    hands, loop, picture and sound around the engine
//   tetris/works.js    the hall, the furnace, the trough that fills with every row
//   tetris/glass.js    the pieces
//   tetris/rules.js    words and settings
//
// This file is the frame around it: panel, cards, the button on the Hold rack.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Flame } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import { Button } from '../../components/ui'
import makeBoard from './tetris/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './tetris/rules'
import { flameOf } from './tetris/works'
import './tetris/tetris.css'

const CONTROLS = [
  { key: '← →', label: 'Move, hold to keep going' },
  { key: '↑ / X', label: 'Turn' },
  { key: 'Z', label: 'Turn back' },
  { key: '↓', label: 'Down faster' },
  { key: 'Space', label: 'Drop' },
  { key: 'C', label: 'Hold' },
  { key: 'P', label: 'Pause' },
  { key: 'Drag', label: 'Move', only: 'touch' },
  { key: 'Tap', label: 'Turn', only: 'touch' },
  { key: 'Flick down', label: 'Drop', only: 'touch', touch: 'Flick down' },
]
const MODES = ['Easy', 'Medium', 'Hard', 'Custom']
// Before the site was renamed the best score was kept under this name.
const OLD_BEST = 'arcade.tetris.best'
const savedBest = () => { try { return Math.max(Number(localStorage.getItem('codex.tetris.best')) || 0, Number(localStorage.getItem(OLD_BEST)) || 0) } catch { return 0 } }
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`

function lastWords({ lines, level, fours, longest, won }, goal) {
  if (won) return `You reached the goal of ${goal} rows and filled ${lines}, up to level ${level}.`
  if (!lines) return 'No row filled yet. The pale outline shows where a piece will land.'
  if (goal - lines <= 8) return `${count(lines, 'row')}, only ${count(goal - lines, 'more')} to the goal.`.replace('mores', 'more')
  const left = 10 - (lines % 10)
  if (left <= 3) return `${count(lines, 'row')}, only ${count(left, 'more')} to level ${level + 1}.`.replace('mores', 'more')
  if (fours) return `${count(lines, 'row')}, ${fours === 1 ? 'once' : `${fours} times`} four at a stroke.`
  if (longest > 2) return `${count(lines, 'row')}, ${longest} pieces in a row filled one.`
  return `${count(lines, 'row')} filled, level ${level}.`
}

export default function Tetris() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('tetris'))
  const [custom, setCustom] = useState(() => savedCustom('tetris', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty], { goal } = cfg
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ score: 0, level: 1, lines: 0, held: null, heldUsed: false, fours: 0, longest: 0, won: false, melts: 0 })
  const [places, setPlaces] = useState(null)
  const [best, setBest] = useState(savedBest)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef(null)
  const keys = useHeldKeys((key) => board.current?.key(key))
  host.current = { cfg, keys, onMode: setStatus, onShow: setUi, onPlaces: setPlaces }

  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    board.current.begin(true)
    return () => board.current.close()
  }, [])
  useEffect(() => {
    if (ui.score <= best) return
    setBest(ui.score)
    try { localStorage.setItem(OLD_BEST, String(ui.score)) } catch { /* private window */ }
  }, [ui.score, best])

  const again = useCallback(() => board.current.begin(false), [])
  const fresh = useCallback(() => board.current.begin(true), [])
  const numbers = useMemo(() => [
    { label: 'Level', value: ui.level },
    ui.won ? { label: 'Rows', value: ui.lines, bar: (ui.lines % 10) / 10 } : { label: 'Rows', value: `${ui.lines} of ${goal}`, bar: ui.lines / goal },
    ...(cfg.melts ? [{ label: 'The furnace helps', value: ui.melts, of: cfg.melts, Icon: Flame }] : []),
  ], [ui.level, ui.lines, ui.won, ui.melts, goal, cfg.melts])

  return (
    <GameShell
      slug="tetris"
      title="Tetris"
      goal={`Fill ${goal} rows: each melts away and makes room.`}
      category="Puzzle"
      hue={flameOf(ui.level)[0]}
      score={ui.score}
      best={best}
      status={status}
      numbers={numbers}
      end={status === 'won'
        ? { title: `${goal} rows filled`, text: `Level ${ui.level} and ${ui.score.toLocaleString()} points. You can go on as long as you like.`, action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: again }
        : { title: 'The mould is full', text: lastWords(ui, goal) }}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={again}
      onModeRestart={fresh}
      pauseKey="P"
      onPause={() => board.current.toggle()}
      controls={CONTROLS}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={MODES}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
    >
      <div ref={areaRef} className="tt">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label="The well, ten columns wide and twenty rows high, with the next pieces beside it. Arrow keys move and turn the piece, Space drops it, C holds it." />
        {places && (
          <Button variant="bare" className="tt-hold" style={places.hold} disabled={status === 'over' || status === 'won'} aria-label={ui.held ? `Hold: ${ui.held}. Swap it for the falling piece` : 'Hold the falling piece'} title="Hold (C)"
            // At once, not on the click: right after a swipe a browser sends none.
            onPointerDown={(e) => { if (!e.button) board.current.hold() }} onClick={(e) => { if (!e.detail) board.current.hold() }} />
        )}
        {places && status === 'ready' && (
          <div className="tt-hint" style={places.well}>
            <StartHint tap="Drag to move, tap to turn, flick down to drop" keys="Arrow keys move and turn, Space drops" text="It starts with your first move." />
          </div>
        )}
        <p className="sr-only" role="status">{ui.level > 1 ? `Level ${ui.level}` : ''}</p>
      </div>
    </GameShell>
  )
}

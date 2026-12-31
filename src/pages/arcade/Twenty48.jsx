// 2048: tiles of thirteen woods in a tray on a joiner's bench.
//
//   twenty48/engine.js   the game itself; scripts/test-2048.mjs plays it
//   twenty48/board.js    hands, picture and sound around the engine
//   twenty48/bench.js    the bench, the tray, the board of samples
//   twenty48/woods.js    the tiles
//   twenty48/rules.js    words and settings
//
// This file is the frame around it: panel, cards, the size of the board, Undo.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Undo2 } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { Button } from '../../components/ui'
import makeBoard from './twenty48/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './twenty48/rules'
import { woodOf } from './twenty48/woods'
import './twenty48/twenty48.css'

const CONTROLS = [
  { key: '↑↓←→', label: 'Slide' },
  { key: 'WASD', label: 'Slide too' },
  { key: 'U / Z', label: 'Undo' },
  { key: 'Space', label: 'Pause' },
  { key: 'Swipe', label: 'Slide the tiles', only: 'touch' },
]
const MODES = ['Easy', 'Medium', 'Hard', 'Custom']
const SIZES = [{ key: 4, label: '4 × 4' }, { key: 5, label: '5 × 5' }]
const bestKey = (n) => `arcade.2048.best.${n}`
const savedBest = (n) => { try { return Number(localStorage.getItem(bestKey(n))) || 0 } catch { return 0 } }

export default function Twenty48() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('twenty48'))
  const [custom, setCustom] = useState(() => savedCustom('twenty48', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty] ?? DIFFICULTIES.Medium
  const [status, setStatus] = useState('playing') // playing | paused | over
  const [ui, setUi] = useState({ score: 0, size: cfg.size, most: 2, left: 0, reached: false, moves: 0, seconds: 0 })
  const [bests, setBests] = useState(() => Object.fromEntries([3, 4, 5, 6].map((n) => [n, savedBest(n)])))
  const [place, setPlace] = useState(null)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef(null)
  const keys = useHeldKeys((key) => board.current?.key(key))
  host.current = { cfg, level: difficulty, keys, onMode: setStatus, onShow: setUi, onPlaces: setPlace }
  const { score, size, most, left, reached } = ui, best = bests[size] || 0
  // The slider of Custom also offers 1536: the first tile to reach that says 2048.
  const target = 2 ** Math.ceil(Math.log2(cfg.target || 2048))
  // One move before the board is full there is rarely a way out: who may go back a long way goes five at once.
  const far = Math.min(left, cfg.undoBudget >= 10 ? 5 : 1)

  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    board.current.resume()
    return () => board.current.close()
  }, [])
  // Another size in Custom is another board; another target only moves the mark.
  const sizeSet = useRef(cfg.size)
  useEffect(() => {
    if (cfg.size !== sizeSet.current) board.current.begin(cfg.size)
    else board.current.draw()
    sizeSet.current = cfg.size
  }, [cfg.size, cfg.target])
  useEffect(() => {
    if (score <= best) return
    setBests((b) => ({ ...b, [size]: score }))
    try { localStorage.setItem(bestKey(size), String(score)) } catch { /* private window */ }
  }, [score, size, best])

  const again = useCallback(() => board.current.begin(size), [size])
  const undo = useCallback(() => board.current.undo(), [])

  return (
    <GameShell
      slug="twenty48"
      title="2048"
      goal={`Slide equal tiles together until one says ${target}.`}
      category="Puzzle"
      hue="#e0a75c"
      score={score}
      best={best}
      status={status}
      // For the scoreboard: another size is another game, and one may have begun on an earlier visit.
      result={size === cfg.size ? { value: score, seconds: ui.seconds } : null}
      end={{
        title: reached ? `You made ${target}` : 'No moves left',
        text: reached ? `The board is full now. The biggest tile says ${most}.` : `The biggest tile says ${most} and is made of ${woodOf(most).name.toLowerCase()}.`,
        action: 'New game',
        ...(left ? { other: far > 1 ? `Go back ${far} moves` : 'Take back a move', onOther: () => board.current.undo(far) } : {}),
      }}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={again}
      onModeRestart={() => board.current.begin()}
      onPause={() => board.current.toggle()}
      controls={CONTROLS}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={MODES}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      footer={<CategoryRail small label="Size of the board" cell={52} value={size} onChange={(n) => board.current.begin(n)} options={SIZES} />}
    >
      <div ref={areaRef} className="t48">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`A tray of ${size} by ${size} places with numbered tiles. The arrow keys slide all of them to one side, U takes a move back. The biggest tile says ${most}.`} />
        {place && (
          // On pointerdown: right after a swipe a browser sends no click.
          <Button variant="bare" className="t48-undo" style={place} disabled={!left || status !== 'playing'} aria-label={left ? `Undo, ${left} left` : 'Undo'} title="Undo (U)"
            onPointerDown={(e) => { if (!e.button) undo() }} onClick={(e) => { if (!e.detail) undo() }}>
            <Undo2 size="1.25em" aria-hidden="true" />Undo{left > 0 && <b>{left}</b>}
          </Button>
        )}
      </div>
    </GameShell>
  )
}

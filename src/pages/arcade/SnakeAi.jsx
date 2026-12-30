// Snake AI: small nets learn to find apples, one generation after another.
//
//   snake-ai/engine.js   the nets, the runs and how a generation follows on the last
//   snake-ai/board.js    loop, picture, sound and hands around them
//   snake-ai/house.js    the greenhouse     snake-ai/python.js   the snake and its apples
//   snake-ai/rules.js    the rules window and the difficulties
//
// This file is the frame around it: panel, speed, and what the large box shows.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Eye, EyeOff, Gauge, SkipForward } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import { Button, Slider } from '../../components/ui'
import makeBoard from './snake-ai/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './snake-ai/rules'
import '../../components/arcade/tools.css'
import './snake-ai/snake-ai.css'

const SPEEDS = [0.5, 1, 2, 4, 8, 15, 30]
const CONTROLS = [
  { key: 'Press', label: 'Watch one of the small boxes', touch: 'Tap' },
  { key: '← ↑ ↓ →', label: 'Move over the boxes, Enter watches' },
  { key: 'B', label: 'Back to the best' },
  { key: '- +', label: 'Speed' },
  { key: 'N', label: 'Next generation' },
  { key: 'V', label: 'What it sees' },
]
const BEST_KEY = 'sid-snake-best'
const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
// A button that was clicked gives the keys back to the boxes.
const letGo = (e) => { if (e.detail > 0) e.target.closest('button')?.blur() }

export default function SnakeAi() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('snake-ai'))
  const [custom, setCustom] = useState(() => savedCustom('snake-ai', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('playing') // playing | paused
  const [{ gen, score, average, best: now }, setPanel] = useState({ gen: 1, score: 0, average: 0, best: 0 })
  const [best, setBest] = useState(readBest)
  const [pace, setPace] = useState(4), [sight, setSight] = useState(true)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null), show = useRef({ panel: setPanel })
  host.current = { cfg, speed: SPEEDS[pace], sight, onMode: setStatus, onShow: show.current }

  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])
  useEffect(() => {
    if (now <= best) return
    setBest(now)
    try { localStorage.setItem(BEST_KEY, String(now)) } catch { /* private window */ }
  }, [now, best])
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [role="slider"], [role="dialog"]') || document.querySelector('[role="dialog"]')) return
      if (e.key === '-') setPace((v) => Math.max(0, v - 1))
      else if (e.key === '+' || e.key === '=') setPace((v) => Math.min(SPEEDS.length - 1, v + 1))
      else if (e.key.toLowerCase() === 'v' && !e.repeat) setSight((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const numbers = useMemo(() => [{ label: 'Average', value: average.toFixed(1) }, { label: 'Generation', value: gen.toLocaleString() }], [average, gen])

  return (
    <GameShell
      title="Snake AI"
      goal="Watch snakes learn to find apples, one generation after another."
      category="Strategy"
      hue="#ffc23c"
      score={score}
      scoreLabel="Last generation"
      best={best}
      bestLabel="Best ever"
      trackBest={false}
      numbers={numbers}
      status={status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={() => board.current.begin()}
      onPause={() => board.current.toggle()}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board">
          <canvas ref={canvasRef} data-scenery style={{ ...fillStage, position: 'absolute', inset: 0, touchAction: 'manipulation' }} role="img" aria-label="A greenhouse: in the large box the best run, in the small ones the snakes that are learning. The arrow keys move over the small ones, Enter watches one." />
        </div>
        <div className="tool-dock ai-dock" onClick={letGo}>
          <label className="ai-speed">
            <span><Gauge size={17} aria-hidden="true" />Training<b>{SPEEDS[pace]}×</b></span>
            <Slider min={0} max={SPEEDS.length - 1} value={pace} onChange={setPace} accent="amber" tooltip={{ open: false }} ariaLabelForHandle="Speed of the training" ariaValueTextFormatterForHandle={(v) => `${SPEEDS[v]} times`} />
          </label>
          <Button icon={<SkipForward size={17} aria-hidden="true" />} disabled={status === 'paused'} onClick={() => board.current.skip()}><span>Next<span className="ai-long"> generation</span></span></Button>
          <Button aria-pressed={sight} icon={sight ? <Eye size={17} aria-hidden="true" /> : <EyeOff size={17} aria-hidden="true" />} onClick={() => setSight((v) => !v)}><span className="ai-long">What it sees</span><span className="ai-short">Sight</span></Button>
          <Back show={show.current} board={board} />
        </div>
      </div>
    </GameShell>
  )
}

const Back = memo(function Back({ show, board }) {
  const [{ own }, setWords] = useState({ own: false })
  show.words = setWords
  return <Button variant={own ? 'primary' : 'secondary'} disabled={!own} onClick={() => board.current.watch(null)}>{own ? 'Back to the best' : 'Shows the best'}</Button>
})

// Mini golf: nine lanes on a promenade by the sea, from the morning into the
// evening of one day.
//
//   golf/rules.js    holes and the way the ball rolls; scripts/test-golf.mjs plays it
//   golf/board.js    hands, loop, picture and sound around the rules
//   golf/course.js   everything that stands still: felt, oak, sand, water, stone
//
// This file is the frame around it: panel, rules, the card at the end.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Flag } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import { clearedIn } from '../../lib/player/times'
import makeBoard from './golf/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, HOLES, PAR, called } from './golf/rules'
import './golf/golf.css'

const RULES = [
  { heading: 'Goal', body: 'Bring the ball into the cup on each of the nine holes with as few strokes as you can. Par for the whole round is 31 strokes: with 31 or fewer you have won.' },
  { heading: 'Aiming', body: 'Drag back and let go: the ball leaves the other way. You can begin the drag anywhere on the course. The further you pull, the harder the stroke: the teeth round the ball fill up, and the dots show the direction.' },
  { heading: 'With keys', body: '← and → turn the line, ↑ and ↓ set how hard, for as long as you hold them. Enter or Space strikes. P pauses.' },
  { heading: 'The ground', body: '• Felt: the ball rolls far.\n• Sand: it soon stops.\n• Water: the ball comes back to where you struck it, and it costs a stroke (none on Easy, two on Hard).\n• Oak and stone: it bounces off and loses some speed.' },
  { heading: 'The cup', body: 'The ball only drops in when it is slow enough. A fast one jumps over the cup.' },
  { heading: 'Wind', body: 'On three holes the wind blows. The sock on the board shows which way, and leaves drift along with it. It pushes the ball while it rolls. On Easy there is none.' },
  { heading: 'Par', body: 'Par is the number of strokes a hole should take. One less is a birdie, two less an eagle; one more is a bogey.' },
  { heading: 'Difficulty', body: 'Hard has twice the wind, deeper sand, two strokes for the water, and cups that move a little from round to round. Custom lets you set all of it.' },
]
const CONTROLS = [
  { key: 'Drag', label: 'Pull back, let go to strike' },
  { key: '← →', label: 'Turn' },
  { key: '↑ ↓', label: 'How hard' },
  { key: 'Enter', label: 'Strike' },
  { key: 'P', label: 'Pause' },
]
const MODES = ['Easy', 'Medium', 'Hard', 'Custom']
const OLD_BEST = 'golf-best'
const readBest = () => { try { return Number(localStorage.getItem(OLD_BEST)) || null } catch { return null } }
const toPar = (n) => (n === 0 ? 'Par' : `${Math.abs(n)} ${n < 0 ? 'under' : 'over'}`)

// The round in nine flags: gold for less than par, green for par.
function Card({ card }) {
  return (
    <ol className="golf-card">
      {card.map((strokes, i) => {
        const by = strokes - HOLES[i].par
        return (
          <li key={i} data-by={by < 0 ? 'under' : by ? 'over' : 'par'} aria-label={`Hole ${i + 1}, ${strokes} ${strokes === 1 ? 'stroke' : 'strokes'}, ${called(strokes, HOLES[i].par)}`}>
            <Flag size={20} aria-hidden="true" fill="currentColor" />
            <b aria-hidden="true">{strokes}</b>
          </li>
        )
      })}
    </ol>
  )
}

export default function Golf() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('golf'))
  const [custom, setCustom] = useState(() => savedCustom('golf', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('playing') // playing | paused | won
  const [ui, setUi] = useState({ i: 0, strokes: 0, total: 0, sum: 0, card: [], holed: false, touched: false })
  const [best, setBest] = useState(readBest)
  const [record, setRecord] = useState(null)
  const [took, setTook] = useState('') // the time of a round that took no more than par
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef(null)

  const again = () => { setRecord(null); board.current.begin() }
  host.current = { cfg, onShow: setUi, onMode: setStatus, onWon: (ms) => setTook(clearedIn('golf', difficulty, null, ms).text), onAgain: again }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    board.current.begin()
    return () => board.current.close()
  }, [])
  const done = status === 'won', won = done && ui.sum <= 0 // the round is over; it took no more than par
  useEffect(() => {
    if (!done || ui.card.length < HOLES.length || (best && ui.total >= best)) return
    setRecord({ label: 'New best round', was: best ? `${best} strokes` : null })
    setBest(ui.total)
    try { localStorage.setItem(OLD_BEST, String(ui.total)) } catch { /* private window */ }
  }, [done, ui, best])

  const { name, par } = HOLES[ui.i], played = ui.card.length
  const numbers = useMemo(() => [{ label: `This hole, par ${par}`, value: ui.strokes }], [par, ui.strokes])

  const text = () => {
    const by = ui.card.map((n, i) => n - HOLES[i].par), top = by.indexOf(Math.min(...by)), low = by.indexOf(Math.max(...by))
    if (!won) return `${ui.sum} ${ui.sum === 1 ? 'stroke' : 'strokes'} too many, par is ${PAR}. Most went into ${HOLES[low].name}: ${ui.card[low]}.`
    if (record || !best || ui.total <= best) return by[top] < 0 ? `Your best hole was ${HOLES[top].name}, ${toPar(by[top])} par.` : `Most strokes went into ${HOLES[low].name}: ${ui.card[low]}.`
    return `${ui.total - best} ${ui.total - best === 1 ? 'stroke' : 'strokes'} more than your best round. ${HOLES[low].name} took ${ui.card[low]} of them.`
  }

  return (
    <GameShell
      slug="golf"
      title="Mini Golf"
      goal="Nine holes in 31 strokes or fewer."
      heading={`Hole ${ui.i + 1} of ${HOLES.length}`}
      name={name}
      hue="#6fcf7c"
      category="Physics"
      score={ui.total + (ui.holed ? 0 : ui.strokes)}
      scoreLabel={played ? `Strokes, ${ui.sum ? toPar(ui.sum) : 'on par'}` : 'Strokes'}
      best={best ?? '–'}
      bestLabel="Best round"
      trackBest={false}
      newBest={record}
      numbers={numbers}
      status={done && !won ? 'over' : status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      pauseKey="P"
      onPause={() => board.current.toggle()}
      onRestart={again}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={MODES}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      overlay={done ? (
        <GameOverlay won={won} title={ui.sum === 0 ? 'Round in par' : `${toPar(ui.sum)} par`} text={won ? `${text()} The round took ${took}.` : text()} stats={[['Strokes', ui.total], ['Best round', best ?? ui.total]]} action="Play again" onAction={again}>
          <Card card={ui.card} />
        </GameOverlay>
      ) : null}
    >
      <div ref={areaRef} className="stage-board touch-none select-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Hole ${ui.i + 1}, ${name}, par ${par}. Drag back and let go to strike the ball, or use the arrow keys and Enter.`} />
      </div>
      {status === 'playing' && !ui.touched && ui.i === 0 && <StartHint low tap="Drag back and let go" keys="Drag back and let go, or use the arrow keys" />}
      <p className="sr-only" role="status">{ui.holed ? `${called(ui.strokes, par)}, ${ui.strokes} ${ui.strokes === 1 ? 'stroke' : 'strokes'}.` : ''}</p>
    </GameShell>
  )
}

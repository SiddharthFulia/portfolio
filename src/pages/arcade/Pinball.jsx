// Pinball: the table "Day and night" in a café of the sixties.
//
//   pinball/rules.js   the table itself; scripts/test-pinball.mjs plays it
//   pinball/board.js   hands, loop, picture and sound around the rules
//   pinball/table.js   everything that stands still: wood, print, rails, room
//   pinball/parts.js   everything that moves or lights up
//
// This file is the frame around it: panel, rules, cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import makeBoard from './pinball/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, MULTI } from './pinball/rules'

const RULES = [
  { heading: 'Goal', body: 'Light the whole dial before the last ball is gone, and you have won. Then the same game goes on for as many points as you can make. The drums at the top of the table count along, and the machine knocks once when you beat your best.' },
  { heading: 'Controls', body: '← or A moves the left flipper, → or D the right one, for as long as you hold it. Hold Space or ↓ to pull the plunger, let go to launch. With a finger or the mouse, press the left or the right half of the table. P pauses.' },
  { heading: 'What pays', body: '• The three round bumpers: 100 points and a hard kick.\n• The bands of the two triangles above the flippers: 25 points and a throw across the table.\n• The three drop targets in the middle: 250 points each, and 1,000 more when all three are down. Then they come up again.' },
  { heading: 'Multiball', body: 'The twelve lamps round the sun and the moon show how far it is. When all of them are lit, two more balls drop onto the table: first at 7,000 points, then twice more further up. A star above the dial lights up for each time. You only lose a ball when the last one on the table is gone.' },
  { heading: 'Ball back', body: 'A ball that is lost in the first 10 seconds after its launch (15 on Easy, 5 on Hard) comes back once and costs nothing.' },
  { heading: 'Arrows', body: 'The arrows in the lanes light up when a ball rolls over them and stay on until it is lost. They pay nothing. They show where you have been.' },
  { heading: 'Pushing the machine', body: 'N, or a stroke upwards with a finger, pushes the machine and the ball with it. Three pushes within 4 seconds (five on Easy, one on Hard) and it tilts: the lamps go out and the flippers let every ball by for 5 seconds.' },
  { heading: 'Difficulty', body: 'Easy gives 5 balls and stronger flippers. Hard gives 2 balls, weaker flippers, and tilts at the first push. Custom lets you set the balls, the flippers, the pushes and the points for multiball.' },
]
const CONTROLS = [
  { key: '← →', label: 'Flippers' },
  { key: 'Space', label: 'Hold and let go: launch' },
  { key: 'N', label: 'Push the machine' },
  { key: 'P', label: 'Pause' },
  { key: 'Tap left or right', label: 'Flippers', only: 'touch' },
  { key: 'Hold', label: 'Pull the plunger', only: 'touch' },
  { key: 'Swipe up', label: 'Push the machine', only: 'touch' },
]
const MODES = ['Easy', 'Medium', 'Hard', 'Custom']
const OLD_BEST = 'pinball-best'
const readBest = () => { try { return Number(localStorage.getItem(OLD_BEST)) || 0 } catch { return 0 } }

export default function Pinball() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('pinball'))
  const [custom, setCustom] = useState(() => savedCustom('pinball', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ score: 0, balls: cfg.ballCount, multi: 0, bar: 0 })
  const [best, setBest] = useState(readBest)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef(null)

  const again = () => board.current.begin()
  host.current = { cfg, best, onMode: setStatus, onShow: setUi, onAgain: again }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    board.current.begin()
    return () => board.current.close()
  }, [])
  useEffect(() => {
    if (ui.score <= best) return
    setBest(ui.score)
    try { localStorage.setItem(OLD_BEST, String(ui.score)) } catch { /* private window */ }
  }, [ui.score, best])

  const numbers = useMemo(() => [
    { label: 'Balls', value: ui.balls, Icon: Circle, gold: true, low: ui.balls === 1 },
    { label: 'Multiball', value: `${ui.multi} of ${MULTI}`, bar: ui.bar },
  ], [ui.balls, ui.multi, ui.bar])

  const end = status === 'won' ? {
    title: 'The whole dial is lit',
    text: `You lit it at ${ui.score.toLocaleString()} points. Two more balls are on the table now.`,
    action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: again,
  } : {
    title: 'Last ball gone',
    text: ui.multi
      ? `You had won already. Multiball ${['once', 'twice', 'three times'][ui.multi - 1]}, and ${ui.hits.toLocaleString()} ${ui.hits === 1 ? 'hit' : 'hits'} on the bumpers.`
      : ui.score ? `${ui.short?.toLocaleString()} points short of multiball, with ${ui.hits} ${ui.hits === 1 ? 'hit' : 'hits'} on the bumpers.` : 'No points this time. Pull the plunger further back to reach the bumpers.',
  }

  return (
    <GameShell
      slug="pinball"
      title="Pinball"
      goal="Keep the ball in play until the whole dial is lit."
      hue="#f0a63c"
      category="Physics"
      score={ui.score}
      best={best}
      numbers={numbers}
      status={status}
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
      end={end}
    >
      <div ref={areaRef} className="stage-board touch-none select-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label="Pinball table. The arrow keys move the flippers, hold Space and let go to launch the ball." />
      </div>
      {status === 'ready' && <StartHint tap="Hold, then let go to launch" keys="Hold Space, then let go to launch" />}
    </GameShell>
  )
}

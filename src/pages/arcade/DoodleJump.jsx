// Doodle Jump: a radish that hops out of its bed and up between two bean
// stalks, as high as it gets.
//
//   doodle-jump/rules.js    the game itself, without a picture
//   doodle-jump/board.js    hands, loop, picture and sound around the rules
//   doodle-jump/garden.js   the way up, from the bed to the stars
//   doodle-jump/plants.js   what it lands on, meets and picks up
//   doodle-jump/radish.js   the radish
//
// This file is the frame around it: panel, rules, cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Leaf } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import makeBoard from './doodle-jump/board'
import { PLACES, placeOf } from './doodle-jump/garden'
import { CUSTOM_SCHEMA, DIFFICULTIES, GOAL } from './doodle-jump/rules'

const BEST_KEY = 'arcade.doodle.best'

const RULES = [
  { heading: 'Goal', body: 'Climb up to the stars: with 1,300 points you have won. It goes on after that, for whoever wants more. The radish jumps by itself each time it lands; you steer. Ten pixels of height are one point, a beetle you land on is 20. The round is over when it falls out of the picture or runs into a beetle, and has no maple seed left.' },
  { heading: 'Controls', body: '← and → (or A and D) steer, as long as you hold them. With a finger, hold the left or the right half of the board, or tilt the phone. Who leaves on one side comes back on the other. P pauses, R starts again.' },
  { heading: 'What you land on', body: '• Green leaf: always holds.\n• Blue petal with wings: flies from side to side.\n• Mushroom: throws you much higher.\n• Dandelion down: carries you once, then it is gone.\n• Dry brown leaf: breaks, without a jump.' },
  { heading: 'Beetles', body: 'Land on one from above and it is beaten: 20 points and a jump. From below or from the side it costs a maple seed, and without one the round is over.' },
  { heading: 'Maple seeds in reserve', body: 'The radish starts with two of them, three on Easy and one on Hard. When it falls or runs into a beetle, a seed opens by itself and carries it up for 3 seconds.' },
  { heading: 'What you can pick up', body: '• Firework: straight up for almost 2 seconds.\n• Maple seed: a calmer flight for 3 seconds.\n• Fizzy bottle: the fastest, for 4 seconds.\nThe ring around the radish shows how long it lasts. Beetles cannot stop you meanwhile.' },
  { heading: 'It gets harder', body: 'The higher you are, the further apart the leaves and the more beetles. The next leaf that holds is always within one jump.' },
  { heading: 'Difficulty', body: 'Easy has leaves closer together, fewer beetles, a higher jump and one more seed. Hard has them further apart, more beetles, a lower jump and only one seed. Custom lets you set all of it.' },
]
const CONTROLS = [
  { key: '← →', label: 'Steer' },
  { key: 'Hold a side', label: 'Steer', only: 'touch' },
  { key: 'P', label: 'Pause' },
  { key: 'R', label: 'Restart' },
]

const readBest = () => { try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0 } catch { return 0 } }
const writeBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)) } catch { /* private window */ } }

// One true thing about this climb.
function lastWord({ score, was, beaten, won }) {
  if (won) return score > GOAL ? `All the way from the bed to the stars, and ${(score - GOAL).toLocaleString()} points further.` : 'All the way from the bed to the stars.'
  if (was > score && was - score <= 25) return `${was - score} short of your best.`
  const i = placeOf(score), next = PLACES[i + 1]
  if (next && next.from - score <= 60) return `${next.from - score} more, and you reach ${next.name}.`
  if (i) return `You came as far as ${PLACES[i].name}.`
  if (beaten) return `${beaten === 1 ? 'One beetle' : `${beaten} beetles`} beaten on the way.`
  return `The treetops begin at ${PLACES[1].from}.`
}

export default function DoodleJump() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('doodle-jump'))
  const [custom, setCustom] = useState(() => savedCustom('doodle-jump', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | falling | paused | over
  const [score, setScore] = useState(0)
  const [saves, setSaves] = useState(cfg.saves)
  const [best, setBest] = useState(readBest)
  const [end, setEnd] = useState(null)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null)

  host.current = {
    cfg, best,
    onMode: setStatus,
    onScore: (score, saves) => { setScore(score); setSaves(saves) },
    onEnd: (round) => { setEnd({ ...round, was: best }); if (round.score > best) { setBest(round.score); writeBest(round.score) } },
  }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])
  const again = () => board.current.begin()
  const numbers = useMemo(() => [
    ...(cfg.saves ? [{ label: 'Maple seeds', value: saves, of: cfg.saves, Icon: Leaf }] : []),
    { label: 'The stars', value: score < GOAL ? `${(GOAL - score).toLocaleString()} to go` : 'Reached', bar: score / GOAL },
  ], [score, saves, cfg.saves])

  return (
    <GameShell
      title="Doodle Jump"
      goal="Steer from leaf to leaf, up to the stars. The radish jumps by itself."
      category="Runner"
      hue="#ff7694"
      score={score}
      best={best}
      numbers={numbers}
      status={status === 'falling' ? 'playing' : status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      pauseKey="P"
      onPause={() => board.current.toggle()}
      onRestart={again}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      overlay={status === 'over' && end ? (
        <GameOverlay won={end.won} title={end.won ? 'Among the stars' : end.why === 'bug' ? 'A beetle got you' : 'Back in the bed'} text={lastWord(end)} stats={[['Score', end.score.toLocaleString()], ['Best', best.toLocaleString()]]} action="Play again" onAction={again} />
      ) : null}
    >
      <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label="A radish jumps from leaf to leaf. The left and right arrow keys steer it." />
      {status === 'ready' && <StartHint title="Out of the bed" text="Mushrooms throw you higher, dry leaves break." tap="Hold the left or right side to steer" keys="Press ← or → to start" />}
    </GameShell>
  )
}

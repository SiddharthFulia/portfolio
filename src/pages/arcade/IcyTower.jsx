// Icy Tower: a mountain goat kid kicks its way up a shaft of ice, while the
// lava under it rises.
//
//   icy-tower/rules.js   the game itself, without a picture
//   icy-tower/board.js   hands, loop, picture and sound around the rules
//   icy-tower/shaft.js   the tower: its ice from the foot to the rim, the ledges, the lava
//   icy-tower/kid.js     the goat
//
// This file is the frame around it: panel, rules, cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import makeBoard from './icy-tower/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, GOAL } from './icy-tower/rules'
import { PLACES, placeOf } from './icy-tower/shaft'

const BEST_KEY = 'arcade.icy.best'

const RULES = [
  { heading: 'Goal', body: 'Climb by kicking off the two walls of ice, up to the rim of the tower at floor 180: then you have won. It goes on above it, for whoever wants a higher score. The score is the highest floor you reach, and the round is over when the lava catches you.' },
  { heading: 'Controls', body: '← and → (or A and D) steer, Space, ↑ or W jumps. All of them work for as long as you hold them. With a finger, hold the left or right side to steer, and tap the upper third or flick upwards to jump. P pauses, R starts again.' },
  { heading: 'Off the wall', body: 'Touch a wall while you hold jump, or while you fall, and the goat kicks off to the other side. Change the arrow just after the kick, not before it, or the goat turns back too early. The same wall twice in a row gives only a small hop.' },
  { heading: 'Kicks in a row', body: 'From one wall to the other within 1.3 seconds (1.5 on Easy, 1.2 on Hard) and the row grows: every kick lifts you higher, up to 40% at five in a row. The bells at the top count them, the bar under them is the time you have. Landing on a ledge ends the row, and so does running out of time.' },
  { heading: 'The lava', body: 'It rises slowly at first (30 pixels a second, 20 on Easy, 40 on Hard) and faster with every floor you climb, up to 140 more. A fast climb leaves it behind, but never far.' },
  { heading: 'The way up', body: 'The ice changes as you climb: the crystal hall begins at floor 25, the frozen waterfall at 60, the ice of old at 110, the rim at 180.' },
  { heading: 'Difficulty', body: 'Easy has slow lava, strong kicks, more time between the walls and hooves that reach the wall from further away. Hard has fast lava, weaker kicks, less time and a shorter reach. Custom lets you set all of it.' },
]
const CONTROLS = [
  { key: '← →', label: 'Steer' },
  { key: 'Space / ↑', label: 'Jump, kick off the wall' },
  { key: 'Hold a side', label: 'Steer', only: 'touch' },
  { key: 'Flick up', label: 'Jump', only: 'touch' },
  { key: 'P', label: 'Pause' },
  { key: 'R', label: 'Restart' },
]

const readBest = () => { try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0 } catch { return 0 } }
const writeBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)) } catch { /* private window */ } }

// One true thing about this climb.
function lastWord({ floor, most, was, won }) {
  const up = (n) => (n === 1 ? 'One floor' : `${n} floors`)
  if (won) return floor > GOAL ? `You climbed the whole tower, and ${floor === GOAL + 1 ? 'one floor' : `${floor - GOAL} floors`} on top of it.` : 'You climbed the whole tower.'
  if (was > floor && was - floor <= 8) return `${up(was - floor)} short of your best.`
  const i = placeOf(floor), next = PLACES[i + 1]
  if (next && next.from - floor <= 10) return `${up(next.from - floor)} more, and you reach ${next.name}.`
  if (most >= 5) return `Your longest row: ${most} kicks from wall to wall.`
  if (i) return `You came as far as ${PLACES[i].name}.`
  return 'Kick from wall to wall without a break: each time it lifts you higher.'
}

export default function IcyTower() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('icy-tower'))
  const [custom, setCustom] = useState(() => savedCustom('icy-tower', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | falling | paused | over
  const [floor, setFloor] = useState(0)
  const [best, setBest] = useState(readBest)
  const [end, setEnd] = useState(null)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null)

  host.current = {
    cfg, best,
    onMode: setStatus,
    onScore: setFloor,
    onEnd: (round) => { setEnd({ ...round, was: best }); if (round.floor > best) { setBest(round.floor); writeBest(round.floor) } },
  }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])
  const again = () => board.current.begin()
  const numbers = useMemo(() => [{ label: 'The rim', value: floor < GOAL ? `${GOAL - floor} to go` : 'Reached', bar: floor / GOAL }], [floor])

  return (
    <GameShell
      title="Icy Tower"
      goal="Kick from wall to wall up to the rim, and stay ahead of the lava."
      category="Runner"
      hue="#69bdf0"
      score={floor}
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
        <GameOverlay won={end.won} title={end.won ? 'Up on the rim' : 'Hot hooves'} text={lastWord(end)} stats={[['Floor', end.floor.toLocaleString()], ['Best floor', best.toLocaleString()]]} action="Climb again" onAction={again} />
      ) : null}
    >
      <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label="A goat kid between two walls of ice, lava below. The arrow keys steer it, Space jumps." />
      {status === 'ready' && <StartHint title="From wall to wall" text="Every kick in a row lifts you higher." tap="Hold a side to steer, flick up to jump" keys="Hold Space, and steer with ← and →" />}
    </GameShell>
  )
}

// Frogger: five frogs hop over a road and a river, home into their lotus
// flowers. Every five frogs it is another hour of the day.
//
//   frogger/rules.js     the game itself, without a picture
//   frogger/board.js     hands, loop, picture and sound around the rules
//   frogger/scene.js     wall, river, road and yard, at five hours of the day
//   frogger/traffic.js   what drives, walks, floats and swims
//   frogger/frog.js      the frog
//
// This file is the frame around it: panel, rules, cards.
import { useEffect, useRef, useState } from 'react'
import { Heart } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import makeBoard from './frogger/board'
import { CUSTOM_SCHEMA, DIFFICULTIES } from './frogger/rules'
import { PLACES, placeOf } from './frogger/scene'

const RULES = [
  { heading: 'Goal', body: 'Bring the frog from the yard at the bottom over the road and the river into one of the five arches at the top. With a frog in every arch you have won. Whoever wants to goes on after that: at another hour of the day, and 12% faster each time.' },
  { heading: 'Controls', body: 'The arrow keys or W, A, S and D hop one field; hold a key to hop on and on. With the mouse or a finger, press where the frog should go, or use the arrows under the board on a phone. Space pauses, R starts again.' },
  { heading: 'The road', body: 'Five lanes, one way and the other in turn: elephants and trucks are slow and two fields long, rickshaws, cars and scooters are faster and one field long. The frog may be touched by none of them.' },
  { heading: 'The river', body: 'A frog that waits for its lotus does not want to get wet: it rides on rafts, boats, logs and on the backs of the carps. A carp grows pale with a white ring around it before it dives, so hop on in time. Whoever is carried over the edge falls into the water. The rafts in front of the arches drift to the left, so step on to the right of the arch you want.' },
  { heading: 'Points', body: 'Every new row on the way up brings 10 points, an arch 100 and another 10 for each second left. All five arches bring 1,000 on top.' },
  { heading: 'Time and lives', body: 'The string of marigolds at the top is the time: 60 seconds for each frog (90 on Easy, 40 on Hard), one flower falls after the other, and the last ten seconds are red. It begins with your first hop. You have three frogs to lose, five on Easy.' },
  { heading: 'Difficulty', body: 'Easy slows down the road and the river and gives more time. Hard has a little more on the road, 40% faster, a river 30% faster and less time. Custom lets you set all of it.' },
]
const CONTROLS = [
  { key: '↑ ↓ ← →', label: 'Hop, hold to go on' },
  { key: 'Press', label: 'Hop toward it', only: 'touch' },
  { key: 'Space', label: 'Pause' },
  { key: 'R', label: 'Restart' },
]

// One true thing about this round.
function lastWord({ won, lives, saved, level, homes }) {
  if (won) return `${lives === 1 ? 'And that with your last frog' : `And you have ${lives} frogs left`}. ${PLACES[placeOf(level)].name.replace('the', 'The')} comes next, a little faster.`
  const next = PLACES[placeOf(level + 1)].name
  if (homes >= 3) return `${homes === 4 ? 'One more frog' : 'Two more frogs'}, and ${next} would have come.`
  if (level > 1) return `${saved} frogs are home, and you saw ${PLACES[placeOf(level)].name}.`
  if (saved) return `${saved === 1 ? 'One frog is' : `${saved} frogs are`} home. The faster it goes, the more it is worth.`
  return 'Wait for the gap: only the time is short, not the road.'
}

export default function Frogger() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('frogger'))
  const [custom, setCustom] = useState(() => savedCustom('frogger', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [count, setCount] = useState({ score: 0, level: 1, lives: cfg.lives || 3 })
  const [end, setEnd] = useState(null)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null)

  host.current = { cfg, onMode: setStatus, onScore: (score, level, lives) => setCount({ score, level, lives }), onEnd: setEnd }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])

  return (
    <GameShell
      slug="frogger"
      title="Frogger"
      goal="Bring five frogs home, across the road and the river."
      category="Arcade"
      hue="#ff8dbb"
      score={count.score}
      level={count.level}
      numbers={[{ label: 'Lives', value: count.lives, Icon: Heart }]}
      status={status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onPause={() => board.current.toggle()}
      onRestart={() => board.current.begin()}
      end={end?.won
        ? { title: 'All five are home', text: lastWord(end), action: 'Go on', onAction: () => board.current.goOn(), other: 'New round', onOther: () => board.current.begin() }
        : end ? { title: 'Time for a rest', text: lastWord(end), action: 'Hop again' } : undefined}
      controls={CONTROLS}
      mobile={<TouchPad dirs={['left', 'right', 'up', 'down']} onDir={(dir, down) => board.current.press(dir, down)} />}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
    >
      <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label="A frog in front of a road and a river, five arches with lotus flowers behind them. The arrow keys make it hop." />
      {status === 'ready' && count.level === 1 && <StartHint low title="Home to the lotus" text="Over the road, then from back to back across the river." tap="Tap an arrow, or where it should hop" keys="Press ↑ to hop" />}
    </GameShell>
  )
}

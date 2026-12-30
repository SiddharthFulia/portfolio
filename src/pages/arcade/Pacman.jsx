// Pac-Man: a dust bunny eats the crumbs off the carpet at night, and four
// cleaning robots are after it. Every carpet that is clean leads to another
// room.
//
//   pacman/rules.js      the game itself, without a picture
//   pacman/board.js      hands, loop, picture and sound around the rules
//   pacman/room.js       five rooms, the furniture is the maze
//   pacman/fluff.js      the dust bunny
//   pacman/cleaners.js   the four robots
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
import makeBoard from './pacman/board'
import { CUSTOM_SCHEMA, DIFFICULTIES } from './pacman/rules'
import { ROOMS, placeOf } from './pacman/room'

const RULES = [
  { heading: 'Goal', body: 'Eat every crumb on the carpet and keep away from the four cleaners. With the living room and the kitchen clean you have won. Whoever wants to goes on after that, room after room, and everybody gets a little faster each time.' },
  { heading: 'Controls', body: 'The arrow keys or W, A, S and D choose the next turn; the bunny takes it as soon as there is a way, so press early. With the mouse, press where it should go and hold to lead it. On a phone, swipe anywhere on the picture or use the arrows below it. Space pauses, R starts again.' },
  { heading: 'Batteries', body: 'A battery charges the bunny, and the ring around it shows how long that lasts. As long as it does, the cleaners are pale and slow, and the bunny can catch them: 200, 400, 800 and 1,600 points, one after the other. Each level it lasts half a second less, but never under two seconds.' },
  { heading: 'Crumbs and sweets', body: 'A crumb is worth 10 points, a battery 50. After 70 and after 170 of them something sweet lies below the house of the cleaners for ten seconds: 100 points in the first room, 100 more in each room after it, up to 500.' },
  { heading: 'The four cleaners', body: 'The red one goes straight for the bunny. The violet one heads for the spot four fields ahead of it. The green one comes from the other side of the red one. The yellow one follows, but turns back to its corner once it is close. For the first seven seconds, and for seven more after another twenty, all of them go to their corners. Now and then one takes a wrong turn: about three times in ten on Easy, less often on Hard.' },
  { heading: 'Ways and house', body: 'The hole at the left edge leads to the one at the right, for everybody. A cleaner that was caught rolls home and comes out again at once. Only cleaners fit through the curtain of the house.' },
  { heading: 'Lives and difficulty', body: 'There are four bunnies, three on Hard. A clean room brings one back, 10,000 points bring one more, and there are never more than five. The speed of the cleaners, their wrong turns, how long a battery lasts and how soon the last two leave the house depend on the difficulty. Custom lets you set all four.' },
]
const CONTROLS = [
  { key: '↑ ↓ ← →', label: 'Choose the next turn' },
  { key: 'Swipe', label: 'Choose the next turn', only: 'touch' },
  { key: 'Space', label: 'Pause' },
  { key: 'R', label: 'Restart' },
]
const COLOUR = { rusher: 'red', cutter: 'violet', pincer: 'green', shy: 'yellow' }

// One true thing about this round.
function lastWord({ won, lives, level, left, total, longest, caught, by }) {
  if (won) return `Not a crumb left in two rooms, and ${lives === 1 ? 'one bunny' : `${lives} bunnies`} to go on with. Next comes ${ROOMS[placeOf(level + 1)].name}.`
  if (left <= 20) return `Only ${left} ${left === 1 ? 'crumb was' : 'crumbs were'} left before ${ROOMS[placeOf(level + 1)].name}.`
  if (longest === 4) return 'All four cleaners with one battery: there is no more to get out of it.'
  if (level > 1) return `You came as far as ${ROOMS[placeOf(level)].name}. The ${COLOUR[by]} cleaner was faster.`
  if (caught) return `You caught ${caught === 1 ? 'one cleaner' : `${caught} cleaners`}, and the ${COLOUR[by]} one caught you.`
  return `${total - left} of ${total} crumbs. With a battery in the corner, it is you who does the chasing.`
}

export default function Pacman() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('pacman'))
  const [custom, setCustom] = useState(() => savedCustom('pacman', CUSTOM_SCHEMA))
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
      slug="pacman"
      title="Pac-Man"
      goal="Eat every crumb in two rooms, and keep away from the four cleaners."
      category="Retro"
      hue="#ffd98a"
      score={count.score}
      level={count.level}
      numbers={[{ label: 'Lives', value: count.lives, Icon: Heart }]}
      status={status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onPause={() => board.current.toggle()}
      onRestart={() => board.current.begin()}
      end={end?.won
        ? { title: 'The night is yours', text: lastWord(end), action: 'Go on', onAction: () => board.current.goOn(), other: 'New round', onOther: () => board.current.begin() }
        : end ? { title: 'Into the dustbag', text: lastWord(end), action: 'Once more' } : undefined}
      controls={CONTROLS}
      mobile={<TouchPad dirs={['left', 'right', 'up', 'down']} onDir={(dir, down) => { if (down) board.current.steer(dir) }} />}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
    >
      <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label="A dust bunny on a carpet full of crumbs, between furniture seen from above, and four cleaning robots. The arrow keys choose where it turns next." />
      {status === 'ready' && <StartHint low title="The night of the crumbs" text="Clean the carpet before the cleaners do." tap="Tap an arrow or swipe" keys="Press an arrow key to start" />}
    </GameShell>
  )
}

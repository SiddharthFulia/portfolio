// Defender, after Williams' of 1980: a valley in the far north, people on the
// snow, and landers that come down to carry them off.
//
//   defender/rules.js     the game itself; scripts/test-defender.mjs plays it
//   defender/board.js     hands, picture and sound around the rules
//   defender/north.js     mountains, snow and the aurora over them
//   defender/art.js       the ship, the landers, the mutants, the people
//   defender/frost.js     how things burst here: like glass
//
// This file is the frame around it: panel and cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpDown, Crosshair, Rocket, Snowflake, Users } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './defender/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, GOAL, LIVES, WARPS } from './defender/rules'

const RULES = [
  { heading: 'Goal', body: 'Shoot every lander before it has carried somebody off. Then the next wave comes, with two landers more, and everybody is back on the snow. Clear ten waves and you have won. After that you can go on with the same run, for as long as your ships last.' },
  { heading: 'Controls', body: 'The arrow keys or W A S D fly. Space, Z or Enter shoots, for as long as you hold it. B drops a bomb, H warps. With the mouse the ship flies to the pointer, the left button shoots and the right one drops a bomb. On a phone use the buttons, or drag on the board to fly and shoot. P pauses, R starts again.' },
  { heading: 'People', body: 'A lander takes hold of somebody and climbs. Shoot it and they fall: from high up they do not survive that, unless you fly under them and catch them. That pays 500. An orange sign at the side of the stage shows where somebody is being carried off.' },
  { heading: 'Mutants', body: 'A lander that reaches the top with somebody turns into a mutant. It is fast, comes straight at you and pays 250. A lander pays 150. Both shoot at you, but never from close by.' },
  { heading: 'Strip at the top', body: 'The whole land, which goes round. You are the yellow arrow in the middle, landers are violet, mutants pink, people orange. A white ring means that somebody is in the air.' },
  { heading: 'Bombs', body: 'A bomb breaks everything on the stage and a little beyond. You see at the bottom left how many you have. Each wave you clear gives one more, up to five.' },
  { heading: 'Warps', body: 'The ship is gone at once and comes out anywhere over the land. You have three in a game, and about one in seven ends badly. After a warp it takes a while until the next: the ring at the bottom right shows how long.' },
  { heading: 'Nobody left', body: 'When all the people are lost, six mutants attack, and six more each time you clear them, until the last lander is gone.' },
  { heading: 'Difficulty', body: 'Easy: 6 people, slow landers that seldom shoot, 5 bombs, 5 seconds between warps. Hard: 10 people, fast landers, 1 bomb, 15 seconds. Custom sets all four.' },
]
const CONTROLS = [
  { key: 'Arrows', label: 'Fly' },
  { key: 'Space', label: 'Hold to shoot' },
  { key: 'B', label: 'Bomb' },
  { key: 'H', label: 'Warp' },
  { key: 'P', label: 'Pause' },
]
const KEY = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }

export default function Defender() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('defender'))
  const [custom, setCustom] = useState(() => savedCustom('defender', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ score: 0, lives: LIVES, wave: 1, bombs: cfg.smartBombs, warps: WARPS, people: cfg.humanCount })
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef({})
  const keys = useHeldKeys((key) => board.current?.press(key))

  const again = () => board.current.begin()
  host.current = { cfg, keys, onMode: setStatus, onShow: setUi, onAgain: again }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    return () => board.current.close()
  }, [])

  const { lives, bombs, warps, people } = ui
  const numbers = useMemo(() => [
    { label: 'Ships', value: lives, Icon: Rocket, low: lives === 1 },
    { label: 'People', value: people, Icon: Users, low: people < 3 },
  ], [lives, people]) // bombs and warps stand on the stage
  const last = { shot: 'The last ship was shot down.', lander: 'The last ship flew into a lander.', mutant: 'A mutant got the last ship.', warp: 'The last ship was lost in a warp.' }[ui.why]
  const count = `${ui.caught} ${ui.caught === 1 ? 'person' : 'people'} caught, ${ui.lost} lost.`
  const end = status === 'won' ? {
    title: 'The people are safe',
    text: `Ten waves, and ${lives === 1 ? 'the last ship is still flying' : `${lives} ships left`}. ${count}`,
    action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: again,
  } : { text: `${last} ${ui.wave > GOAL ? 'You had won already. ' : ''}${count}` }
  const hold = (key) => (down) => { keys.current[key] = down; if (down) board.current.press(key) }

  return (
    <GameShell
      slug="defender"
      title="Defender"
      goal="Stop ten waves of landers from carrying the people away."
      category="Retro"
      hue="#7dffc4"
      score={ui.score}
      levelLabel="Wave"
      level={ui.wave > GOAL ? ui.wave : `${ui.wave} of ${GOAL}`}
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
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      end={end}
      mobile={(
        <TouchPad
          dirs={['left', 'right', 'up', 'down']}
          onDir={(dir, down) => hold(KEY[dir])(down)}
          actions={[
            { label: 'Shoot', icon: Crosshair, tone: 'fire', onHold: hold(' ') },
            { label: 'Bomb', icon: Snowflake, tone: 'rare', onHold: hold('b') },
            { label: 'Warp', icon: ArrowUpDown, onHold: hold('h') },
          ]}
        />
      )}
    >
      <div ref={areaRef} className="stage-board touch-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Wave ${ui.wave}, ${bombs} bombs, ${warps} warps. The arrow keys fly the ship, Space shoots, B drops a bomb, H warps.`} />
      </div>
      {status === 'ready' && <StartHint low tap="Tap to start, drag to fly" keys="Space or a click starts. Hold to shoot" />}
    </GameShell>
  )
}

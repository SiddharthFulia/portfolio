// Space Invaders, after Taito's of 1978: five rows march down on an outpost in
// the desert, faster the fewer they are.
//
//   space-invaders/rules.js    the game itself; scripts/test-space-invaders.mjs plays it
//   space-invaders/board.js    hands, picture and sound around the rules
//   space-invaders/art.js      invaders, cannon, saucer, bunkers
//   space-invaders/rubble.js   what falls apart
//   space-invaders/desert.js   the land at dusk, at night, in the morning
//
// This file is the frame around it: panel and cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Crosshair, Heart } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './space-invaders/board'
import { ALL, CUSTOM_SCHEMA, DIFFICULTIES, GOAL } from './space-invaders/rules'

const RULES = [
  { heading: 'Goal', body: 'Shoot all 55 invaders before one of them reaches the ground. Then the next wave comes. Clear three waves and you have won. After that you can go on with the same run, for as long as your cannons last.' },
  { heading: 'Controls', body: '← → or A and D drive left and right. Space, ↑, W, Z or Enter shoots, for as long as you hold it, also while you drive. The mouse works too: the cannon follows it and shoots while a button is down. On a phone use the buttons, or drag on the board. P pauses, R starts again.' },
  { heading: 'Your shots', body: 'Only two of them are in the air at once. Whoever misses waits longer for the next one.' },
  { heading: 'Points', body: 'Blue pays 30, green 20, violet 10. The saucer pays 50, 100, 150 or 300, and nobody knows which before.' },
  { heading: 'The march', body: 'All of them walk to the side, and one step down at the edge. The fewer are left, the faster they walk. With red eyes they are close to the ground, or the last five.' },
  { heading: 'Bombs', body: 'The lowest of a column drops them. From wave 3 some are violet: those follow the cannon. From right above you none is dropped.' },
  { heading: 'Bunkers', body: 'Four roofs of stone stop bombs, but also your own shots. Every hit breaks something out of them. A new wave brings new ones.' },
  { heading: 'Lives', body: 'You have 3 cannons, on Easy 4. For a second and a half after a loss nothing can hurt the next one: that is the dome over it.' },
  { heading: 'Difficulty', body: 'Easy: a slow march, few bombs, strong bunkers. Hard: a fast march, almost twice the bombs, weak bunkers, but the saucer comes more often. Custom sets the march, the bombs, the saucer and the bunkers.' },
]
const CONTROLS = [
  { key: '← →', label: 'Move' },
  { key: 'Space', label: 'Hold to shoot' },
  { key: 'Drag', label: 'Steer and shoot', only: 'touch' },
  { key: 'P', label: 'Pause' },
]

export default function SpaceInvaders() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('space-invaders'))
  const [custom, setCustom] = useState(() => savedCustom('space-invaders', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ score: 0, lives: cfg.lives || 3, wave: 1 })
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef({})
  const keys = useHeldKeys((key) => board.current?.press(key))

  const again = () => board.current.begin()
  host.current = { cfg, keys, onMode: setStatus, onShow: setUi, onAgain: again }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    return () => board.current.close()
  }, [])

  const numbers = useMemo(() => [{ label: 'Lives', value: ui.lives, Icon: Heart, low: ui.lives === 1 }], [ui.lives])
  const still = `${ui.left <= 12 ? `only ${ui.left}` : ui.left} of ${ALL} left`
  const shots = `${ui.hits} of ${ui.fired === 1 ? '1 shot' : `${ui.fired} shots`} hit.`
  const end = status === 'won' ? {
    title: 'You held the ground',
    text: `Three waves cleared, with ${ui.lives === 1 ? 'the last cannon' : `${ui.lives} cannons left`}. ${shots}`,
    action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: again,
  } : {
    text: ui.landed
      ? `They reached the ground in wave ${ui.wave}, with ${still}.`
      : ui.fired ? `Wave ${ui.wave}, ${still}. ${ui.wave > GOAL ? 'You had won already. ' : ''}${shots}` : 'Not one shot. Hold Space, or the button on a phone, to shoot.',
  }
  const hold = (key) => (down) => { keys.current[key] = down; if (down) board.current.press(key) }

  return (
    <GameShell
      slug="space-invaders"
      title="Space Invaders"
      goal="Shoot three waves of aliens before they reach the ground."
      category="Arcade"
      hue="#ff9a4d"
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
        <TouchPad dirs={['left', 'right']} onDir={(dir, down) => hold(dir === 'left' ? 'ArrowLeft' : 'ArrowRight')(down)} actions={[{ label: 'Shoot', icon: Crosshair, tone: 'fire', onHold: hold(' ') }]} />
      )}
    >
      <div ref={areaRef} className="stage-board touch-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Wave ${ui.wave}. The arrow keys drive the cannon, Space shoots.`} />
      </div>
      {status === 'ready' && <StartHint low tap="Tap to start, drag to drive" keys="Space or a click starts. Hold to shoot" />}
    </GameShell>
  )
}

// Tempest, after Atari's of 1981: a claw on the rim of a glass tube, and what
// climbs up from its hot far end. All of it is lines of light.
//
//   tempest/rules.js      the game itself; scripts/test-tempest.mjs plays it
//   tempest/board.js      hands, picture and sound around the rules
//   tempest/tube.js       the tubes, one shape for each level
//   tempest/art.js        the figures, as lists of lines
//   tempest/shatter.js    how a figure falls apart into its lines
//
// This file is the frame around it: panel and cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Crosshair, Heart, Zap } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './tempest/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, GOAL, LIVES } from './tempest/rules'

const RULES = [
  { heading: 'Goal', body: 'Shoot what climbs up the tube before it reaches the rim. In level 1 that is 15 of them, later more. Every level is a tube of another shape. Clear twelve and you have won. After that you can go on with the same run, for as long as your claws last.' },
  { heading: 'Controls', body: '← → or A and D slide the claw around the rim. Space, ↑, W or Enter shoots down its lane, for as long as you hold it. Z or Shift zaps. With the mouse the claw slides to the lane you point at, the left button shoots and the right one zaps. On a phone use the buttons, or drag on the board to aim and shoot. P pauses, R starts again.' },
  { heading: 'Flippers', body: 'Pink. They flip from lane to lane while they climb. One that reaches the rim where your claw is takes it along, anywhere else it is gone. They pay 150.' },
  { heading: 'Tankers', body: 'Golden, from level 2. Shot or at the rim, one turns into two flippers. They pay 100.' },
  { heading: 'Spikers', body: 'Green, from level 3. They pay 50 and leave a spike behind that keeps growing and stops your shots. Shoot it shorter, each hit pays 5: when it turns orange it is almost at the rim, and there it breaks your claw.' },
  { heading: 'Fuseballs', body: 'All colours, from level 4. They climb in jerks, jump between lanes and pay 250.' },
  { heading: 'Zaps', body: 'A zap hits everything in the tube but the spikes, for 100 each. What it hits does not count for the level. You see your zaps at the bottom left, and get one more with every level.' },
  { heading: 'Claws', body: 'You have three, and one more at 20,000 points.' },
  { heading: 'Difficulty', body: 'Easy: slow enemies, a wide shot that is easier to hit with, 3 zaps. Hard: fast enemies and a narrow shot. Custom sets all four.' },
]
const CONTROLS = [
  { key: '← →', label: 'Slide' },
  { key: 'Space', label: 'Hold to shoot' },
  { key: 'Z', label: 'Zap' },
  { key: 'P', label: 'Pause' },
]

export default function Tempest() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('tempest'))
  const [custom, setCustom] = useState(() => savedCustom('tempest', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ score: 0, lives: LIVES, level: 1, zaps: cfg.superzaps, toGo: 15 })
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef({})
  const keys = useHeldKeys((key) => board.current?.press(key))

  const again = () => board.current.begin()
  host.current = { cfg, keys, onMode: setStatus, onShow: setUi, onAgain: again }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    return () => board.current.close()
  }, [])

  const { lives, zaps, toGo } = ui
  const numbers = useMemo(() => [ // the zaps stand on the stage
    { label: 'Claws', value: lives, Icon: Heart, low: lives === 1 },
    { label: 'Still to hit', value: toGo },
  ], [lives, toGo])
  const last = { flipper: 'A flipper took the last claw.', fuseball: 'A fuseball burnt the last claw.', spike: 'A spike broke the last claw.' }[ui.why]
  const count = `${ui.hits} hit with ${ui.fired} shots.`
  const end = status === 'won' ? {
    title: 'The tubes are clear',
    text: `Twelve levels, and ${lives === 1 ? 'the last claw is still there' : `${lives} claws left`}. ${count}`,
    action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: again,
  } : { text: `${last} ${ui.level > GOAL ? 'You had won already. ' : ''}${count}` }
  const hold = (key) => (down) => { keys.current[key] = down; if (down) board.current.press(key) }

  return (
    <GameShell
      slug="tempest"
      title="Tempest"
      goal="Shoot what climbs up the tube, twelve levels long."
      category="Retro"
      hue="#6aa6ff"
      score={ui.score}
      level={ui.level > GOAL ? ui.level : `${ui.level} of ${GOAL}`}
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
          dirs={['left', 'right']}
          onDir={(dir, down) => hold(dir === 'left' ? 'ArrowLeft' : 'ArrowRight')(down)}
          actions={[
            { label: 'Shoot', icon: Crosshair, tone: 'fire', onHold: hold(' ') },
            { label: 'Zap', icon: Zap, tone: 'rare', onHold: hold('z') },
          ]}
        />
      )}
    >
      <div ref={areaRef} className="stage-board touch-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Level ${ui.level}, ${toGo} still to hit, ${zaps} zaps. The arrow keys slide the claw, Space shoots, Z zaps.`} />
      </div>
      {status === 'ready' && <StartHint low tap="Tap to start, drag to aim" keys="Space or a click starts. Hold to shoot" />}
    </GameShell>
  )
}

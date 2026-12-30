// Galaga, after Namco's of 1981: the hive comes through two rifts, takes its
// places and dives.
//
//   galaga/rules.js     the game itself; scripts/test-galaga.mjs plays it
//   galaga/board.js     hands, picture and sound around the rules
//   galaga/art.js       the hive, the ships, what they shoot
//   galaga/burst.js     how an insect ends
//   galaga/sky.js       nebula, stars, home and the rifts
//
// This file is the frame around it: panel and cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Crosshair, Rocket } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './galaga/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, GOAL, LIVES } from './galaga/rules'

const RULES = [
  { heading: 'Goal', body: `Shoot down the whole hive: two bosses, twenty moths and twenty bees in each stage. Clear ${GOAL} stages and you have won. After that you can go on with the same run, for as long as your ships last. You start with three, and for a second nothing can hurt a new one: that is the ring of light around it.` },
  { heading: 'Controls', body: '← → or A and D fly left and right. Space, ↑ or W shoots, for as long as you hold it, also while you fly. The mouse works too: the ship follows it and shoots while a button is down. On a phone use the buttons, or drag on the board. P pauses, R starts again.' },
  { heading: 'The hive', body: 'It comes through the rifts left and right and takes its places. A bee or a moth pays 50 points in its place and 100 while it dives. A boss takes two hits, turns blue after the first, and pays 150 or 400.' },
  { heading: 'Dives', body: 'From its place an insect dives at you in a loop and shoots much more often on the way. Sometimes a neighbour comes along. The later the stage, the more of them dive and shoot. None of them shoots from right above you.' },
  { heading: 'Tractor beam', body: 'A boss right above you may open a beam of light. Whoever is caught in it loses the ship, and the boss carries it along, with a golden ring around it. Shoot that boss to win the ship back: for 20 seconds it flies beside you and you shoot twice.' },
  { heading: 'Challenging stages', body: 'Every few stages (3, 4 or 8, by difficulty) the hive neither dives nor shoots. Every hit pays double, and all of them together 10,000 on top.' },
  { heading: 'Difficulty', body: 'Easy: few dives, rare beams, a challenging stage every 3. Hard: many dives, frequent beams, a challenging stage every 8, and in late stages they shoot a lot more. Custom sets how often they dive, how often a beam opens, how often a challenging stage comes and how often a neighbour joins a dive.' },
]
const CONTROLS = [
  { key: '← →', label: 'Move' },
  { key: 'Space', label: 'Hold to shoot' },
  { key: 'Drag', label: 'Steer and shoot', only: 'touch' },
  { key: 'P', label: 'Pause' },
]
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

export default function Galaga() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('galaga'))
  const [custom, setCustom] = useState(() => savedCustom('galaga', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ score: 0, lives: LIVES, stage: 1 })
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef({})
  const keys = useHeldKeys((key) => board.current?.press(key))

  const again = () => board.current.begin()
  host.current = { cfg, keys, onMode: setStatus, onShow: setUi, onAgain: again }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    return () => board.current.close()
  }, [])

  const numbers = useMemo(() => [{ label: 'Ships', value: ui.lives, Icon: Rocket, low: ui.lives === 1 }], [ui.lives])
  const shots = `${ui.hits} of ${count(ui.fired, 'shot', 'shots')} hit.`
  const end = status === 'won' ? {
    title: 'The hive is beaten',
    text: `${GOAL} stages cleared, with ${count(ui.lives, 'ship', 'ships')} left. ${shots}`,
    action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: again,
  } : {
    text: ui.fired
      ? `${ui.stage > GOAL ? 'You had won already. ' : ''}${ui.left <= 12 ? `Only ${ui.left} of 42 left in stage ${ui.stage}` : `Stage ${ui.stage}, ${ui.left} of 42 still there`}. ${shots}`
      : 'Not one shot. Hold Space, or the button on a phone, to shoot.',
  }
  const hold = (key) => (down) => { keys.current[key] = down; if (down) board.current.press(key) }

  return (
    <GameShell
      slug="galaga"
      title="Galaga"
      goal={`Shoot down the whole hive, ${GOAL} stages long.`}
      category="Retro"
      hue="#57b6ff"
      score={ui.score}
      levelLabel="Stage"
      level={ui.stage > GOAL ? ui.stage : `${ui.stage} of ${GOAL}`}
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
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Stage ${ui.stage}. The arrow keys fly the ship, Space shoots.`} />
      </div>
      {status === 'ready' && <StartHint low tap="Tap to start, drag to fly" keys="Space or a click starts. Hold to shoot" />}
    </GameShell>
  )
}

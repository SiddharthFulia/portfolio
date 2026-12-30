// Asteroids, after Atari's of 1979: a small ship among the stones of a broken
// moon, in a field without edges.
//
//   asteroids/rules.js     the game itself; scripts/test-asteroids.mjs plays it
//   asteroids/board.js     hands, picture and sound around the rules
//   asteroids/stone.js     stones with a relief, lit by one sun
//   asteroids/belt.js      the sun, the dust and what is left of the moon
//   asteroids/art.js       the ship, the raider, what they shoot
//   asteroids/debris.js    how a stone crumbles
//
// This file is the frame around it: panel and cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Crosshair, Rocket, Sparkles } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './asteroids/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, GOAL, LIVES } from './asteroids/rules'

const RULES = [
  { heading: 'Goal', body: 'Break every rock, and touch none. Then the next wave comes, with one rock more. Clear ten waves and you have won. After that you can go on with the same run, for as long as your ships last.' },
  { heading: 'Controls', body: '← → or A and D turn the ship, ↑ or W gives thrust. Space, Z or Enter shoots, for as long as you hold it. X or Shift jumps. With the mouse the ship turns to the pointer, the left button shoots and the right one gives thrust. On a phone use the buttons, or drag on the board to aim and shoot. P pauses, R starts again.' },
  { heading: 'Flying', body: 'Nothing slows you down out here: whoever wants to stop turns round and gives thrust. What leaves the field on one side comes back on the other. In the shade beyond the edge you see what waits there.' },
  { heading: 'Rocks', body: 'A large rock pays 20 and breaks into two of middle size, those pay 50 and break into two small ones, and a small one pays 100.' },
  { heading: 'Jump', body: 'The ship is gone at once and comes out anywhere in the field. One jump in ten ends badly. The violet ring around the ship shows how soon it can jump again: after two seconds.' },
  { heading: 'Raider', body: 'Now and then one crosses the field and shoots at you, but never from close by. It pays 200. From wave 3, or 6,000 points, a small one with a golden ring comes instead: it aims well and pays 1,000.' },
  { heading: 'Ships', body: 'You have three. A new one starts in the middle, and for two seconds nothing can hurt it: that is the ring of light around it.' },
  { heading: 'Difficulty', body: 'Easy: 3 slow rocks, weaker thrust, a raider every 30 seconds. Hard: 6 fast rocks, more thrust, a raider every 12 seconds. Custom sets all four.' },
]
const CONTROLS = [
  { key: '← →', label: 'Turn' },
  { key: '↑', label: 'Thrust' },
  { key: 'Space', label: 'Hold to shoot' },
  { key: 'X', label: 'Jump' },
  { key: 'P', label: 'Pause' },
]

export default function Asteroids() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('asteroids'))
  const [custom, setCustom] = useState(() => savedCustom('asteroids', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ score: 0, lives: LIVES, wave: 1 })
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
  const last = { rock: 'The last ship hit a rock.', saucer: 'The raider got the last ship.', jump: 'The last ship was lost in a jump.' }[ui.why]
  const count = `${ui.cracked === 1 ? '1 rock' : `${ui.cracked} rocks`} broken, ${ui.hits} of ${ui.fired} shots hit.`
  const end = status === 'won' ? {
    title: 'The field is clear',
    text: `Ten waves, and ${ui.lives === 1 ? 'the last ship is still flying' : `${ui.lives} ships left`}. ${count}`,
    action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: again,
  } : { text: `${last} ${ui.wave > GOAL ? 'You had won already. ' : ''}${count}` }
  const hold = (key) => (down) => { keys.current[key] = down; if (down) board.current.press(key) }

  return (
    <GameShell
      slug="asteroids"
      title="Asteroids"
      goal="Break every rock in ten waves, and touch none."
      category="Arcade"
      hue="#ffd99a"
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
          dirs={['left', 'right']}
          onDir={(dir, down) => hold(dir === 'left' ? 'ArrowLeft' : 'ArrowRight')(down)}
          actions={[
            { label: 'Shoot', icon: Crosshair, tone: 'fire', onHold: hold(' ') },
            { label: 'Thrust', icon: Rocket, onHold: hold('ArrowUp') },
            { label: 'Jump', icon: Sparkles, tone: 'rare', onHold: hold('x') },
          ]}
        />
      )}
    >
      <div ref={areaRef} className="stage-board touch-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Wave ${ui.wave}. The arrow keys turn the ship and give thrust, Space shoots, X jumps.`} />
      </div>
      {status === 'ready' && <StartHint low tap="Tap to start, drag to aim" keys="Space or a click starts. Hold to shoot" />}
    </GameShell>
  )
}

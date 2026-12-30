// Centipede, after Atari's of 1980: the floor of a wood on a summer day, a
// beetle with a horn that shoots, and what comes crawling between the mushrooms.
//
//   centipede/rules.js     the game itself; scripts/test-centipede.mjs plays it
//   centipede/board.js     hands, picture and sound around the rules
//   centipede/floor.js     moss, path, birches, ferns and the light on them
//   centipede/art.js       the centipede, the beetle, the mushrooms, the visitors
//   centipede/splat.js     stains, pieces of shell, spores
//
// This file is the frame around it: panel and cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Bug, Crosshair } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './centipede/board'
import { CUSTOM_SCHEMA, DIFFICULTIES, GOAL, LIVES } from './centipede/rules'

const RULES = [
  { heading: 'Goal', body: 'Shoot every part of the centipede before it touches you. Then the next one comes: longer, up to four parts, and faster every second wave. Shoot ten of them and you have won. After that you can go on with the same run, for as long as your beetles last.' },
  { heading: 'Controls', body: 'The arrow keys or W A S D move the beetle on the sandy path. Space, Z or Enter shoots, for as long as you hold it. With the mouse the beetle walks to the pointer and the button shoots. On a phone use the buttons, or drag on the board: the beetle walks a little above your finger and shoots. P pauses, R starts again.' },
  { heading: 'Centipede', body: 'The head pays 100, every other part 10. A part you hit turns into a mushroom. Hit in the middle, the centipede falls in two, and the rear half grows a head of its own.' },
  { heading: 'Mushrooms', body: 'Where a mushroom or a birch is in its way, the centipede goes one row down and turns round. A mushroom takes four shots and pays 1.' },
  { heading: 'Spider', body: 'It scurries over your path and eats mushrooms. It always comes from the side that is further away from you. It pays 300, 600 from close by and 900 from right in front of it.' },
  { heading: 'Flea', body: 'When fewer than 25 healthy mushrooms are left, a flea falls straight down and leaves new ones behind. It takes two shots and pays 200.' },
  { heading: 'Scorpion', body: 'It crosses the wood and poisons the mushrooms it touches: they turn violet. A centipede that meets one comes straight down to you. The scorpion pays 1,000.' },
  { heading: 'Beetles', body: 'You have three, and one more at 12,000 points. A new one starts in the middle, and for a second and a half nothing can hurt it: that is the ring of light around it.' },
  { heading: 'Difficulty', body: 'Easy: 8 parts, slow, few spiders. Hard: 14 parts, fast, many spiders, and more mushrooms grow back between the waves. Custom sets all four.' },
]
const CONTROLS = [
  { key: 'Arrows', label: 'Move' },
  { key: 'Space', label: 'Hold to shoot' },
  { key: 'P', label: 'Pause' },
]
const KEY = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }

export default function Centipede() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('centipede'))
  const [custom, setCustom] = useState(() => savedCustom('centipede', CUSTOM_SCHEMA))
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

  const numbers = useMemo(() => [{ label: 'Beetles', value: ui.lives, Icon: Bug, low: ui.lives === 1 }], [ui.lives])
  const last = { centipede: 'The centipede got the last beetle.', spider: 'The spider got the last beetle.', flea: 'A flea fell on the last beetle.' }[ui.why]
  const count = `${ui.shot} ${ui.shot === 1 ? 'part' : 'parts'} of centipedes shot with ${ui.fired} shots.`
  const end = status === 'won' ? {
    title: 'The wood is quiet',
    text: `Ten centipedes, and ${ui.lives === 1 ? 'the last beetle is still there' : `${ui.lives} beetles left`}. ${count}`,
    action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: again,
  } : { text: `${last} ${ui.wave > GOAL ? 'You had won already. ' : ''}${count}` }
  const hold = (key) => (down) => { keys.current[key] = down; if (down) board.current.press(key) }

  return (
    <GameShell
      slug="centipede"
      title="Centipede"
      goal="Shoot ten centipedes, part by part, before one reaches you."
      category="Retro"
      hue="#a8d95a"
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
          actions={[{ label: 'Shoot', icon: Crosshair, tone: 'fire', onHold: hold(' ') }]}
        />
      )}
    >
      <div ref={areaRef} className="stage-board touch-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Wave ${ui.wave}. The arrow keys move the beetle on its path, Space shoots.`} />
      </div>
      {status === 'ready' && <StartHint tap="Tap to start, drag to move" keys="Space or a click starts. Hold to shoot" />}
    </GameShell>
  )
}

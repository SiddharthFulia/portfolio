// Missile Command, after Atari's of 1980: six towns on a bay at night, missiles
// out of the clouds, and three silos to send fire up to meet them.
//
//   missile/rules.js      the game itself; scripts/test-missile-command.mjs plays it
//   missile/board.js      hands, picture and sound around the rules
//   missile/bay.js        sky, clouds, far shore, quay and water
//   missile/art.js        the towns, the silos and what flies
//   missile/fire.js       balls of fire, smoke and flames
//
// This file is the frame around it: panel and cards.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Building2 } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useHeldKeys from '../../components/arcade/useHeldKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './missile/board'
import { CITIES, CUSTOM_SCHEMA, DIFFICULTIES, GOAL } from './missile/rules'

const RULES = [
  { heading: 'Goal', body: 'Missiles fall on six cities. Send up shots that burst into a ball of fire, and catch them in it. If one city still stands after eight waves, you have won. After that you can go on with the same run, until the last city falls. A lost city does not come back.' },
  { heading: 'Controls', body: 'Aim with the mouse and click, or tap on the spot: the nearest silo that has shots left sends one there. With the keys, aim with the arrows and shoot with Space or Enter. Hold on and it goes on shooting. Q, A and E shoot from the left, the middle and the right silo. P pauses, R starts again.' },
  { heading: 'Fire', body: 'The dashed circle is as large as the fire will be. A shot takes a moment to get there, so aim ahead of a missile. One fire can catch several.' },
  { heading: 'Silos', body: 'The number below a silo is the shots it has left. Medium and Hard give 10 to each for a wave, Easy 15. A silo that is hit is lost until the next wave, when all are full again.' },
  { heading: 'Missiles', body: 'Red ones fly straight and pay 25. Golden ones, from wave 2, split into three on the way. Pink ones, from wave 3, dodge your fire and pay 50.' },
  { heading: 'End of a wave', body: 'Each city that stands pays 100, each shot that is left 5.' },
  { heading: 'Difficulty', body: 'Easy: half as many missiles. Hard: a few more, and many of them split or dodge. Custom sets all four.' },
]
const CONTROLS = [
  { key: 'Mouse', label: 'Aim' },
  { key: '← ↑ ↓ →', label: 'Aim with keys' },
  { key: 'Click, Space', label: 'Hold to shoot' },
  { key: 'Q A E', label: 'Left, middle, right silo' },
  { key: 'P', label: 'Pause' },
]

export default function MissileCommand() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('missile-command'))
  const [custom, setCustom] = useState(() => savedCustom('missile-command', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ score: 0, level: 1, cities: CITIES.length, toCome: 11 })
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef({})
  const keys = useHeldKeys((key) => board.current?.press(key))

  const again = () => board.current.begin()
  host.current = { cfg, keys, onMode: setStatus, onShow: setUi, onAgain: again }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    return () => board.current.close()
  }, [])

  const { cities, toCome } = ui
  const numbers = useMemo(() => [ // the shots stand below the silos
    { label: 'Cities', value: cities, Icon: Building2, low: cities === 1 },
    { label: 'Still to come', value: toCome },
  ], [cities, toCome])
  const count = `${ui.hits} ${ui.hits === 1 ? 'missile' : 'missiles'} brought down with ${ui.fired} ${ui.fired === 1 ? 'shot' : 'shots'}.`
  const end = status === 'won' ? {
    title: cities === 1 ? 'A city stands' : 'The cities stand',
    text: `Eight waves, and ${cities === 1 ? 'one city is' : `${cities} cities are`} still there. ${count}`,
    action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: again,
  } : { text: `The last city fell in wave ${ui.level}. ${ui.level > GOAL ? 'You had won already. ' : ''}${count}` }

  return (
    <GameShell
      slug="missile-command"
      title="Missile Command"
      goal="Shoot down the missiles. One city has to stand after eight waves."
      category="Arcade"
      hue="#5fd8c4"
      score={ui.score}
      level={ui.level > GOAL ? ui.level : `${ui.level} of ${GOAL}`}
      levelLabel="Wave"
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
    >
      <div ref={areaRef} className={`stage-board touch-none ${status === 'ready' || status === 'playing' ? 'cursor-none' : ''}`}>
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Wave ${ui.level}, ${cities} cities stand, ${toCome} missiles still to come. The arrow keys aim, Space shoots.`} />
      </div>
      {status === 'ready' && <StartHint tap="Tap where the fire should go" keys="Click where the fire should go, or aim with the arrows and hold Space" />}
    </GameShell>
  )
}

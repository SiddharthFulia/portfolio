// Bullet Hell: a paper plane over a painted scroll, on a desk by lamplight.
// Large folded figures throw ink at it, each wave another one over another
// landscape. The plane shoots by itself, all the time. Five figures down is the
// win; after it the flight may go on without an end.
//
//   bullet-hell/rules.js     what flies, hits and grazes; scripts/test-bullets.mjs plays it
//   bullet-hell/board.js     hands, loop, picture and sound around the rules
//   bullet-hell/scroll.js    the five landscapes and the desk
//   bullet-hell/figures.js   everything folded: plane and figures
//   bullet-hell/ink.js       drops, brush stroke, blots
//
// This file is the frame around it: panel, rules, the card at the end.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Droplets, ScanEye, Send } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import makeBoard from './bullet-hell/board'
import { figureOf } from './bullet-hell/figures'
import { CUSTOM_SCHEMA, DIFFICULTIES, GOAL, HOME, planesOf } from './bullet-hell/rules'
import { PLACES } from './bullet-hell/scroll'

const RULES = [
  { heading: 'Goal', body: 'Stay out of the ink and bring the paper figure down, then the scroll runs on to the next landscape. With the fifth figure down you have won, and each plane that comes home pays 1,000. After that you may fly on without an end: the ink comes faster with every figure.' },
  { heading: 'Your plane', body: 'It shoots all the time, you only steer. Only the red dot in its middle can be hit, ink may cross the wings. After a hit the air is clear and nothing can touch you for two to three seconds, as long as the ring round the plane lasts.' },
  { heading: 'Steering', body: 'Arrow keys or WASD. With the mouse the plane flies to the pointer. On a phone drag anywhere: the plane moves the way your finger moves, so the finger never covers it.' },
  { heading: 'Focus', body: 'Hold Shift or C, the right mouse button, or the Focus button. The plane flies at less than half its speed, for narrow gaps, and goes on shooting.' },
  { heading: 'Clear water', body: 'Now and then a large clear drop falls. Fly into it: it washes all ink out of the air, and nothing can hit you for a second and a half.' },
  { heading: 'Splash', body: 'X, a click, or the Splash button. The same water whenever you need it, and it hurts the figure too. You have only a few.' },
  { heading: 'Four kinds of ink', body: '• Round violet drops turn out of the figure in arms.\n• Green rings swing from side to side.\n• Red tears fly to where you are. Dotted red lines show their way before they are thrown.\n• The broad brush paints a black lane down the paper. Dashed lines show where, more than a second before it falls.' },
  { heading: 'Points', body: 'A hit on the figure pays 5, bringing it down 3,000. Ink that passes close by without a hit pays 2, once for each drop. Easy doubles that, Hard halves it.' },
  { heading: 'Difficulty', body: 'Easy is slow with wide gaps, has no brush, five planes and five splashes. Medium is faster, with the brush, four planes and three splashes. Hard throws the most and leaves you three planes and two splashes. Each figure you bring down gives one lost plane back. Custom sets all of it.' },
]
const CONTROLS = [
  { key: '← ↑ → ↓', label: 'Fly', touch: 'Drag' },
  { key: 'Shift', label: 'Focus: slow and exact' },
  { key: 'X', label: 'Splash' },
  { key: 'P', label: 'Pause' },
]
const MODES = ['Easy', 'Medium', 'Hard', 'Custom']
const OLD_BEST = 'sid-arcade-bullethell-best'
const drops = (n) => `${n.toLocaleString()} ${n === 1 ? 'drop' : 'drops'} passed close by.`
const readBest = () => { try { return Number(localStorage.getItem(OLD_BEST)) || 0 } catch { return 0 } }

export default function BulletHell() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('bullet-hell'))
  const [custom, setCustom] = useState(() => savedCustom('bullet-hell', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ score: 0, wave: 1, lives: planesOf(cfg), bombs: cfg.bombCount, graze: 0, far: false })
  const [best, setBest] = useState(readBest)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef(null)

  const again = () => board.current.begin()
  host.current = { cfg, onMode: setStatus, onShow: setUi, onAgain: again }
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    board.current.begin()
    return () => board.current.close()
  }, [])
  useEffect(() => {
    if (ui.score <= best) return
    setBest(ui.score)
    try { localStorage.setItem(OLD_BEST, String(ui.score)) } catch { /* private window */ }
  }, [ui.score, best])

  const planes = planesOf(cfg), name = figureOf(ui.wave).name, place = PLACES[(ui.wave - 1) % PLACES.length]
  const numbers = useMemo(() => [
    { label: 'Planes', value: planes > 5 ? String(ui.lives) : ui.lives, of: planes, Icon: Send, low: ui.lives === 1 },
    { label: 'Splashes', value: cfg.bombCount > 3 ? String(ui.bombs) : ui.bombs, of: cfg.bombCount || undefined, Icon: Droplets, gold: true },
    { label: 'Grazed', value: ui.graze },
  ], [ui.lives, ui.bombs, ui.graze, cfg.bombCount, planes])

  const down = ui.wave - 1
  const end = status === 'won' ? {
    title: 'All five down',
    text: `${ui.lives === planes ? 'Every plane' : `${ui.lives} of ${planes} planes`} came home, that pays ${(ui.lives * HOME).toLocaleString()} points. Fly on if you like: the scroll has no end, and the ink comes faster.`,
    action: 'Fly on',
    onAction: () => board.current.onward(),
    other: 'Start again',
    onOther: again,
  } : {
    title: ui.far ? 'A long flight' : 'Soaked through',
    text: down
      ? `${down === 1 ? 'One figure' : `${down} figures`} down, then ${name.toLowerCase()} got your last plane. ${drops(ui.graze)}`
      : `The crane got your last plane. ${ui.graze ? drops(ui.graze) : 'Stay low and keep the red dot out of the ink.'}`,
  }

  return (
    <GameShell
      slug="bullet-hell"
      title="Bullet Hell"
      goal="Dodge the ink, bring down five paper figures."
      heading={ui.far ? `Wave ${ui.wave}` : `Wave ${ui.wave} of ${GOAL}`}
      name={name}
      hue={place.hue}
      category="Reflex"
      score={ui.score}
      best={best}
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
      difficultyModes={MODES}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      end={end}
      mobile={(
        // No arrows here, the finger steers: the two buttons take the whole row.
        <div className="contents [&_.touch-dirs]:hidden [&_.touch-pad]:grid-cols-1">
          <TouchPad
            actions={[
              { label: 'Focus', icon: ScanEye, onHold: (on) => board.current.focus(on) },
              { label: 'Splash', icon: Droplets, tone: 'rare', onPress: () => board.current.splash() },
            ]}
          />
        </div>
      )}
    >
      <div ref={areaRef} className="stage-board touch-none select-none">
        <canvas ref={canvasRef} data-scenery style={{ ...fillStage, cursor: status === 'playing' ? 'crosshair' : undefined }} role="img" aria-label={`Wave ${ui.wave}, ${name.toLowerCase()}. The plane shoots by itself. Steer with the arrow keys, Shift flies slowly, X splashes.`} />
      </div>
      {status === 'ready' && <StartHint low tap="Drag anywhere to fly" keys="Press an arrow key, or click" />}
      <p className="sr-only" role="status">{status === 'playing' ? `Wave ${ui.wave}, ${name.toLowerCase()}. Planes left: ${ui.lives}.` : ''}</p>
    </GameShell>
  )
}

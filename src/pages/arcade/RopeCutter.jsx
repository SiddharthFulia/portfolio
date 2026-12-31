// Rope Cutter: a greenhouse in the morning. A heavy flower bulb hangs on twines
// from iron hooks and has to fall into the clay pot, past drops of water that
// make it bloom. Fifteen bulbs, fifteen flowers, from late winter to summer.
//
//   rope-cutter/rules.js     levels, twine, bubbles and the way the bulb falls; scripts/test-ropes.mjs plays it
//   rope-cutter/board.js     hands, loop, picture and sound around the rules
//   rope-cutter/house.js     the greenhouse and the garden outside
//   rope-cutter/parts.js     hooks, twine, bulb, water, bubbles, shears
//   rope-cutter/flowers.js   the fifteen flowers and the pot
//   rope-cutter/progress.js  what is kept in this browser
//
// This file is the frame around it: panel, rules, level map, the card at the end.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Droplet } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import LevelMap from '../../components/arcade/LevelMap'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useGameKeys from '../../components/arcade/useGameKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './rope-cutter/board'
import { drawFlower, drawPot } from './rope-cutter/flowers'
import { SEASONS, seasonOf } from './rope-cutter/house'
import { clearedIn, timesOf } from '../../lib/player/times'
import { OLD_BEST, loadProgress, readBest, saveProgress } from './rope-cutter/progress'
import { CUSTOM_SCHEMA, DIFFICULTIES, LEVELS } from './rope-cutter/rules'

const RULES = [
  { heading: 'Goal', body: 'Cut the twines so that the bulb falls into the pot. There it grows, and the next level opens.' },
  { heading: 'Cutting', body: 'Swipe across a twine with the mouse button held down, or with a finger. You may cut as many as you like. The bulb hangs on all twines of a level, so what you cut first decides which way it swings.' },
  { heading: 'With keys', body: '← and → choose a twine or a bubble, Enter or Space cuts it. P pauses, M opens the map.' },
  { heading: 'Water', body: 'Each level has three drops of water. The bulb takes a drop when it touches it: 500 points at once and 500 more when it lands in the pot. With more water more flowers come up. Not every drop can be reached, and with longer or shorter twines it is another one.' },
  { heading: 'Bubbles', body: 'From level 4 on soap bubbles hang in the air. One that the bulb touches carries it up. Tap the bubble or swipe through it, and the bulb falls from there. At the top it bursts by itself.' },
  { heading: 'Points', body: 'A bulb in the pot pays 1,000. If it falls past the pot, you try the level again and the drops of the failed try do not count. The map keeps the most drops of each flower.' },
  { heading: 'Difficulty', body: 'Easy has longer twines, a lighter bulb and a wide pot. Hard has short twines, a heavy bulb and a narrow pot. Custom sets all three.' },
]
const CONTROLS = [
  { key: 'Swipe', label: 'Cut a twine, pop a bubble' },
  { key: '← →', label: 'Choose' },
  { key: 'Enter', label: 'Cut' },
  { key: 'M', label: 'All levels' },
  { key: 'P', label: 'Pause' },
]
const MODES = ['Easy', 'Medium', 'Hard', 'Custom']
const ALL = LEVELS.length
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`

const Water = (props) => <Droplet {...props} style={props['data-off'] ? undefined : { color: '#5cc0f5' }} />

// A flower in its pot, small, for the map. Until it has grown one sees the sprout.
function Pot({ level, heads }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d')
    c.width = 200; c.height = 256
    g.translate(100, 162); g.scale(1.9, 1.9)
    drawPot(g, 24, true); drawFlower(g, level, heads ? 1 : 0.3, heads || 1); drawPot(g, 24)
  }, [level, heads])
  return <svg viewBox="0 0 100 128" aria-hidden="true"><foreignObject width="100" height="128"><canvas ref={ref} style={{ display: 'block', width: 100, height: 128 }} /></foreignObject></svg>
}

const mapOf = ({ open, got }, times) => SEASONS.map(({ name, hue, from }) => ({
  name, hue,
  levels: LEVELS.slice(from, from + 5).map((level, k) => {
    const i = from + k, done = got[i] !== undefined
    return { name: level.name, art: <Pot level={i} heads={done ? got[i] + 1 : 0} />, locked: i >= open, done, note: got[i] ? count(got[i], 'drop') : undefined, time: times[i + 1] }
  }),
}))

export default function RopeCutter() {
  const [progress, setProgress] = useState(loadProgress)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('rope-cutter'))
  const [custom, setCustom] = useState(() => savedCustom('rope-cutter', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('playing') // playing | paused | over | won
  const [ui, setUi] = useState({ level: progress.last, score: 0, got: 0, caught: false, touched: false })
  const [best, setBest] = useState(readBest)
  const [took, setTook] = useState('') // the time of the last flower
  const [map, setMap] = useState(false)
  const [room, setRoom] = useState(true) // for the hint on the board
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef(null)

  const { level } = ui, { name } = LEVELS[level]
  const go = (to) => { setMap(false); board.current.begin(to) }
  const again = () => go(level)
  const retry = () => { setMap(false); board.current.retry() }
  const openMap = useCallback(() => { board.current.pause(); setMap(true) }, [])
  host.current = {
    cfg, shut: map, got: progress.got,
    onMode: setStatus,
    onShow: setUi,
    onNote: setRoom,
    onLevel: (i) => setProgress((p) => ({ ...p, open: Math.max(p.open, i + 1), last: i })),
    onClear: (i, drops, ms) => {
      setProgress((p) => ({ ...p, open: Math.max(p.open, Math.min(ALL, i + 2)), got: { ...p.got, [i]: Math.max(p.got[i] ?? 0, drops) } }))
      const time = clearedIn('rope-cutter', difficulty, i, ms)
      setTook(time.text)
      return time
    },
    onAgain: () => (status === 'over' ? retry() : go(0)),
  }
  useEffect(() => { saveProgress(progress) }, [progress])
  const first = useRef(progress.last)
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    board.current.begin(first.current)
    return () => board.current.close()
  }, [])
  useEffect(() => {
    if (ui.score <= best) return
    setBest(ui.score)
    try { localStorage.setItem(OLD_BEST, String(ui.score)) } catch { /* private window */ }
  }, [ui.score, best])
  useGameKeys((key) => {
    if (key === 'm') { if (map) setMap(false); else openMap() } else if (key === 'escape' && map) setMap(false)
  })

  const numbers = useMemo(() => [{ label: 'Water', value: ui.got, of: 3, Icon: Water }], [ui.got])
  const done = Object.keys(progress.got).length, drops = Object.values(progress.got).reduce((a, b) => a + b, 0)
  const way = useMemo(() => ({
    dots: LEVELS.map((_, i) => ({ done: progress.got[i] !== undefined, open: i < progress.open, here: i === level })),
    text: `${done} of ${ALL} in bloom`,
    onOpen: openMap,
  }), [progress, done, level, openMap])

  const end = status === 'won' ? {
    title: done === ALL ? 'All fifteen are in bloom' : 'The last bulb has grown',
    text: `${done === ALL ? `The sill is full, from the snowdrop to the canna. They got ${count(drops, 'drop')} of water.` : `${done} of ${ALL} flowers stand on the sill. The map shows which are missing.`} The last one took ${took}.`,
    action: 'All levels', onAction: openMap, other: 'Again from level 1', onOther: () => go(0),
  } : {
    title: 'Past the pot',
    text: ui.got ? `The bulb had ${count(ui.got, 'drop')} of water and missed the pot.` : 'The bulb missed the pot. Try to cut another twine first.',
    action: 'Try again', onAction: retry, other: 'All levels', onOther: openMap,
  }

  return (
    <GameShell
      slug="rope-cutter"
      title="Rope Cutter"
      goal={`${room ? 'Cut' : 'Swipe across'} the twines so that the bulb falls into the pot.`}
      heading={`Level ${level + 1} of ${ALL}`}
      name={name}
      way={way}
      hue={SEASONS[seasonOf(level)].hue}
      category="Physics"
      score={ui.score}
      best={best}
      numbers={numbers}
      status={status}
      pausedCover={!map}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      pauseKey="P"
      onPause={() => { if (!map) board.current.toggle() }}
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
      overlay={map ? (
        <LevelMap parts={mapOf(progress, timesOf('rope-cutter', difficulty))} here={level} summary={`${done} of ${ALL} in bloom`} onPick={go} onClose={() => setMap(false)} />
      ) : null}
    >
      <div ref={areaRef} className="stage-board touch-none select-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Level ${level + 1}, ${name}. Swipe across a twine to cut it, or choose one with the arrow keys and press Enter.`} />
        {status === 'playing' && room && !ui.touched && !map && (
          <div className="absolute w-max pointer-events-none [&_.start-hint]:static [&_.start-hint]:p-0 [&_.start-hint>div]:max-w-none [&_.start-hint>div]:px-4 [&_.start-hint>div]:py-2" style={{ left: 'var(--note-x)', top: 'var(--note-y)', maxWidth: 'var(--note-wide)', transform: 'translate(var(--note-shift), -50%)' }}>
            <StartHint tap="Swipe across a twine" keys="Swipe across a twine, or use the arrow keys" />
          </div>
        )}
      </div>
      <p className="sr-only" role="status">{ui.caught ? `The ${name.toLowerCase()} grows, with ${count(ui.got, 'drop')} of water. ${took}.` : ''}</p>
    </GameShell>
  )
}

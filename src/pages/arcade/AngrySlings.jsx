// Angry Slings: a wood at night. A forked branch with a temper of its own
// throws stones at towers of timber and cut stone, and sets free the fireflies
// that sit in jars between them.
//
//   angry-slings/rules.js     levels, and how blocks, stones and jars move; scripts/test-slings.mjs plays it
//   angry-slings/board.js     hands, loop, picture and sound around the rules
//   angry-slings/scene.js     the three places: clearing, pond, castle
//   angry-slings/parts.js     sling, stones, beams, blocks and jars
//   angry-slings/progress.js  what is kept in this browser
//
// This file is the frame around it: panel, rules, level map, the card at the end.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import LevelMap from '../../components/arcade/LevelMap'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useGameKeys from '../../components/arcade/useGameKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard from './angry-slings/board'
import { matterOf } from './angry-slings/parts'
import { clearedIn, timesOf } from '../../lib/player/times'
import { OLD_BEST, loadProgress, readBest, saveProgress } from './angry-slings/progress'
import { CUSTOM_SCHEMA, DIFFICULTIES, GROUND_Y, LEVELS } from './angry-slings/rules'
import { PLACES, placeOf } from './angry-slings/scene'

const RULES = [
  { heading: 'Goal', body: 'Break every jar, so that the fireflies in it get out. A stone does it, and so does a beam or a block that falls on a jar.' },
  { heading: 'Aiming', body: 'Drag back and let go: the stone flies the other way. You can begin to drag anywhere. The further you pull, the harder it flies: the notches round the stone fill up, and the dots show the first part of its way.' },
  { heading: 'With keys', body: '↑ and ↓ aim higher or lower, ← pulls back and → lets off, for as long as you hold them. Enter or Space lets go, and does the special move in flight. P pauses, M opens the map.' },
  { heading: 'Stones', body: '• Pebble: round, flies as you throw it.\n• Flint: light and faster. Press while it flies and it speeds up once more.\n• Boulder: heavy, it pushes whole towers. Press while it flies and it drops.' },
  { heading: 'Timber and stone', body: 'Beams are light and turn over easily. Cut stone is wide and heavy. A block falls when nothing holds it up, so it often pays to hit low.' },
  { heading: 'Points', body: 'Breaking a jar pays 500, a hard hit 50, a block you moved 25 once it lies still. Every stone you have left when the last jar breaks pays 1,000. The map keeps the fewest stones you needed.' },
  { heading: 'Difficulty', body: 'Easy gives two more stones, lighter blocks and less gravity. Hard takes one stone away and makes blocks and gravity heavier. Custom sets all of it.' },
]
const CONTROLS = [
  { key: 'Drag', label: 'Pull back, let go to throw' },
  { key: '↑ ↓', label: 'Aim' },
  { key: '← →', label: 'Pull' },
  { key: 'Enter', label: 'Throw, special move', touch: 'Tap' },
  { key: 'M', label: 'All levels' },
  { key: 'P', label: 'Pause' },
]
const MODES = ['Easy', 'Medium', 'Hard', 'Custom']
const ALL = LEVELS.length
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`

// The tower as one sees it from far away: its shape on the map.
function Tower({ level }) {
  const { blocks, jars } = level
  const left = Math.min(...blocks.map((b) => b.x - b.w / 2)), right = Math.max(...blocks.map((b) => b.x + b.w / 2)), top = Math.min(...blocks.map((b) => b.y - b.h / 2), ...jars.map((j) => j.y - j.r))
  const high = Math.max(GROUND_Y - top + 20, (right - left + 24) / 1.25), wide = high * 1.25, x0 = (left + right - wide) / 2, y0 = GROUND_Y + 10 - high
  return (
    <svg viewBox={`${x0} ${y0} ${wide} ${high}`} aria-hidden="true">
      <path d={`M${x0} ${GROUND_Y + 4}h${wide}`} stroke="#4f8a68" strokeWidth="8" />
      {blocks.map((b, i) => <rect key={i} x={b.x - b.w / 2} y={b.y - b.h / 2} width={b.w} height={b.h} rx="2" fill={matterOf(b) === 'wood' ? '#c08a55' : '#a9b6b4'} stroke="#14201d" strokeWidth="1.6" />)}
      {jars.map((j, i) => <circle key={i} cx={j.x} cy={j.y} r={j.r * 0.95} fill="#ffd45e" stroke="#fff6d2" strokeWidth="2" />)}
    </svg>
  )
}
const TOWERS = LEVELS.map((l, i) => <Tower key={i} level={l} />)

const mapOf = ({ open, used }, times) => PLACES.map(({ name, hue, from }, p) => ({
  name, hue,
  levels: LEVELS.slice(from, PLACES[p + 1]?.from).map((level, k) => {
    const i = from + k
    return { name: level.name, art: TOWERS[i], locked: i >= open, done: used[i] !== undefined, note: used[i] ? count(used[i], 'stone') : undefined, time: times[i + 1] }
  }),
}))

export default function AngrySlings() {
  const [progress, setProgress] = useState(loadProgress)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('angry-slings'))
  const [custom, setCustom] = useState(() => savedCustom('angry-slings', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('playing') // playing | paused | over | won
  const [ui, setUi] = useState({ level: progress.last, score: 0, jars: 1, left: 3, thrown: 0, touched: false })
  const [best, setBest] = useState(readBest)
  const [took, setTook] = useState('') // the time of the last tower
  const [map, setMap] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef(null)

  const { level } = ui, { name } = LEVELS[level], place = PLACES[placeOf(level)]
  const go = (to) => { setMap(false); board.current.begin(to) }
  const again = () => go(level)
  const retry = () => { setMap(false); board.current.retry() }
  const openMap = useCallback(() => { board.current.pause(); setMap(true) }, [])
  host.current = {
    cfg, shut: map,
    onMode: setStatus,
    onShow: setUi,
    onLevel: (i) => setProgress((p) => ({ ...p, open: Math.max(p.open, i + 1), last: i })),
    onClear: (i, stones, ms) => {
      setProgress((p) => ({ ...p, open: Math.max(p.open, Math.min(ALL, i + 2)), used: { ...p.used, [i]: Math.min(p.used[i] ?? 99, stones) } }))
      const time = clearedIn('angry-slings', difficulty, i, ms)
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

  const numbers = useMemo(() => [
    { label: 'Jars', value: ui.jars, Icon: Lightbulb, gold: true },
    { label: 'Stones left', value: ui.left, low: ui.left === 1 && ui.jars > 0 },
  ], [ui.jars, ui.left])
  const done = Object.keys(progress.used).length
  const way = useMemo(() => ({
    dots: LEVELS.map((_, i) => ({ done: progress.used[i] !== undefined, open: i < progress.open, here: i === level })),
    text: `${done} of ${ALL} done`,
    onOpen: openMap,
  }), [progress, done, level, openMap])

  const stones = Object.values(progress.used).reduce((a, b) => a + b, 0)
  const end = status === 'won' ? {
    title: 'The wood is full of light',
    text: `${done === ALL ? `All ten towers are down. Your best throws took ${count(stones, 'stone')} together.` : `The last tower is down. ${count(ALL - done, 'tower')} before it still ${ALL - done === 1 ? 'stands' : 'stand'}.`} It took ${took}.`,
    action: 'All levels', onAction: openMap, other: 'Again from level 1', onOther: () => go(0),
  } : {
    title: 'No stones left',
    text: `${count(ui.jars, 'jar')} still ${ui.jars === 1 ? 'shines' : 'shine'} in "${name}".`,
    action: 'Try again', onAction: retry, other: 'All levels', onOther: openMap,
  }

  return (
    <GameShell
      slug="angry-slings"
      title="Angry Slings"
      goal="Break every jar and let the fireflies out."
      heading={`Level ${level + 1} of ${ALL}`}
      name={name}
      way={way}
      hue={place.hue}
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
        <LevelMap parts={mapOf(progress, timesOf('angry-slings', difficulty))} here={level} summary={`${done} of ${ALL} done`} onPick={go} onClose={() => setMap(false)} />
      ) : null}
    >
      <div ref={areaRef} className="stage-board touch-none select-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Level ${level + 1}, ${name}. Drag back and let go to throw a stone, or use the arrow keys and Enter.`} />
      </div>
      {status === 'playing' && !ui.touched && !map && (
        <div className="absolute inset-y-0 left-0 w-full md:w-[56%] pointer-events-none">
          <StartHint tap="Drag back and let go" keys="Drag back and let go, or use the arrow keys" />
        </div>
      )}
      <p className="sr-only" role="status">{ui.jars === 0 ? `Level ${level + 1} done.` : `${count(ui.jars, 'jar')} and ${count(ui.left, 'stone')} left.`}</p>
    </GameShell>
  )
}

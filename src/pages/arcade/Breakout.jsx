// Breakout: twenty walls of glass in the windows of four halls.
//
//   breakout/levels.js    the walls, their names, the seconds for the third star
//   breakout/rules.js     the game itself; scripts/test-breakout.mjs plays it
//   breakout/board.js     hands, loop, picture and sound around the rules
//   breakout/hall.js      the halls and the light that falls in
//   breakout/glass.js     blocks, pieces, ball, paddle, what falls down
//   breakout/progress.js  open levels and stars, kept in this browser
//
// This file is the frame around it: panel, map, cards.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Heart, Star } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import LevelMap from '../../components/arcade/LevelMap'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useGameKeys from '../../components/arcade/useGameKeys'
import useSound from '../../components/arcade/useSound'
import makeBoard, { clock } from './breakout/board'
import { HALLS } from './breakout/hall'
import { LEVELS, PER_HALL, hallOf, timeFor } from './breakout/levels'
import { clearedIn, timesOf } from '../../lib/player/times'
import { allStars, loadProgress, saveProgress } from './breakout/progress'
import { CUSTOM_SCHEMA, DIFFICULTIES } from './breakout/rules'

const RULES = [
  { heading: 'Goal', body: 'Break every block of glass with the ball and keep the ball off the floor. There are 20 walls in four halls. Each one that is gone opens the next.' },
  { heading: 'Controls', body: 'The mouse or the arrow keys (A and D too) move the paddle. A click, Enter, ↑ or W launches the ball and fires the laser while you have one. With a finger, drag anywhere on the board to steer and tap to launch. M opens the map with all levels.' },
  { heading: 'Steering the ball', body: 'Where the ball lands on the paddle decides where it goes: the middle sends it straight up, the ends send it off to the side. Each touch makes it a little faster, up to the top speed of the difficulty.' },
  { heading: 'Blocks', body: 'The studs on a block are the hits it still takes. A block without studs breaks at the next one. It pays 20 points for every hit it took when it was new.' },
  { heading: 'Stars', body: 'One star for clearing a level, one for losing no life in it, and one for being quick enough: the bar under the stars runs down while the ball is in play.' },
  { heading: 'Power-ups', body: 'Some blocks drop something (14 of 100, 20 on Easy, 8 on Hard). Catch it with the paddle:\n• Three pearls: every ball becomes three, up to 6 new ones.\n• Double arrow: a wide paddle for 12 seconds.\n• Bolt: a laser for 10 seconds.\n• Hourglass: a slower ball for 10 seconds.\n• Heart: one more life, up to 6.\n• Gem: 500 points.\nThe bars under the paddle show how long it lasts.' },
  { heading: 'Lives', body: 'You start with 3 lives and take them along from level to level. One is gone when the last ball in play has dropped. After the last one you try the same level again, or pick another on the map. The score then begins at 0.' },
  { heading: 'Difficulty', body: 'Easy has a wider paddle, a slower ball, one row less and more power-ups. Hard has a narrow paddle, a faster ball, 8 rows and fewer power-ups. Custom lets you set all four.' },
]
const CONTROLS = [
  { key: '← →', label: 'Move' },
  { key: 'Enter', label: 'Launch, laser', touch: 'Tap' },
  { key: 'Drag', label: 'Steer', touch: 'Drag' },
  { key: 'M', label: 'All levels' },
  { key: 'Space', label: 'Pause' },
]
const MODES = ['Easy', 'Medium', 'Hard', 'Custom']
const ALL = LEVELS.length
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`

// The wall as one sees it from far away: its shape on the map.
function Wall({ level }) {
  const { grid } = LEVELS[level], { glass } = HALLS[hallOf(level)], paths = {}
  grid.forEach((row, r) => row.forEach((hits, c) => { if (hits) paths[hits] = `${paths[hits] ?? ''}M${c * 5} ${r * 4}h4.3v3.3h-4.3z` }))
  return <svg viewBox="-0.4 -0.4 60.1 24.1" aria-hidden="true">{Object.entries(paths).map(([hits, d]) => <path key={hits} d={d} fill={glass[hits - 1][1]} />)}</svg>
}
const WALLS = LEVELS.map((_, i) => <Wall key={i} level={i} />)

const mapOf = ({ open, stars }, times) => HALLS.map(({ name, hue }, h) => ({
  name, hue,
  levels: LEVELS.slice(h * PER_HALL, (h + 1) * PER_HALL).map((level, k) => {
    const i = h * PER_HALL + k
    return { name: level.name, art: WALLS[i], locked: i >= open, done: stars[i] !== undefined, stars: stars[i] ?? 0, time: times[i + 1] }
  }),
}))

export default function Breakout() {
  const [progress, setProgress] = useState(loadProgress)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('breakout'))
  const [custom, setCustom] = useState(() => savedCustom('breakout', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | over | won
  const [ui, setUi] = useState({ level: progress.last, score: 0, lives: 3, stars: 3, time: 0, wait: false, first: true })
  const [took, setTook] = useState('') // the time of the last level that was cleared
  const [map, setMap] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), areaRef = useRef(null), board = useRef(null), host = useRef(null)

  const reach = useCallback((level) => setProgress((p) => ({ ...p, open: Math.max(p.open, level + 1), last: level })), [])
  host.current = {
    cfg, shut: map,
    onMode: setStatus,
    onShow: setUi,
    onLevel: reach,
    onAgain: () => go(level),
    onClear: (level, stars, ms) => {
      setProgress((p) => ({ ...p, open: Math.max(p.open, Math.min(ALL, level + 2)), stars: { ...p.stars, [level]: Math.max(p.stars[level] ?? 0, stars) } }))
      const time = clearedIn('breakout', difficulty, level, ms)
      setTook(time.text)
      return time
    },
  }
  useEffect(() => { saveProgress(progress) }, [progress])
  const first = useRef(progress.last)
  useEffect(() => {
    board.current = makeBoard(canvasRef.current, areaRef.current, host)
    board.current.begin(first.current)
    return () => board.current.close()
  }, [])

  const { level } = ui, { name } = LEVELS[level], hall = HALLS[hallOf(level)]
  const go = (to) => { setMap(false); reach(to); board.current.begin(to) }
  const again = () => go(level)
  const openMap = useCallback(() => { board.current.pause(); setMap(true) }, [])
  useGameKeys((key) => {
    if (key === 'm') { if (map) setMap(false); else openMap() } else if (key === 'escape' && map) setMap(false)
  })

  const quick = timeFor(level, cfg)
  const numbers = useMemo(() => [
    { label: 'Lives', value: ui.lives, Icon: Heart, low: ui.lives === 1 },
    { label: 'Stars', value: ui.stars, of: 3, Icon: Star, gold: true, bar: 1 - ui.time / quick },
  ], [ui.lives, ui.stars, ui.time, quick])
  const way = useMemo(() => ({
    dots: LEVELS.map((_, i) => ({ done: progress.stars[i] !== undefined, open: i < progress.open, here: i === level })),
    text: `${allStars(progress)} of ${ALL * 3} stars`,
    onOpen: openMap,
  }), [progress, level, openMap])

  const end = status === 'won' ? {
    title: 'The last wall is down',
    text: `Light in all four halls. You have ${allStars(progress)} of ${ALL * 3} stars.`,
    action: 'All levels', onAction: openMap, other: 'Again from level 1', onOther: () => go(0),
  } : {
    text: ui.left > 0 && ui.left <= 10
      ? `Only ${count(ui.left, 'block')} left of "${name}".`
      : ui.down ? `${count(ui.down, 'block')} broken${ui.longest > 2 ? `, ${ui.longest} hits in a row at best` : ''}.` : 'No block broken. The studs show how many hits one takes.',
    action: 'Try again', other: 'All levels', onOther: openMap,
  }

  return (
    <GameShell
      slug="breakout"
      title="Breakout"
      goal="Break every block, and keep the ball off the floor."
      heading={`Level ${level + 1} of ${ALL}`}
      name={name}
      way={way}
      hue={hall.hue}
      category="Arcade"
      score={ui.score}
      numbers={numbers}
      status={status}
      pausedCover={!map}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={again}
      onPause={() => { if (!map) board.current.toggle() }}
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
        <LevelMap parts={mapOf(progress, timesOf('breakout', difficulty))} here={level} summary={<><Star size={18} aria-hidden="true" /> {allStars(progress)} of {ALL * 3} stars</>} onPick={go} onClose={() => setMap(false)} />
      ) : null}
    >
      <div ref={areaRef} className="stage-board touch-none">
        <canvas ref={canvasRef} data-scenery style={fillStage} role="img" aria-label={`Level ${level + 1}, ${name}. The arrow keys move the paddle, Enter launches the ball.`} />
      </div>
      {ui.wait && !map && (status === 'ready' || status === 'playing') && (
        <div className="absolute inset-x-0 pointer-events-none" style={{ top: ui.room[0], height: ui.room[1] }}>
          {ui.first
            ? <StartHint title={name} text={`3 stars: lose no life, be done in ${clock(quick)}`} tap="Drag to steer, tap to launch" keys="Click or press Enter to launch" />
            : <StartHint tap="Tap to launch" keys="Click or press Enter to launch" />}
        </div>
      )}
      <p className="sr-only" role="status">{ui.cleared ? `Level ${level + 1} done, ${progress.stars[level] ?? 1} of 3 stars. ${took}.` : ui.wait && !ui.first ? `${ui.lives === 1 ? '1 life' : `${ui.lives} lives`} left.` : ''}</p>
    </GameShell>
  )
}

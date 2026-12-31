// /codex/rush-hour: slide the others aside and drive the red car out.
//
//   engine.js   the rules and the search for the shortest way; deal.js picks a board
//   deck.js     the place, cars.js the vehicles, board.js hands, movement and light
//   Stage.jsx   the stage, Station.jsx the keys and the result
//   done.js     which levels are solved
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SquareCheck } from 'lucide-react'
import GameShell from '../../../components/arcade/GameShell'
import LevelMap from '../../../components/arcade/LevelMap'
import useCursor from '../../../components/arcade/puzzle/useCursor'
import useLater from '../../../components/arcade/useLater'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import useReplay from '../../../components/arcade/puzzle/useReplay'
import Stage from './Stage'
import Station from './Station'
import { ask, deal, levelOf, looksOf, nameOf } from './deal'
import { markDone, nextLevel, readDone } from './done'
import { timesOf } from '../../../lib/player/times'
import { N, helps, park, room, solve, solved, start } from './engine'
import { LEVELS } from './levels'
import './rush.css'

const GOAL = 'Get the red car out through the barrier on the right.'
const RULES = [
  { heading: 'Goal', body: 'Get the red car out through the barrier on the right. It opens as soon as nothing stands in the way.' },
  { heading: 'Moving', body: 'Every car and truck only slides along its own line: forwards and backwards, never sideways and never through another one. One slide counts as one move, however far it goes.' },
  { heading: 'How to slide', body: 'Drag a vehicle and let go. Or tap it, then tap one of the dashed squares it can reach.' },
  { heading: 'A way to think', body: 'Follow the headlights: they stop at whatever is in the way. Ask what that one needs in order to leave, then what is in its way, and work back until you find something that can move.' },
  { heading: 'Levels', body: 'Easy, Medium and Hard have 60 car parks each, and all of them are open. New deals one at random. The level list shows which ones you have solved and in how many moves.' },
  { heading: 'Difficulty', body: 'Easy takes 6 to 12 moves, Medium 13 to 22 and Hard 23 or more. No vehicle is there for show: take any one away and the way out gets shorter.' },
  { heading: 'Keyboard', body: 'Arrow keys choose a square. Enter picks up the vehicle on it, the arrows slide it and Enter puts it down. Escape puts it back.\nZ undoes, Y redoes, H makes the next best move, N deals a new car park, M opens the level list.' },
]
const CONTROLS = [{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Pick' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }, { key: 'M', label: 'All levels' }]
const ARROWS = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [1, -1], arrowright: [1, 1] } // [across, way]
const HUES = ['#f2b04a', '#ee8451', '#e56b84', '#b67be0', '#7b93ee', '#4fb7cf'], DECK = 10
const AWAY = { won: true, undo() {}, redo() {}, newPuzzle() {} } // what the shared keys do while the map is open
const put = (spots, i, to) => spots.map((p, j) => (j === i ? to : p))
const moves = (n) => `${n} ${n === 1 ? 'move' : 'moves'}`

export default function RushHour() {
  const game = usePuzzle({ slug: 'rush-hour', deal, start, solved, rank: 'moves', again: true, level: levelOf })
  const { mode, puzzle, marks, won, sfx, play, revealed, hints, newPuzzle, took } = game
  const { cars, fewest } = puzzle, level = useMemo(() => levelOf(mode, puzzle), [mode, puzzle])
  const cursor = useCursor(N, N)
  const replay = useReplay(game, 620)
  const [choice, setPicked] = useState(null)
  const [held, setHeld] = useState(null) // where the arrow keys have it, until Enter
  const [nudge, setNudge] = useState(null)
  const [map, setMap] = useState(false)
  const [done, setDone] = useState(readDone)
  const over = useLater(won, 1100) // Enter that put the red car down is not yet the next level
  const picked = choice < cars.length ? choice : null // a new board may have fewer cars
  const looks = useMemo(() => looksOf(puzzle), [puzzle])

  useEffect(() => { setPicked(null); setHeld(null); setNudge(null) }, [marks, puzzle])
  useEffect(() => { if (won && !revealed) setDone((d) => markDone(d, mode, level, game.moves)) }, [won]) // eslint-disable-line react-hooks/exhaustive-deps
  const spots = useMemo(() => (held == null || picked == null ? marks : put(marks, picked, held)), [marks, picked, held])
  const under = cursor.on ? park(cars, spots)[cursor.r * N + cursor.c] : -1

  const pick = (i) => { setHeld(null); setPicked(i); replay.stop() }
  const slide = (i, to) => { replay.stop(); play(put(marks, i, to)); setPicked(null); setHeld(null) }
  const go = (i) => { ask(i); newPuzzle(); setMap(false) }

  const onHint = () => {
    replay.stop()
    const path = solve(cars, marks), { car, to } = path[0], d = to - marks[car], left = path.length - 1
    const way = cars[car][0] ? (d > 0 ? 'right' : 'left') : d > 0 ? 'down' : 'up'
    const next = helps(cars, marks, path)
    game.hint(put(marks, car, to), left ? `Moved the ${nameOf(puzzle, car)} ${way} ${Math.abs(d)}${next == null ? '' : ` to make room for the ${nameOf(puzzle, next)}`}. ${moves(left)} to go.` : '')
    setTimeout(() => setNudge(car))
  }
  const onSolution = () => {
    let now = marks
    replay.play(solve(cars, marks).map(({ car, to }) => (now = put(now, car, to))))
  }

  // The station is drawn again only when its words change: its handlers stay the same.
  const does = useRef({})
  does.current = { undo: game.undo, redo: game.redo, hint: onHint, fresh: newPuzzle, solution: onSolution, next: () => go(nextLevel(done[mode], level, LEVELS[mode].length)) }
  const hands = useMemo(() => Object.fromEntries(['undo', 'redo', 'hint', 'fresh', 'solution', 'next'].map((k) => [`on${{ fresh: 'New' }[k] ?? k[0].toUpperCase() + k.slice(1)}`, () => does.current[k]()])), [])

  usePuzzleKeys(map ? AWAY : game, {
    onHint,
    more: (key, e) => {
      if (key === 'm' || (map && key === 'escape')) { setMap((m) => !m); return }
      if (map) return
      if (key === 'tab') cursor.point(cursor.r, cursor.c) // Enter belongs to the buttons again
      if (won) { if (key === 'enter' && over && e.target === document.body) does.current.next(); return }
      if (key === 'escape') { pick(null); return }
      if (key === 'enter' && cursor.on) {
        e.preventDefault()
        if (picked == null) { if (under >= 0) pick(under) } else if (held != null && held !== marks[picked]) slide(picked, held)
        else pick(null)
      } else if (picked != null && cursor.on && ARROWS[key]) {
        e.preventDefault()
        const [across, way] = ARROWS[key], [low, high] = room(cars, marks, picked), to = spots[picked] + way
        if (across !== cars[picked][0] || to < low || to > high) return
        if (!picked && solved(puzzle, put(marks, 0, to))) slide(0, to)
        else setHeld(to)
        cursor.key(key, e)
      } else cursor.key(key, e)
    },
  })

  const openMap = useCallback(() => { replay.stop(); setMap(true) }, [replay.stop]) // eslint-disable-line react-hooks/exhaustive-deps
  const mine = done[mode] ?? {}, all = LEVELS[mode].length, count = Object.keys(mine).length, deck = Math.floor(Math.max(0, level) / DECK)
  const way = useMemo(() => ({
    dots: Array.from({ length: DECK }, (_, k) => ({ done: mine[deck * DECK + k] !== undefined, open: true, here: deck * DECK + k === level })),
    text: `${count} of ${all} solved`,
    onOpen: openMap,
  }), [done, mode, deck, level, openMap]) // eslint-disable-line react-hooks/exhaustive-deps
  const parts = useMemo(() => {
    if (!map) return null
    const times = timesOf('rush-hour', mode)
    return Array.from({ length: all / DECK }, (_, d) => ({
      name: `Deck ${d + 1}`, hue: HUES[d],
      levels: Array.from({ length: DECK }, (_, k) => { const i = d * DECK + k, best = mine[i]; return { done: best !== undefined, note: best === undefined ? '' : `in ${best}`, time: times[i + 1] } }),
    }))
  }, [map, done, mode]) // eslint-disable-line react-hooks/exhaustive-deps

  const says = game.message || (picked != null && cursor.on ? 'Slide it with the arrow keys, then press Enter.'
    : picked != null ? 'Tap a dashed square to slide there, or drag.'
      : `It can be done in ${moves(fewest)}.`)
  const notes = useMemo(() => (revealed ? [] : [game.moves <= fewest ? 'That is the fewest possible.' : `It can be done in ${fewest}.`, ...(hints ? [`With ${hints} ${hints === 1 ? 'hint' : 'hints'}.`] : [])]), [revealed, game.moves, fewest, hints])

  return (
    <GameShell
      title="Rush Hour" goal={GOAL} rules={RULES} controls={CONTROLS} hue="#f2b04a"
      heading={level < 0 ? undefined : `Level ${level + 1} of ${all}`} way={way}
      overlay={map ? <div className="rh-map contents"><LevelMap title={`${mode}: all levels`} summary={<><SquareCheck size={18} aria-hidden="true" /> {count} of {all} solved</>} parts={parts} here={level} onPick={go} onClose={() => setMap(false)} /></div> : null}
      {...game.shell}
      // For the scoreboard every level has a list of its own.
      result={level < 0 ? null : { value: game.counts ? game.moves : null, level: String(level + 1), seconds: game.seconds }}
    >
      <Stage
        puzzle={puzzle} looks={looks} spots={spots} won={won} leaves={won} picked={picked} cursor={under >= 0 ? under : null} nudge={nudge}
        onPick={(i) => { cursor.point(cursor.r, cursor.c); pick(i) }} onSlide={slide}
      >
        <Station
          goal={!game.moves && !game.message && picked == null ? GOAL : undefined} says={says} won={won} title={revealed ? 'Solution shown' : `Out in ${moves(game.moves)}`} notes={notes} took={took}
          canUndo={game.canUndo} canRedo={game.canRedo} {...hands}
        />
      </Stage>
    </GameShell>
  )
}

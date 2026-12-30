// /codex/bridges-hashi: join snowy islands with wooden bridges until every number is met.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../../components/arcade/GameShell'
import Place from '../../../components/arcade/puzzle/Place'
import PuzzleDesk from '../../../components/arcade/puzzle/PuzzleDesk'
import useCoach, { isNew } from '../../../components/arcade/puzzle/useCoach'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import { Button } from '../../../components/ui'
import Board from './Board'
import { deal as dealAny } from './deal'
import { blocked, cutOff, cycle, degree, laneTo, net, nextIsle, other, solved, start } from './engine'
import fjord from './fjord'
import makeLamps from './lamps'
import { LEVELS } from './levels'
import { hint } from './solver'
import './bridges.css'

// The very first map is always the same: a 1 with a single neighbour, then two sums in the head.
const FIRST = 22, LESSONS = 3
const deal = (mode) => dealAny(mode, isNew('bridges-hashi') && mode === 'Easy' ? () => (FIRST + 0.5) / LEVELS.Easy.length : Math.random)

const RULES = [
  { heading: 'Goal', body: 'Join all the islands into one group with bridges. Each island shows how many bridges end on it.' },
  { heading: 'Bridges', body: 'They run straight across or straight down between two islands with nothing in between. A pair can share one or two bridges. Bridges never cross.' },
  { heading: 'Building', body: 'Drag from an island towards another one, or tap one and then the other. Do it again for a second bridge, and once more to clear them. You can also tap a bridge.' },
  { heading: 'Reading the map', body: 'The ring round an island has one lamp for each bridge it needs. When it is complete its cabin lights up, and with too many it turns red. The houses in the harbour light up along with the islands, and when all are joined the lighthouse shows it.' },
  { heading: 'Where to start', body: 'Look for islands with few neighbours or big numbers: a 4 in the corner, a 6 on the edge or an 8 anywhere needs two bridges every way it can go. Then remember that two 1s, or two 2s sharing both bridges, would be cut off from the rest.' },
  { heading: 'Keyboard', body: 'Arrow keys move between islands. Enter picks an island up, then an arrow builds that way. Enter again lets go.\nZ undoes, Y redoes, H gives a hint, N deals a new map.' },
  { heading: 'Difficulty', body: 'Easy (7×7) falls to counting. Medium (9×9) also needs you to keep the islands in one group. Hard (10×10) needs you to think a few bridges ahead. Every map has exactly one solution and never needs a guess.' },
]
const SOUNDS = { undo: 'slide', redo: 'place', clear: 'slide', fresh: 'slide' }
const GOAL = 'Join all islands. A number is its count of bridges.'
const CONTROLS = [{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Pick' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]
const ARROWS = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }

export default function BridgesHashi() {
  const [coach, leave] = useCoach('bridges-hashi') // before the first deal, which leaves a trace in storage
  const game = usePuzzle({ slug: 'bridges-hashi', deal, start, solved, sounds: SOUNDS })
  const { puzzle, marks, won, play, say, sfx } = game
  const g = net(puzzle)
  const [choice, setPicked] = useState(null)
  const [cursor, setCursor] = useState({ i: 0, on: false })
  const [wrong, setWrong] = useState(null)
  const [focus, setFocus] = useState(null)
  const [target, setAim] = useState(null) // the lane a drag would build on
  const field = useRef(null), picture = useRef(null), pull = useRef(null), source = useRef(null)
  const [live] = useState(() => makeLamps(sfx))
  const picked = choice < puzzle.isles.length ? choice : null // a new map may have fewer islands

  useEffect(() => { setPicked(null); setCursor({ i: 0, on: false }) }, [puzzle])
  useEffect(() => { setWrong(null); setFocus((f) => (f?.marks === marks ? f : null)) }, [marks])
  useEffect(() => { if (won) setPicked(null) }, [won])

  // Planks go down one after the other; a bell when an island is complete.
  const build = useCallback((e, from = null) => {
    if (!marks[e] && blocked(g, marks, e)) { setWrong(g.crosses[e].filter((f) => marks[f])); sfx.beep({ freq: 150, type: 'triangle', dur: 0.16, gain: 0.12, sweep: -40 }); say('A bridge is in the way, and bridges cannot cross.'); return }
    const to = cycle(marks, e), { a, b } = g.lanes[e]
    if (to[e]) for (let k = 0; k < 4; k++) { sfx.noise({ dur: 0.03, gain: 0.13, filterFreq: 900 + k * 90, filter: 'bandpass', filterQ: 1.6, delay: k * 0.055 }); sfx.beep({ freq: 210 + k * 18, type: 'triangle', dur: 0.04, gain: 0.05, delay: k * 0.055 }) }
    else sfx.noise({ dur: 0.22, gain: 0.1, filterFreq: 700, sweep: -350, filter: 'bandpass', filterQ: 0.8 })
    if (to[e] && [a, b].some((i) => degree(g, to, i) === g.need[i])) for (const [freq, gain] of [[1175, 0.05], [2350, 0.02]]) sfx.beep({ freq, type: 'sine', dur: 0.6, gain, delay: 0.2 })
    sfx.buzz(6)
    source.current = from
    play(to)
  }, [g, marks, play, say, sfx])

  const press = useCallback((i) => {
    if (won) return
    setCursor((c) => (c.on ? { i, on: false } : c.i === i ? c : { i, on: false }))
    if (picked == null) { say(''); setPicked(i); return }
    setPicked(null)
    if (picked === i) return
    const e = g.around[i].find((x) => other(g.lanes[x], i) === picked)
    if (e == null) setPicked(i)
    else build(e, picked)
  }, [won, picked, g, build, say])

  const onHint = () => {
    setPicked(null)
    const bad = marks.findIndex((v, e) => v > puzzle.answer[e])
    if (bad >= 0) {
      if (wrong?.includes(bad)) { game.hint((m) => m.map((v, e) => (e === bad ? puzzle.answer[e] : v)), 'Took away the bridge that could not be right.'); return }
      game.hint((m) => m, 'The marked bridge cannot be right. Ask again to take it away.')
      setWrong([bad])
      return
    }
    const h = hint(puzzle, marks)
    if (!h) return
    const to = marks.map((v, e) => (e === h.e ? h.to : v))
    game.hint(to, h.why)
    setFocus({ e: h.e, at: h.at, marks: to })
  }
  const onCheck = () => {
    const bad = marks.flatMap((v, e) => (v > puzzle.answer[e] ? [e] : []))
    setWrong(bad)
    say(bad.length ? `${bad.length === 1 ? 'One place has' : `${bad.length} places have`} a bridge that cannot be right.` : 'Everything built so far is right.')
  }
  usePuzzleKeys(game, {
    onHint,
    more: (key, e) => {
      const step = ARROWS[key]
      if (key === 'tab') setCursor({ i: cursor.i, on: false }) // Enter belongs to the buttons again
      if (won || (!step && key !== 'enter' && key !== 'escape')) return
      if (key === 'escape') { setPicked(null); return }
      if (key === 'enter' && !cursor.on) return
      e.preventDefault()
      if (!cursor.on) setCursor({ i: cursor.i, on: true })
      else if (!step) { say(''); setPicked(picked === cursor.i ? null : cursor.i) }
      else if (picked === cursor.i) { const lane = laneTo(g, cursor.i, ...step); if (lane >= 0) build(lane, cursor.i) }
      else setCursor({ i: nextIsle(puzzle, cursor.i, ...step), on: true })
    },
  })

  // The first map points at one bridge after the other and says why it must be
  // there. Whoever builds something else is left alone.
  const [lead, setLead] = useState(null)
  useEffect(() => {
    if (!coach) return
    const same = lead?.puzzle === puzzle, made = same && marks[lead.step.e] >= lead.step.to
    if (same && !made && !won && game.moves < 12 && marks.every((v, e) => v <= puzzle.answer[e])) return
    const turn = made ? lead.turn + 1 : 0, step = won || turn === LESSONS || (same && !made) || game.moves >= 12 ? null : hint(puzzle, marks)
    if (step) setLead({ puzzle, turn, step }); else leave()
  }, [coach, lead, puzzle, marks, won, game.moves, leave])
  const leading = coach && lead?.puzzle === puzzle && !won ? lead : null

  const have = useMemo(() => g.need.map((_, i) => degree(g, marks, i)), [g, marks])
  const cut = useMemo(() => (won ? [] : cutOff(g, marks)), [g, marks, won])
  const aim = target < g.lanes.length ? target : null // a new map may have fewer lanes
  const state = useMemo(() => {
    const open = (e) => marks[e] > 0 || !blocked(g, marks, e)
    const shown = won ? [] : aim != null ? [aim].filter((e) => e >= 0) : picked != null ? g.around[picked].filter(open) : leading ? [leading.step.e] : []
    return {
      puzzle, marks, have, won, picked, shown, cut, pull, lanes: g.lanes, need: g.need, lead: leading?.step ?? null, source: source.current,
      near: new Set(shown.flatMap((e) => [g.lanes[e].a, g.lanes[e].b])), barred: aim >= 0 && aim != null && !open(aim) ? aim : null,
      wrong: wrong ?? [], focus: focus?.e ?? null, focusAt: focus?.at ?? null, cursor: cursor.on ? cursor.i : null,
    }
  }, [puzzle, marks, have, won, picked, aim, cut, g, leading, wrong, focus, cursor])
  const todo = have.filter((h, i) => h !== g.need[i]).length
  const over = have.some((h, i) => h > g.need[i])
  const status = () => {
    if (won) return 'All the islands are joined.'
    if (leading) return `${leading.step.why}${leading.turn ? '' : ' Drag across, or tap both islands.'}`
    if (picked != null) {
      const k = g.need[picked], left = k - have[picked]
      return left > 0 ? `This ${k} still needs ${left} ${left === 1 ? 'bridge' : 'bridges'}.` : left ? `This ${k} has ${-left} too many.` : `This ${k} is complete.`
    }
    if (cut.length) return 'The islands ringed in red are complete but cut off from the rest.'
    if (!todo) return 'Every number is met, but the islands are not all joined up.'
    if (over) return 'The island in red has too many bridges.'
    return game.moves ? `${todo} of ${puzzle.isles.length} islands still ${todo === 1 ? 'needs' : 'need'} bridges.` : 'Drag from one island to the next, or tap both.'
  }

  const map = (
    <Board
      field={field} puzzle={puzzle} marks={marks} have={have} won={won} picked={picked} pull={pull} wake={() => picture.current?.wake()} onAim={setAim}
      onPress={press} onPick={setPicked} onBuild={build}
    />
  )
  return (
    <GameShell title="Bridges (Hashi)" goal={GOAL} rules={RULES} controls={CONTROLS} hue="#6f9df0" {...game.shell}>
      <PuzzleDesk
        game={game} theme="fjord" goal={GOAL} ending={2600} board={map} again={['Next map', 'New']}
        scene={<Place board={field} of={puzzle} still={fjord} live={live} state={state} handle={picture} />}
        status={status()} action={leading && !game.message && <Button onClick={leave}>Skip</Button>}
        note={won && `${puzzle.isles.length} islands, ${marks.reduce((a, v) => a + v, 0)} bridges`}
        onHint={onHint} onCheck={onCheck} onSolution={() => { setPicked(null); game.reveal(puzzle.answer) }}
      />
    </GameShell>
  )
}

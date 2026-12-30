// /codex/bridges-hashi: join the islands so every number is met.
import { useCallback, useEffect, useMemo, useState } from 'react'
import GameShell from '../../../components/arcade/GameShell'
import PuzzleBar from '../../../components/arcade/puzzle/PuzzleBar'
import PuzzleStage from '../../../components/arcade/puzzle/PuzzleStage'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import Board from './Board'
import { deal } from './deal'
import { blocked, cutOff, cycle, degree, laneTo, net, nextIsle, other, solved, start } from './engine'
import { hint } from './solver'
import './bridges.css'

const RULES = [
  { heading: 'Goal', body: 'Join all the islands into one group with bridges. Each island shows how many bridges end on it.' },
  { heading: 'Bridges', body: 'They run straight across or straight down between two islands with nothing in between. A pair can share one or two bridges. Bridges never cross.' },
  { heading: 'Building', body: 'Drag from an island towards another one, or tap one and then the other. Do it again for a second bridge, and once more to clear them. You can also tap a bridge.' },
  { heading: 'Reading the map', body: 'The ring round an island has one piece for each bridge it needs. The island lights up when it is complete and turns red when it has too many.' },
  { heading: 'Where to start', body: 'Look for islands with few neighbours or big numbers: a 4 in the corner, a 6 on the edge or an 8 anywhere needs two bridges every way it can go. Then remember that two 1s, or two 2s sharing both bridges, would be cut off from the rest.' },
  { heading: 'Keyboard', body: 'Arrow keys move between islands. Enter picks an island up, then an arrow builds that way. Enter again lets go.\nZ undoes, Y redoes, H gives a hint, N deals a new map.' },
  { heading: 'Difficulty', body: 'Easy (7×7) falls to counting. Medium (9×9) also needs you to keep the islands in one group. Hard (10×10) needs you to think a few bridges ahead. Every map has exactly one solution and never needs a guess.' },
]
const ARROWS = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }

export default function BridgesHashi() {
  const game = usePuzzle({ slug: 'bridges-hashi', deal, start, solved })
  const { puzzle, marks, won, play, say, sfx } = game
  const g = net(puzzle)
  const [choice, setPicked] = useState(null)
  const [cursor, setCursor] = useState({ i: 0, on: false })
  const [wrong, setWrong] = useState(null)
  const [focus, setFocus] = useState(null)
  const picked = choice < puzzle.isles.length ? choice : null // a new map may have fewer islands

  useEffect(() => { setPicked(null); setCursor({ i: 0, on: false }) }, [puzzle])
  useEffect(() => { setWrong(null); setFocus((f) => (f?.marks === marks ? f : null)) }, [marks])
  useEffect(() => { if (won) setPicked(null) }, [won])

  const build = useCallback((e) => {
    if (!marks[e] && blocked(g, marks, e)) { setWrong(g.crosses[e].filter((f) => marks[f])); sfx.hit(); say('A bridge is in the way, and bridges cannot cross.'); return }
    const to = cycle(marks, e), { a, b } = g.lanes[e]
    if (to[e] && [a, b].some((i) => degree(g, to, i) === g.need[i])) sfx.beep({ freq: 820, type: 'sine', dur: 0.12, gain: 0.05 })
    else sfx.beep({ freq: to[e] ? 460 : 300, type: 'triangle', dur: 0.06, gain: 0.05 })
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
    else build(e)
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
      else if (picked === cursor.i) { const lane = laneTo(g, cursor.i, ...step); if (lane >= 0) build(lane) }
      else setCursor({ i: nextIsle(puzzle, cursor.i, ...step), on: true })
    },
  })

  const cut = useMemo(() => (won ? [] : cutOff(g, marks)), [g, marks, won])
  const todo = g.need.filter((k, i) => degree(g, marks, i) !== k).length
  const over = g.need.some((k, i) => degree(g, marks, i) > k)
  const status = () => {
    if (picked != null) {
      const k = g.need[picked], left = k - degree(g, marks, picked)
      return left > 0 ? `This ${k} still needs ${left} ${left === 1 ? 'bridge' : 'bridges'}.` : left ? `This ${k} has ${-left} too many.` : `This ${k} is complete.`
    }
    if (cut.length) return 'The islands ringed in red are complete but cut off from the rest.'
    if (!todo) return 'Every number is met, but the islands are not all joined up.'
    if (over) return 'The island in red has too many bridges.'
    return `${todo} of ${puzzle.isles.length} islands still ${todo === 1 ? 'needs' : 'need'} bridges.`
  }

  const map = (
    <Board
      puzzle={puzzle} marks={marks} won={won} picked={picked} cursor={cursor.on ? cursor.i : null} wrong={wrong} focus={focus} cut={cut}
      onPress={press} onPick={setPicked} onBuild={build}
    />
  )
  return (
    <GameShell title="Bridges (Hashi)" goal="Join all islands. A number is its count of bridges." rules={RULES} controls={[{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Pick' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]} {...game.shell}>
      <PuzzleStage board={map}>
        <PuzzleBar game={game} status={status()} onHint={onHint} onCheck={onCheck} onSolution={() => { setPicked(null); game.reveal(puzzle.answer) }} />
      </PuzzleStage>
    </GameShell>
  )
}

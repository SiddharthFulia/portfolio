// Chinese Checkers in a room, for two to six: the star of brass and enamel from /arcade
// on the table of the room. Everybody sees it from their own point: it is turned, so
// that one's own marbles start at the bottom and go to the top.
import { useEffect, useMemo, useRef, useState } from 'react'
import { BoardText } from '../../../arcade/BoardTable'
import Desk from '../../../arcade/tabletop/Desk'
import useLater from '../../../arcade/useLater'
import { SPACING, nearestHole } from '../../../../pages/arcade/chinese-checkers/nearest'
import makeScene, { BOX, SPOTS } from '../../../../pages/arcade/chinese-checkers/scene'
import * as sounds from '../../../../pages/arcade/chinese-checkers/sounds'
import { EMPTY, HUMAN, ROWS, goalOf, nameOf } from '../../shared/engines/chinese-checkers.js'
import { TURNED, homeOf, pointOf, sideAt, waysFrom } from '../../shared/games/chinese-checkers.js'

const COLORS = ['free', 'blue', 'red', 'green', 'amber', 'violet', 'pearl'], NONE = new Map()

export default function View({ table, room, me, send, end, round }) {
  const { view: v, n } = table, you = me < 0 || me >= v.seats ? 1 : sideAt(v, me), scene = useRef(null), top = useRef(n), pulled = useRef(false)
  const [pick, setPick] = useState(-1) // holes are counted as this player sees them
  const point = pointOf(v, you), there = TURNED[point], here = useMemo(() => { const l = []; there.forEach((i, j) => { l[i] = j }); return l }, [there])
  const mine = room.status === 'playing' && !end && table.turn === me && me >= 0
  const board = useMemo(() => there.map((i) => v.board[i]), [there, v.board.join()]) // eslint-disable-line react-hooks/exhaustive-deps -- the server's copy of the same board is not another one
  const ways = useMemo(() => new Map(mine ? board.flatMap((side, j) => { const list = side === you ? waysFrom(v, there[j]) : []; return list.length ? [[j, list]] : [] }) : []), [mine, board, you, there]) // eslint-disable-line react-hooks/exhaustive-deps
  const goals = useMemo(() => (ways.has(pick) ? new Map(ways.get(pick).map((m) => [here[m.to], { ...m, path: m.path.map((i) => here[i]) }]).reverse()) : NONE), [ways, pick, here])
  const movable = useMemo(() => new Set(ways.keys()), [ways])
  const home = useMemo(() => Object.fromEntries(Array.from({ length: v.seats }, (_, i) => [i + 1, homeOf(v, i + 1)])), [board, v.seats]) // eslint-disable-line react-hooks/exhaustive-deps

  // Every side's goal, turned as this player sees the star.
  const make = useMemo(() => {
    const across = Object.fromEntries(Array.from({ length: v.seats }, (_, i) => [i + 1, goalOf(HUMAN).map((h) => here[TURNED[pointOf(v, i + 1)][h]])]))
    return (canvas, box) => makeScene(canvas, box, { bare: true, goals: across })
  }, [v.seats, here]) // eslint-disable-line react-hooks/exhaustive-deps
  const winner = end ? (end.winner < 0 ? 0 : sideAt(v, end.winner)) : null

  const back = n < top.current
  useEffect(() => { top.current = n; setPick(-1) }, [n, round])
  const move = useMemo(() => v.last && { side: v.last.side, path: v.last.path.map((i) => here[i]), pulled: v.last.side === you && pulled.current }, [n, round, here]) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => ({
    game: round, step: n, board, move, mine, turn: you, pick, goals, movable, home, tints: false, begun: n >= v.seats, back, over: winner === null ? null : { winner },
  }), [round, n, board, move, mine, you, pick, goals, movable, home, v.seats, winner]) // eslint-disable-line react-hooks/exhaustive-deps

  const over = useLater(winner !== null, 1000)
  useEffect(() => { if (over) (winner === you ? sounds.won : sounds.lost)() }, [over]) // eslint-disable-line react-hooks/exhaustive-deps

  // On a phone the holes are close together: the nearest one that means something is taken.
  const holes = useMemo(() => SPOTS.map(([x, y], i) => ({ x: x * SPACING, y: y * SPACING, use: !mine ? null : goals.has(i) ? 'land' : movable.has(i) ? 'move' : board[i] === you ? 'stuck' : null })), [mine, goals, movable, board, you])
  const press = (i) => {
    if (!mine || i < 0 || board[i] !== you) return
    if (!movable.has(i)) { sounds.cannot(); scene.current?.no(i); return }
    if (i !== pick) { sounds.lift(); setPick(i) }
  }
  const release = (i, dragged) => {
    if (!mine || pick < 0 || i < 0 || i === pick) return
    if (goals.has(i)) { pulled.current = dragged; send([there[pick], there[i]]) } else if (board[i] === EMPTY) sounds.cannot()
  }

  return (
    <Desk
      box={BOX} spots={SPOTS} find={(x, y) => nearestHole(holes, x * SPACING, y * SPACING)} start={ROWS[13][1]} scene={scene} make={make} state={shown}
      can={(i) => movable.has(i) || goals.has(i)}
      onDown={press} onUp={release}
      label="Star board of Chinese Checkers, 121 holes in 17 rows"
      name={(i) => `${nameOf(i)}, ${COLORS[board[i]]}${goals.has(i) ? (goals.get(i).isJump ? ', you can jump here' : ', you can step here') : movable.has(i) ? ', can move' : ''}`}
    >
      <BoardText label="The board, from the top row down" rows={17} cols={13} cell={(r, c) => (ROWS[r][c] === undefined ? '' : COLORS[board[ROWS[r][c]]])} />
    </Desk>
  )
}

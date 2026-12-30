// Checkers in a room: board and pieces from /arcade on the table of the room, turned
// round for who has the dark ones.
import { useEffect, useMemo, useRef, useState } from 'react'
import { BoardText } from '../../../arcade/BoardTable'
import Desk from '../../../arcade/tabletop/Desk'
import useLater from '../../../arcade/useLater'
import makeScene, { BOX, midOf } from '../../../../pages/arcade/checkers/scene'
import * as sounds from '../../../../pages/arcade/checkers/sounds'
import { EMPTY, N, isHuman, isKing, nameOf } from '../../shared/engines/checkers.js'
import { movesOf } from '../../shared/games/checkers.js'

const PLATE = 96, NONE = [], FREE = { from: -1, via: [] }
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])

export default function View({ table, room, me, send, end, round }) {
  const { view: v, n } = table, you = me < 0 || me === v.first ? 1 : 2, scene = useRef(null), top = useRef(n)
  const board = useMemo(() => v.board, [v.board.join()]) // eslint-disable-line react-hooks/exhaustive-deps -- the server's copy of the same board is not another one
  const [pick, setPick] = useState(FREE) // the piece in the hand, and squares it has to pass
  const mine = room.status === 'playing' && !end && table.turn === me && me >= 0
  const legal = useMemo(() => (mine ? movesOf(v) : NONE), [mine, v])
  const goals = useMemo(() => legal.filter((m) => m.from === pick.from && same(m.path.slice(0, pick.via.length), pick.via)), [legal, pick])
  const must = legal.some((m) => m.captures.length > 0)
  const spots = useMemo(() => Array.from({ length: N * N }, (_, i) => midOf(i, you === 2)), [you])
  const make = useMemo(() => (canvas, box) => makeScene(canvas, box, { bare: true, you, plate: PLATE }), [you])
  const winner = end ? (end.winner < 0 ? 0 : end.winner === v.first ? 1 : 2) : null

  const back = n < top.current, pulled = useRef(false)
  useEffect(() => { top.current = n; setPick(FREE) }, [n, round])
  const shown = useMemo(() => ({
    game: round, board, kind: 'wood', mine, must, pick: pick.from, moves: pick.from < 0 ? legal : goals, back,
    move: v.last && { ...v.last, pulled: v.last.side === you && pulled.current, id: `${round}-${n}` }, over: winner === null ? null : { winner },
  }), [round, n, v, mine, must, pick.from, legal, goals, winner, you]) // eslint-disable-line react-hooks/exhaustive-deps

  const over = useLater(winner !== null, 1000)
  useEffect(() => { if (over) (winner === you ? sounds.won : winner ? sounds.lost : sounds.drawn)() }, [over]) // eslint-disable-line react-hooks/exhaustive-deps

  const own = (i) => board[i] !== EMPTY && isHuman(board[i]) === (you === 1)
  const press = (i) => {
    if (!mine || i < 0 || !own(i)) return
    if (!legal.some((m) => m.from === i)) { sounds.cannot(); scene.current?.no(i); return }
    if (i !== pick.from) { sounds.lift(); setPick({ from: i, via: [] }) }
  }
  const release = (i, dragged) => {
    if (!mine || pick.from < 0 || i < 0 || i === pick.from) return
    const move = goals.find((m) => m.path.at(-1) === i)
    if (move) { pulled.current = dragged; send([move.from, ...move.path]); return }
    if (goals.some((m) => m.path[pick.via.length] === i)) { sounds.lift(); setPick((p) => ({ ...p, via: [...p.via, i] })); return }
    if (board[i] === EMPTY) { sounds.cannot(); if (!dragged) setPick(FREE) }
  }

  const word = (i) => (board[i] === EMPTY ? 'empty' : `${isHuman(board[i]) ? 'red' : 'dark'} ${isKing(board[i]) ? 'king' : 'piece'}`)
  return (
    <Desk
      box={BOX} spots={spots} reach={0.72} start={you === 1 ? 5 * N + 2 : 2 * N + 5} scene={scene} make={make} state={shown}
      can={(i) => mine && (legal.some((m) => m.from === i) || goals.some((m) => m.path.includes(i)))}
      near={(i) => ((Math.floor(i / N) + i) % 2 ? 1 : 1.5)}
      onDown={press} onUp={release}
      label="Board of Checkers, eight by eight squares"
      name={(i) => `${nameOf(i)}, ${word(i)}${goals.some((m) => m.path.at(-1) === i) ? ', you can go here' : legal.some((m) => m.from === i) ? ', can move' : ''}`}
    >
      <BoardText label="The board, from the top row down" rows={N} cols={N} cell={(r, c) => word(you === 1 ? r * N + c : 63 - r * N - c)} />
    </Desk>
  )
}

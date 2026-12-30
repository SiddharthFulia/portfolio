// Reversi in a room: the slab of jade and its stones from /arcade, on the table of the
// room. The bowls stand with their players.
import { useEffect, useMemo, useRef } from 'react'
import { BoardText } from '../../../arcade/BoardTable'
import Desk from '../../../arcade/tabletop/Desk'
import makeScene, { BOX } from '../../../../pages/arcade/reversi/scene'
import * as sounds from '../../../../pages/arcade/reversi/sounds'
import useLater from '../../../arcade/useLater'
import { EMPTY, N, legalMoves, nameOf } from '../../shared/engines/reversi.js'

const SPOTS = Array.from({ length: N * N }, (_, i) => [(i % N) + 0.5, Math.floor(i / N) + 0.5])
const PLATE = 96, NONE = []

export default function View({ table, room, me, send, end, round }) {
  const { view: v, n } = table, you = me < 0 || me === v.first ? 1 : 2, scene = useRef(null), top = useRef(n)
  const mine = room.status === 'playing' && !end && table.turn === me && me >= 0
  const legal = useMemo(() => (mine ? legalMoves(v.board, you) : NONE), [mine, v, you])
  const make = useMemo(() => (canvas, box) => makeScene(canvas, box, { bare: true, you, plate: PLATE }), [you])
  const winner = end ? (end.winner < 0 ? EMPTY : end.winner === v.first ? 1 : 2) : null

  const back = n < top.current
  useEffect(() => { top.current = n }, [n])
  const shown = useMemo(() => ({
    game: round, board: v.board, legal, mine, back, move: v.last && { who: v.last.side, i: v.last.i, flips: v.last.flips, id: `${round}-${n}` },
    thrown: { 1: v.laid[0], 2: v.laid[1] }, over: winner === null ? null : { winner },
  }), [round, n, v, legal, mine, winner]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (v.passed) sounds.pass() }, [v.passed, n])
  const over = useLater(winner !== null, 1100)
  useEffect(() => { if (over) (winner === you ? sounds.won : winner === EMPTY ? sounds.drawn : sounds.lost)() }, [over]) // eslint-disable-line react-hooks/exhaustive-deps

  const word = (i) => (v.board[i] === EMPTY ? 'empty' : v.board[i] === 1 ? 'slate' : 'pearl')
  return (
    <Desk
      box={BOX} spots={SPOTS} reach={0.72} start={3 * N + 2} scene={scene} make={make} state={shown}
      can={(i) => legal.some((m) => m.i === i)}
      onUp={(i) => { if (mine && legal.some((m) => m.i === i)) send(i); else if (mine && i >= 0 && v.board[i] === EMPTY) sounds.cannot() }}
      label="Board of Reversi, eight by eight squares"
      name={(i) => { const m = legal.find((x) => x.i === i); return `${nameOf(i)}, ${word(i)}${m ? `, turns ${m.flips.length}` : ''}` }}
    >
      <BoardText label="The board, from the top row down" rows={N} cols={N} cell={(r, c) => word(r * N + c)} />
    </Desk>
  )
}

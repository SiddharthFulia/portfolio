// Connect Four in a room: the board of /arcade, with the own discs in the hand,
// whichever colour they have this time.
import { useEffect, useRef, useState } from 'react'
import useLater from '../../../arcade/useLater'
import Board, { calm, fallMs } from '../../../../pages/arcade/connect-four/Board'
import { EMPTY, cellsOf, nextRow } from '../../shared/engines/connect-four.js'
import * as sounds from '../../../../pages/arcade/connect-four/sounds'
import '../../../../pages/arcade/connect-four.css'

const NONE = []

export default function View({ table, room, me, send, end, round }) {
  const { view: v, n } = table, you = me < 0 || me === v.first ? 1 : 2
  const [begun, setBegun] = useState(false), [gone, setGone] = useState(null)
  const theirs = useRef(null), was = useRef(null), count = useRef(0)
  const mine = room.status === 'playing' && !end && table.turn === me && me >= 0
  const winner = end ? (end.winner < 0 ? -1 : end.winner === v.first ? 1 : 2) : 0

  // What is different from what the board showed last: a disc fell, was taken back, or a new game began.
  useEffect(() => {
    const before = was.current
    was.current = { round, n, board: v.board }
    if (!before) return
    const left = cellsOf(before.board).filter((d) => v.board[d.i] === EMPTY)
    if (left.length && !calm.matches) setGone({ id: ++count.current, is: before.round === round ? 'up' : 'pour', list: left.map((d) => ({ ...d, w: Math.random() })) })
    if (left.length) { if (before.round === round) sounds.undo(); else sounds.pour(left.length) } else if (n > before.n && v.last >= 0) sounds.fall(v.last % 7, v.board[v.last] === you, calm.matches ? 0 : fallMs(Math.floor(v.last / 7)))
  }, [round, n, v, you])
  useEffect(() => {
    if (!gone) return undefined
    const t = setTimeout(() => setGone(null), 1600)
    return () => clearTimeout(t)
  }, [gone])

  // The other one holds a disc as long as it is their turn.
  const waits = table.turn >= 0 && !mine && room.status === 'playing' && !end
  useEffect(() => {
    if (!waits) { theirs.current?.(null); return undefined }
    const t = setTimeout(() => theirs.current?.(v.last < 0 ? 3 : v.last % 7), 520)
    return () => clearTimeout(t)
  }, [waits, v])

  const over = useLater(Boolean(winner), 900)
  useEffect(() => { if (over) (winner < 0 ? sounds.drawn : winner === you ? sounds.won : sounds.lost)() }, [over]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!v.line) return undefined
    const timers = [0, 1, 2, 3].map((i) => setTimeout(() => sounds.lit(i, winner === you), 480 + i * 130))
    return () => timers.forEach(clearTimeout)
  }, [v.line]) // eslint-disable-line react-hooks/exhaustive-deps

  const press = (col) => { if (mine && nextRow(v.board, col) >= 0 && send(col)) setBegun(true) }
  return <Board board={v.board} mine={mine} winner={winner} winLine={v.line} lastMove={v.last} gone={gone} threats={NONE} fresh={!begun && n < 2} theirs={theirs} onPress={press} you={you} words={me < 0 ? ['gold', 'red'] : ['yours', 'theirs']} />
}

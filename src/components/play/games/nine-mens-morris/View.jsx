// Nine Men's Morris in a room: the carved stone and its gems from /arcade, on the table
// of the room. The stones still to be laid lie with their players.
import { useEffect, useMemo, useRef, useState } from 'react'
import { BoardText } from '../../../arcade/BoardTable'
import Desk from '../../../arcade/tabletop/Desk'
import useLater from '../../../arcade/useLater'
import makeScene, { BOX } from '../../../../pages/arcade/nine-mens-morris/scene'
import * as sounds from '../../../../pages/arcade/nine-mens-morris/sounds'
import { EMPTY, MILLS, NODE_POS, isMillFormed, nameOf } from '../../shared/engines/nine-mens-morris.js'
import { movesOf } from '../../shared/games/nine-mens-morris.js'

const PLATE = 96, NONE = []
const ROWS = Array.from({ length: 7 }, (_, y) => Array.from({ length: 7 }, (_, x) => NODE_POS.findIndex(([a, b]) => a === x && b === y)))

export default function View({ table, room, me, send, end, round }) {
  const { view: v, n } = table, { board } = v, you = me < 0 || me === v.first ? 1 : 2, scene = useRef(null), top = useRef(n), pulled = useRef(false)
  const [pick, setPick] = useState(-1)
  const mine = room.status === 'playing' && !end && table.turn === me && me >= 0
  const take = mine && Boolean(v.mustRemove), placing = v.placed[you === 1 ? 'human' : 'ai'] < 9
  const legal = useMemo(() => (mine ? movesOf(v) : NONE), [mine, v])
  const free = useMemo(() => legal.filter((m) => m.length === 1 || m[0] === pick).map((m) => m.at(-1)), [legal, pick])
  const movable = useMemo(() => [...new Set(legal.filter((m) => m.length === 2).map((m) => m[0]))], [legal])
  const make = useMemo(() => (canvas, box) => makeScene(canvas, box, { bare: true, you, plate: PLATE }), [you])
  const winner = end ? (end.winner < 0 ? 0 : end.winner === v.first ? 1 : 2) : null

  const back = n < top.current
  useEffect(() => { top.current = n; setPick(-1) }, [n, round])
  const mills = useMemo(() => MILLS.flatMap((_, mi) => [1, 2].filter((side) => isMillFormed(board, mi, side)).map((side) => [mi, side])), [board])
  const shown = useMemo(() => ({
    game: round, step: n, board, placed: [v.placed.human, v.placed.ai], does: v.does && { ...v.does, pulled: v.does.side === you && v.does.type === 'move' && pulled.current },
    mills, mine, placing, free, movable, pick, take, last: v.last, back, over: winner === null ? null : { winner },
  }), [round, n, v, mills, mine, placing, free, movable, pick, take, winner, you]) // eslint-disable-line react-hooks/exhaustive-deps

  const over = useLater(winner !== null, 1000)
  useEffect(() => { if (over) (winner === you ? sounds.won : winner ? sounds.lost : sounds.drawn)() }, [over]) // eslint-disable-line react-hooks/exhaustive-deps

  const refuse = (i) => { sounds.cannot(); scene.current?.no(i) }
  const press = (i) => {
    if (!mine || take || placing || i < 0 || board[i] !== you) return
    if (!movable.includes(i)) { refuse(i); return }
    if (i !== pick) { sounds.lift(); setPick(i) }
  }
  const release = (i, dragged) => {
    if (!mine || i < 0) return
    if (take || placing) { if (free.includes(i)) send([i]); else if (!take || board[i] === 3 - you) refuse(i); return }
    if (pick < 0 || i === pick) return
    if (free.includes(i)) { pulled.current = dragged; send([pick, i]) } else if (board[i] === EMPTY) { sounds.cannot(); if (!dragged) setPick(-1) }
  }

  const word = (i) => (board[i] === EMPTY ? 'free' : board[i] === 1 ? 'orange' : 'blue')
  return (
    <Desk
      box={BOX} spots={NODE_POS} reach={0.62} start={17} scene={scene} make={make} state={shown}
      can={(i) => free.includes(i) || movable.includes(i)}
      near={(i) => (free.includes(i) ? 0.8 : 1)}
      onDown={press} onUp={release}
      label="Board of Nine Men's Morris, 24 points on three nested squares"
      name={(i) => `${nameOf(i)}, ${word(i)}${free.includes(i) ? (take ? ', you can take it' : ', you can go here') : movable.includes(i) ? ', can move' : ''}`}
    >
      <BoardText label="The board, from the top row down" rows={7} cols={7} cell={(r, c) => (ROWS[r][c] < 0 ? '' : word(ROWS[r][c]))} />
    </Desk>
  )
}

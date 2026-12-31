// Chess in a room: the board of /chess, with its colours and the pieces chosen there.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import 'chessground/assets/chessground.base.css'
import 'chessground/assets/chessground.brown.css'
import ChessBoard from '../../../chess/ChessBoard'
import Promotion from '../../../chess/Promotion'
import usePieceSet from '../../../chess/usePieceSet'
import useLater from '../../../arcade/useLater'
import { chessOf } from '../../shared/games/chess.js'
import Aside from '../../tables/Aside'
import { chosenPieces } from './pieces'
import Sheet from './Sheet'
import * as sounds from './sounds'

const squares = (m) => (m ? [m.slice(0, 2), m.slice(2, 4)] : undefined)

export default function View({ table, room, me, send, end, round }) {
  const { view: v, n } = table, white = me < 0 || me === v.first, colour = white ? 'white' : 'black'
  const [set] = useState(chosenPieces), [ask, setAsk] = useState(null), [sync, setSync] = useState(0)
  const [ply, setPly] = useState(null) // an earlier move somebody looks at, null: the game itself
  usePieceSet(set)
  const mine = room.status === 'playing' && !end && table.turn === me && me >= 0

  const now = useMemo(() => chessOf(v), [v.fen, v.since.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const then = useMemo(() => {
    if (ply === null || ply >= v.sans.length) return null
    const chess = new Chess()
    let last
    for (const san of v.sans.slice(0, ply)) last = chess.move(san)
    return { chess, last: last && [last.from, last.to] }
  }, [ply, v.sans])
  useEffect(() => { setPly(null); setAsk(null) }, [n, round])

  // A sound for every new move, also when the tab is in the background.
  const heard = useRef({ round, n })
  useEffect(() => {
    const was = heard.current
    heard.current = { round, n }
    if (was.round === round && n > was.n && v.sans.length) sounds.move(v.sans.at(-1), v.sans.length % 2 === 1, table.turn === me ? 160 : 0)
  }, [round, n]) // eslint-disable-line react-hooks/exhaustive-deps

  const winner = end && (end.winner < 0 ? null : end.winner === v.first ? 'white' : 'black')
  const result = useMemo(() => end && { id: `${round}`, kind: winner ? 'mate' : 'draw', winner, cheer: end.winner === me && me >= 0 }, [end, round, winner, me])
  const over = useLater(Boolean(end), 700)
  useEffect(() => { if (over && end) (end.winner < 0 ? sounds.drawn : end.winner === me || me < 0 ? sounds.won : sounds.lost)() }, [over]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (m) => { if (!send(m)) setSync((s) => s + 1) }
  const moved = (from, to) => {
    const piece = now.get(from)
    if (piece?.type === 'p' && (to[1] === '8' || to[1] === '1')) setAsk({ from, to }); else go(from + to)
  }

  return (
    <div className="chess-place">
      <ChessBoard
        chess={then?.chess ?? now} fen={then ? then.chess.fen() : v.fen} lastMove={then ? then.last : squares(v.last)}
        orientation={colour} movableColor={mine && !then ? colour : null} onMove={moved}
        setupKey={round} syncKey={sync} result={then ? null : result} label={`Chess board, ${colour} at the bottom`}
      />
      {ask && <Promotion to={ask.to} color={colour} orientation={colour} pieceSet={set} onPick={(p) => { setAsk(null); go(ask.from + ask.to + p) }} onCancel={() => { setAsk(null); setSync((s) => s + 1) }} />}
      <Aside><Sheet sans={v.sans} ply={then ? ply : null} names={[0, 1].map((i) => room.seats[i ? 1 - v.first : v.first]?.name || ['White', 'Black'][i])} onPly={setPly} /></Aside>
    </div>
  )
}

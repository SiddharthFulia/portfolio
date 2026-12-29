// Chessground board wrapper. Owns the cg instance lifecycle and keeps it
// synced with the chess.js state passed in via props. Chessground moves the
// pieces; boardFx.js adds lift, captures, check and finales on top.
//
// Props:
//   chess        — chess.js Chess instance (single source of truth for moves)
//   fen          — string — pushed to cg on change (keeps the visual board honest)
//   orientation  — 'white' | 'black'
//   movableColor — 'white' | 'black' | null (null = view-only)
//   premoveColor — side that may queue a move while it waits (optional)
//   onMove       — (from, to) => void called after a legal user move
//   lastMove     — [from, to] squares to highlight (optional)
//   candidateMoves — UCI moves in ranked order; the first three become arrows
//   dropSquares / onSquareClick — Crazyhouse reserve drops (optional)
//   variant      — picks the effects (atomic blast, hill, finish line …)
//   setupKey     — changes when a new game is put on the board: the pieces
//                  glide to their new squares and the rest drops in
//   syncKey      — change it to put the pieces back after a refused move
//   entrance     — play the opening entrance on mount
//   quick        — bullet: shorter glides, fewer particles
//   result       — { id, kind, winner, cheer, quiet } once the game is over
//   checksGiven  — Three-check: how many checks the last mover has given
//   label        — accessible name of the board
//   apiRef       — receives { look(square | null), good(square), bad(square) }

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chessground } from 'chessground'
// Board colours, square states and effect layers — pure CSS on top of
// chessground.base/brown.css; zero logic.
import './chess-theme.css'
// chess.js v1+ moved SQUARES from an instance property to a named module
// export. Old v0.x code (`chess.SQUARES`) throws 'is not iterable' here.
import { SQUARES } from 'chess.js'
import BoardArrows from './BoardArrows'
import useBoardLook from './boardLook'
import { createFx, prefersStill } from './boardFx'
import { describeMove, placement } from '../../lib/chessTrack'
import { variantHue } from './variants'

// chess.js .moves({square, verbose:true}) → chessground destination Map.
// For variant games (chessops-backed adapter), .cgDests() already returns
// a chessground-shaped Map directly — skip the per-square walk in that case.
function buildDests(chess) {
  const dests = new Map()
  if (!chess) return dests
  if (typeof chess.cgDests === 'function') {
    return chess.cgDests()
  }
  for (const m of chess.moves({ verbose: true })) {
    if (dests.has(m.from)) dests.get(m.from).push(m.to)
    else dests.set(m.from, [m.to])
  }
  return dests
}

const HILL = ['d4', 'e4', 'd5', 'e5']
const GLIDE_HOME = 420
const DEFAULT_GLIDE = 180

// Long moves take a little longer, short ones are nearly instant.
function glideFor(squares, quick) {
  if (quick) return 110
  if (squares?.length !== 2) return DEFAULT_GLIDE
  const [a, b] = squares
  const far = Math.hypot(a.charCodeAt(0) - b.charCodeAt(0), a.charCodeAt(1) - b.charCodeAt(1))
  return Math.min(260, 140 + far * 18)
}

const squareAt = (col, row, orientation) => (orientation === 'white'
  ? SQUARES[row * 8 + col] : SQUARES[(7 - row) * 8 + (7 - col)])
const spot = (key, orientation) => {
  const x = key.charCodeAt(0) - 97
  const y = key.charCodeAt(1) - 49
  return orientation === 'white' ? [x, 7 - y] : [7 - x, y]
}

export default function ChessBoard({
  chess, fen, orientation = 'white', movableColor, premoveColor = null, onMove,
  candidateMoves, lastMove, dropSquares, onSquareClick,
  variant = 'standard', setupKey = 0, syncKey = 0, entrance = true, quick = false,
  result = null, checksGiven = null, label = 'Chess board', apiRef,
}) {
  const look = useBoardLook()
  const frameRef = useRef(null)
  const elRef = useRef(null)
  const underRef = useRef(null)
  const overRef = useRef(null)
  const eyeRef = useRef(null)
  const cgRef = useRef(null)
  const fxRef = useRef(null)
  // Pieces of the position on show, for "what did this move do?".
  const shownRef = useRef({ fen: null, setupKey, pieces: null })
  // The user's own last move: chessground has already carried that piece.
  const byHandRef = useRef(null)
  const [cursor, setCursor] = useState(null)
  const byPointer = useRef(false)

  // Latest props for chessground's callbacks and the effects.
  const live = useRef({})
  live.current = { onMove, onSquareClick, orientation, dropSquares }

  const candidates = (candidateMoves || []).slice(0, 3).join(' ')
  const arrows = useMemo(() => candidates.split(' ').filter(Boolean), [candidates])
  const lastKey = (lastMove || []).join('')
  const dropKey = (dropSquares || []).join('')

  const userMoved = useCallback((from, to) => {
    byHandRef.current = { from, to, dragged: !!cgRef.current?.state.stats.dragged }
    live.current.onMove?.(from, to)
  }, [])

  // Init once on mount, destroy on unmount.
  useEffect(() => {
    if (!elRef.current || cgRef.current) return
    const frame = frameRef.current
    cgRef.current = Chessground(elRef.current, {
      fen,
      orientation,
      coordinates: true,
      addDimensionsCssVarsTo: frame,
      movable: { free: false, color: movableColor, dests: buildDests(chess), events: { after: userMoved } },
      draggable: { showGhost: true, deleteOnDropOff: false },
      animation: { enabled: !prefersStill(), duration: DEFAULT_GLIDE },
      highlight: { lastMove: true, check: true },
      drawable: { enabled: true, visible: true },
      events: { select: (key) => live.current.onSquareClick?.(key) },
    })
    fxRef.current = createFx({
      frame, under: underRef.current, over: overRef.current,
      board: () => elRef.current?.querySelector('cg-board'),
      white: () => live.current.orientation === 'white',
    })
    shownRef.current = { fen, setupKey, pieces: placement(fen) }
    if (entrance) fxRef.current.enter(variant)
    // Chessground remembers where the board is on screen. Anything above it
    // can change height, so look again whenever a hand comes down on it —
    // and end the entrance: the player is ready.
    const down = () => {
      cgRef.current?.state.dom.bounds.clear()
      fxRef.current?.finishEntrance()
    }
    frame.addEventListener('mousedown', down, true)
    frame.addEventListener('touchstart', down, { capture: true, passive: true })
    return () => {
      frame.removeEventListener('mousedown', down, true)
      frame.removeEventListener('touchstart', down, true)
      fxRef.current?.clear()
      cgRef.current?.destroy?.()
      cgRef.current = null
      fxRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync state from React → chessground on every change.
  useEffect(() => {
    const cg = cgRef.current
    const fx = fxRef.current
    if (!cg || !chess) return
    const shown = shownRef.current
    const fresh = shown.setupKey !== setupKey
    const next = placement(fen)
    const byHand = byHandRef.current
    byHandRef.current = null
    const mine = byHand && lastMove?.[0] === byHand.from
    const event = !fresh && shown.fen !== fen ? describeMove(shown.pieces, next, lastMove) : null
    const glide = fresh ? GLIDE_HOME : event ? glideFor(lastMove, quick) : DEFAULT_GLIDE

    if (fresh || shown.fen !== fen) fx.clear()
    const before = fresh ? new Set(elRef.current.querySelector('cg-board').children) : null
    if (fresh) { cg.cancelPremove(); cg.state.drawable.shapes = [] }

    cg.set({
      fen,
      orientation,
      animation: { duration: glide },
      turnColor: chess.turn() === 'w' ? 'white' : 'black',
      check: chess.inCheck(),
      movable: {
        color: movableColor || premoveColor,
        dests: movableColor ? buildDests(chess) : new Map(),
        events: { after: userMoved },
      },
      premovable: { enabled: !!premoveColor },
      highlight: { custom: new Map((dropSquares || []).map(sq => [sq, 'move-dest'])) },
      lastMove: lastMove || undefined,
    })
    shownRef.current = { fen, setupKey, pieces: next }

    if (fresh) {
      requestAnimationFrame(() => fxRef.current?.enter(variant, before))
    } else if (event) {
      fx.move(event, {
        variant, quick,
        glide: mine && byHand.dragged ? 0 : glide,
        trailed: !mine,
        check: cg.state.check,
        hue: variantHue(variant),
      })
      if (checksGiven && cg.state.check) fx.count(cg.state.check, checksGiven)
    }
    // A move queued while the other side was thinking goes out right away.
    if (movableColor && cg.state.premovable.current) {
      const id = requestAnimationFrame(() => cgRef.current?.playPremove())
      return () => cancelAnimationFrame(id)
    }
    // lastMove / dropSquares are compared by content through their keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, orientation, movableColor, premoveColor, chess, lastKey, dropKey, setupKey, syncKey])

  // The finale, once per result. Coming back to a finished position only lays
  // the king down again.
  const resultId = result?.id
  const seenResults = useRef(new Set())
  useEffect(() => {
    if (!result || !fxRef.current) return
    const quiet = result.quiet || seenResults.current.has(resultId)
    const pieces = shownRef.current.pieces || placement(fen)
    const kings = [...pieces].filter(([, p]) => p.role === 'king')
    const loser = result.winner ? (result.winner === 'white' ? 'black' : 'white') : null
    const kingOf = (color) => kings.find(([, p]) => p.color === color)?.[0]
    const centre = ['koth', 'racingKings', 'antichess', 'atomic'].includes(variant) ? kingOf(result.winner) : null
    const id = setTimeout(() => { seenResults.current.add(resultId); fxRef.current?.finale({
      quiet,
      kind: result.winner ? result.kind : 'draw',
      winner: result.winner,
      cheer: result.cheer,
      fallen: loser && kingOf(loser),
      from: centre || undefined,
      kings: kings.map(([k]) => k),
    }) }, quiet || prefersStill() ? 0 : 160)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultId])

  // Small imperative surface: these must not re-render the page.
  useEffect(() => {
    if (!apiRef) return
    apiRef.current = {
      look(key) {
        const eye = eyeRef.current
        if (!eye) return
        if (key) {
          const [x, y] = spot(key, live.current.orientation)
          eye.style.transform = `translate(${x * 100}%, ${y * 100}%)`
        }
        eye.dataset.on = key ? 'true' : 'false'
      },
      // After the move itself is drawn, which clears older effects.
      good: (key, big, streak) => setTimeout(() => fxRef.current?.good(key, big, streak), 60),
      bad: (key) => fxRef.current?.bad(key),
    }
    return () => { apiRef.current = null }
  }, [apiRef])

  // ── Keyboard: arrows walk, Enter or Space picks up and puts down. ──
  const onKeyDown = (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    const here = cursor || (orientation === 'white' ? 'e2' : 'e7')
    if (step) {
      // Focused by a click: the arrows belong to the page, which steps through
      // the moves with them.
      if (byPointer.current) return
      e.preventDefault()
      const [x, y] = spot(here, orientation)
      setCursor(cursor
        ? squareAt(Math.min(7, Math.max(0, x + step[0])), Math.min(7, Math.max(0, y + step[1])), orientation)
        : here)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setCursor(here)
      fxRef.current?.finishEntrance()
      if (live.current.dropSquares?.length) live.current.onSquareClick?.(here)
      else cgRef.current?.selectSquare(here)
    } else if (e.key === 'Escape' && cgRef.current?.state.selected) {
      e.preventDefault()
      cgRef.current.selectSquare(null)
    }
  }
  const under = cursor || (orientation === 'white' ? 'e2' : 'e7')
  const [cx, cy] = spot(under, orientation)
  const standing = chess?.get?.(under)
  const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

  // Antichess: the pieces that must take, marked while it is your move.
  const forced = useMemo(() => {
    if (variant !== 'antichess' || !chess || !movableColor) return []
    const taken = [...buildDests(chess)].filter(([, tos]) => tos.some(to => chess.get(to)))
    return taken.map(([from]) => from)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, chess, fen, movableColor])
  const tiles = variant === 'koth' ? HILL.map(k => [k, 'hill'])
    : variant === 'racingKings' ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(f => [`${f}8`, 'finish'])
    : forced.map(k => [k, 'forced'])

  return (
    <div
      ref={frameRef}
      className="gb-frame"
      data-board={look}
      style={{ '--hue': variantHue(variant) }}
      tabIndex={0}
      role="application"
      aria-label={`${label}. Arrow keys move the cursor, Enter picks a piece up and puts it down.`}
      onKeyDown={onKeyDown}
      onPointerDownCapture={() => { byPointer.current = true; setCursor(null) }}
      onBlur={() => { byPointer.current = false }}
    >
      <div ref={elRef} className="w-full aspect-square cg-wrap" />
      <div ref={underRef} className="gb-layer gb-under" aria-hidden>
        {tiles.map(([key, cls]) => {
          const [x, y] = spot(key, orientation)
          return <i key={`${cls}-${key}`} className={`gb-tile ${cls}`} style={{
            left: `${x * 12.5}%`,
            top: cls === 'finish' && orientation === 'white' ? `${(y + 1) * 12.5 - 3}%` : `${y * 12.5}%`,
          }} />
        })}
        <i ref={eyeRef} className="gb-eye" />
      </div>
      <div ref={overRef} className="gb-layer gb-over" aria-hidden>
        <BoardArrows moves={arrows} orientation={orientation} />
        <i className="gb-cursor" style={{ transform: `translate(${cx * 100}%, ${cy * 100}%)` }} />
      </div>
      <span className="sr-only" aria-live="polite">
        {cursor ? `${cursor}${standing ? `, ${standing.color === 'w' ? 'white' : 'black'} ${NAMES[standing.type]}` : ', empty'}` : ''}
      </span>
    </div>
  )
}

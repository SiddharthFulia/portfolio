// Chessground board wrapper. Owns the cg instance lifecycle and keeps it
// synced with the chess.js state passed in via props.
//
// Props:
//   chess        — chess.js Chess instance (single source of truth for moves)
//   fen          — string — pushed to cg on change (keeps the visual board honest)
//   orientation  — 'white' | 'black'
//   movableColor — 'white' | 'black' | null (null = view-only)
//   onMove       — (from, to) => void called after a legal user move
//   lastMove     — [from, to] squares to highlight (optional)
//   dropSquares / onSquareClick — Crazyhouse reserve drops (optional)

import { useEffect, useRef } from 'react'
import { Chessground } from 'chessground'
// Token-driven board skin — light board on light theme, dark on dark.
// Pure CSS overrides on top of chessground.base/brown.css; zero logic.
import './chess-theme.css'
// chess.js v1+ moved SQUARES from an instance property to a named module
// export. Old v0.x code (`chess.SQUARES`) throws 'is not iterable' here.
import { SQUARES } from 'chess.js'

// chess.js .moves({square, verbose:true}) → chessground destination Map.
// For variant games (chessops-backed adapter), .cgDests() already returns
// a chessground-shaped Map directly — skip the per-square walk in that case.
function buildDests(chess) {
  const dests = new Map()
  if (!chess) return dests
  if (typeof chess.cgDests === 'function') {
    return chess.cgDests()
  }
  for (const sq of SQUARES) {
    const moves = chess.moves({ square: sq, verbose: true })
    if (moves.length) dests.set(sq, moves.map(m => m.to))
  }
  return dests
}

// Build chessground shape objects from a list of UCI moves. Top-ranked
// move gets the strongest colour; opacity drops per rank so the user can
// see at a glance which alternative is the engine's preference.
const ARROW_BRUSHES = ['green', 'paleGreen', 'blue']   // chessground built-in colour names
function uciToShape(uci, brushIdx) {
  return {
    orig: uci.slice(0, 2),
    dest: uci.slice(2, 4),
    brush: ARROW_BRUSHES[brushIdx] || 'paleBlue',
  }
}

export default function ChessBoard({
  chess, fen, orientation = 'white', movableColor, onMove,
  // candidateMoves — array of UCI strings, in ranked order. Top-3 are
  // drawn as arrows with descending intensity.
  candidateMoves = [],
  // layoutKey — bump from parent when surrounding layout shifts (clocks
  // appearing, fullscreen toggle, sidebar collapse). Triggers a
  // chessground.redrawAll() so click hitboxes stay aligned with the
  // visible pieces. Without this, clicks land on the OLD square positions
  // and the user 'selects rook' when hovering knight.
  layoutKey,
  // lastMove — [from, to] of the latest ply. chessground only tracks moves
  // made on the board itself, so engine / opponent replies need this.
  lastMove,
  // Crazyhouse drops: legal target squares to dot, and a click callback.
  dropSquares,
  onSquareClick,
}) {
  const elRef = useRef(null)
  const cgRef = useRef(null)
  // Hold the latest onMove in a ref so the chessground events callback
  // doesn't capture a stale closure when the parent re-renders.
  const onMoveRef = useRef(onMove)
  useEffect(() => { onMoveRef.current = onMove }, [onMove])
  const onSquareClickRef = useRef(onSquareClick)
  useEffect(() => { onSquareClickRef.current = onSquareClick }, [onSquareClick])

  // Init once on mount, destroy on unmount.
  useEffect(() => {
    if (!elRef.current || cgRef.current) return
    cgRef.current = Chessground(elRef.current, {
      fen,
      orientation,
      coordinates: true,
      movable: {
        free: false,
        color: movableColor,
        dests: buildDests(chess),
        events: {
          // chessground calls (from, to, metadata) — promotion handled by
          // auto-queening in chess.js (caller's onMove can override).
          after: (from, to) => onMoveRef.current?.(from, to),
        },
      },
      draggable: { showGhost: true, deleteOnDropOff: false },
      animation: { enabled: true, duration: 180 },
      highlight: { lastMove: true, check: true },
      drawable: { enabled: true, visible: true },
      events: { select: (key) => onSquareClickRef.current?.(key) },
    })
    return () => {
      cgRef.current?.destroy?.()
      cgRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Whenever the parent says the layout shifted (clocks toggled,
  // fullscreen on/off, sidebar collapse), force chessground to recompute
  // its bounding rect — otherwise the cached square offsets misalign with
  // the visible pieces and clicks land on the wrong square.
  useEffect(() => {
    if (!cgRef.current) return
    // requestAnimationFrame so the layout has committed before redraw.
    const id = requestAnimationFrame(() => cgRef.current?.redrawAll?.())
    return () => cancelAnimationFrame(id)
  }, [layoutKey])

  // The board is now sized from the viewport (min of width / height-chrome),
  // so a window resize changes its box without any React re-render. Recompute
  // chessground's cached bounds on resize or hitboxes drift off the squares.
  useEffect(() => {
    let raf = 0
    const onResize = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => cgRef.current?.redrawAll?.())
    }
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  // Sync state from React → chessground on every change.
  useEffect(() => {
    const cg = cgRef.current
    if (!cg || !chess) return
    const autoShapes = (candidateMoves || []).slice(0, 3).map(uciToShape)
    cg.set({
      fen,
      orientation,
      turnColor: chess.turn() === 'w' ? 'white' : 'black',
      check: chess.inCheck(),
      movable: {
        color: movableColor,
        dests: movableColor ? buildDests(chess) : new Map(),
        events: {
          after: (from, to) => onMoveRef.current?.(from, to),
        },
      },
      drawable: { autoShapes },
      highlight: { custom: new Map((dropSquares || []).map(sq => [sq, 'move-dest'])) },
      ...(lastMove !== undefined && { lastMove }),
    })
  }, [fen, orientation, movableColor, chess, candidateMoves, lastMove, dropSquares])

  return <div ref={elRef} className="w-full aspect-square cg-wrap" />
}

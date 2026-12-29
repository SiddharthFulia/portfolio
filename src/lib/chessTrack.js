// What changed between two positions, and where each single piece went.
//
// The board effects, the small moving boards and the 3D shape of a game all
// need more than a FEN: they need to know that this rook is the same rook that
// stood on a1. Everything here is plain data, no DOM.

import { read } from 'chessground/fen'
import { Chess } from 'chess.js'
import { buildVariantGame, uciToMove } from './variantGame'

/** FEN → Map('e4' → { role, color, promoted? }). Reserves ("[Qp]") are skipped. */
export const placement = (fen) => read(fen || '')

const same = (a, b) => a && b && a.role === b.role && a.color === b.color
const file = (key) => key.charCodeAt(0) - 97
const rank = (key) => key.charCodeAt(1) - 49

/** Squares a move touches. A Crazyhouse drop ('P@e4') has only a target. */
export const uciSquares = (uci) => (!uci ? null
  : uci[1] === '@' ? [uci.slice(2, 4)] : [uci.slice(0, 2), uci.slice(2, 4)])

/**
 * Match the pieces of two positions. `squares` is the move that was played, so
 * the piece on it is matched first and look-alikes are not mixed up.
 * → { moved: [[from, to]], died: [key], born: [key] }
 */
export function matchPieces(prev, next, squares) {
  const missing = new Map()
  const news = new Map()
  for (const [key, piece] of prev) if (!same(piece, next.get(key))) missing.set(key, piece)
  for (const [key, piece] of next) if (!same(piece, prev.get(key))) news.set(key, piece)
  const moved = []
  const [from, to] = squares?.length === 2 ? squares : []
  // The mover first: its role may change (promotion), its colour can't.
  if (from && missing.get(from) && news.get(to)?.color === missing.get(from).color) {
    moved.push([from, to])
    missing.delete(from); news.delete(to)
  }
  for (const [key, piece] of news) {
    let best = null
    for (const [k, p] of missing) {
      if (!same(p, piece)) continue
      const d = (file(k) - file(key)) ** 2 + (rank(k) - rank(key)) ** 2
      if (!best || d < best.d) best = { k, d }
    }
    if (best) { moved.push([best.k, key]); missing.delete(best.k); news.delete(key) }
  }
  return { moved, died: [...missing.keys()], born: [...news.keys()] }
}

/**
 * Describe the move that led from one position to the next, or null when the
 * step was not that move (a takeback, a new game, a loaded position).
 */
export function describeMove(prev, next, squares) {
  if (!squares?.length || !prev?.size) return null
  if (squares.length === 1) {
    const piece = next.get(squares[0])
    return piece && !prev.get(squares[0]) ? { to: squares[0], piece, drop: true, lost: [] } : null
  }
  const [from, to] = squares
  const piece = prev.get(from)
  if (!piece || same(next.get(from), piece)) return null
  const { moved, died } = matchPieces(prev, next, squares)
  const landed = next.get(to)
  const own = moved.find(([a]) => a === from)
  // An atomic capture takes the capturing piece with it, so nobody lands.
  if (!own && landed) return null
  if (!own && !died.includes(from)) return null
  const target = prev.get(to)
  const lost = died.filter(k => k !== from).map(key => ({ key, piece: prev.get(key) }))
  return {
    from, to, piece,
    lands: own ? own[1] : null,
    castle: piece.role === 'king' && moved.length > 1,
    // The square where something was taken: the target, or the pawn next to it.
    capture: target && target.color !== piece.color ? to : (piece.role === 'pawn' && lost.length === 1 ? lost[0].key : null),
    promotion: own && landed && landed.role !== piece.role ? landed.role : null,
    lost,
    blast: !own,
  }
}

/** Fresh rules for a mode: chess.js for the standard board, chessops for the rest. */
export function gameFor(mode, startFen) {
  if (!mode || mode === 'standard' || mode === 'offline') return new Chess(startFen || undefined)
  return buildVariantGame(mode, startFen)
}

/** Replay a UCI list into the positions it passes through, start included. */
export function positionsOf({ mode, startFen, moves }) {
  const out = []
  try {
    const game = gameFor(mode, startFen)
    if (!game) return out
    out.push({ fen: game.fen(), uci: null, san: null, check: false })
    for (const uci of moves || []) {
      const move = game.move(uciToMove(uci))
      if (!move) break
      out.push({ fen: game.fen(), uci, san: move.san, check: game.inCheck() })
    }
  } catch { /* stop at the first move the rules refuse */ }
  return out
}

/** SAN list → UCI list (standard chess). */
export function sanToUci(sans) {
  const game = new Chess()
  try { for (const san of sans) game.move(san) } catch { /* keep what parsed */ }
  return game.history({ verbose: true }).map(m => m.from + m.to + (m.promotion || ''))
}

/**
 * Follow every piece through a game.
 * → [{ id, color, role, stops: [{ ply, key }], died: ply | null, promoted: [{ ply, role }] }]
 */
export function followPieces(positions) {
  const pieces = []
  const at = new Map()
  const add = (key, piece, ply) => {
    const p = { id: pieces.length, color: piece.color, role: piece.role, stops: [{ ply, key }], died: null, promoted: [] }
    pieces.push(p)
    at.set(key, p)
  }
  let prev = placement(positions[0]?.fen)
  for (const [key, piece] of prev) add(key, piece, 0)
  for (let ply = 1; ply < positions.length; ply++) {
    const next = placement(positions[ply].fen)
    const { moved, died, born } = matchPieces(prev, next, uciSquares(positions[ply].uci))
    for (const key of died) { const p = at.get(key); if (p) p.died = ply; at.delete(key) }
    const lifted = moved.map(([a, b]) => { const p = at.get(a); at.delete(a); return [p, b] })
    for (const [p, key] of lifted) {
      if (!p) continue
      p.stops.push({ ply, key })
      const role = next.get(key).role
      if (role !== (p.promoted.at(-1)?.role ?? p.role)) p.promoted.push({ ply, role })
      at.set(key, p)
    }
    for (const key of born) add(key, next.get(key), ply)
    prev = next
  }
  return pieces
}

const VALUE = { pawn: 1, knight: 3, bishop: 3, rook: 5, queen: 9, king: 0 }
const ORDER = ['queen', 'rook', 'bishop', 'knight', 'pawn']

/** What each side has lost since the start, and who is ahead on material. */
export function materialOf(startFen, fen) {
  const count = (map) => {
    const c = { white: {}, black: {} }
    for (const p of map.values()) c[p.color][p.role] = (c[p.color][p.role] || 0) + 1
    return c
  }
  const a = count(placement(startFen))
  const b = count(placement(fen))
  const lost = { white: [], black: [] }
  const total = { white: 0, black: 0 }
  for (const side of ['white', 'black']) {
    let promoted = 0
    for (const role of ORDER) {
      const had = a[side][role] || 0
      const has = b[side][role] || 0
      total[side] += has * VALUE[role]
      if (role !== 'pawn') promoted += Math.max(0, has - had)
      const gone = Math.max(0, had - has - (role === 'pawn' ? promoted : 0))
      for (let i = 0; i < gone; i++) lost[side].push(role)
    }
  }
  return { lost, lead: total.white - total.black }
}

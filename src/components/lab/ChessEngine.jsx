import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  WHITE, BLACK, EMPTY, KNIGHT, BISHOP, ROOK, QUEEN, KING, PIECE_CHARS_W, PIECE_CHARS_B, PIECE_VAL, SQ120,
  createBoard, countPosition, positionKey, makeMove, undoMove, generateLegalMoves, isInCheck, evaluate,
  orderMoves, alphaBeta, searchBestMove, moveToAlg, cloneState,
} from './chessSearch'

// ─── Piece theme catalog ─────────────────────────────────────────────
// Each theme returns CSS styles applied to the rendered piece span. Glyphs
// stay as standard unicode (same chars on every theme) — what changes is
// stroke / fill / shadow / colour so users get visual variety without
// shipping SVG asset packs. Add more themes by adding entries here.
const PIECE_THEMES = {
  classic: {
    label: 'Classic',
    desc: 'Standard unicode pieces',
    white: { color: '#ffffff', textShadow: '0 1px 2px rgba(0,0,0,0.5), 0 0 1px rgba(0,0,0,0.8)' },
    black: { color: '#1a1a1a', textShadow: '0 1px 2px rgba(0,0,0,0.4)' },
  },
  outlined: {
    label: 'Outlined',
    desc: 'Stroked silhouettes',
    white: { color: 'transparent', WebkitTextStroke: '1.5px #f1f5f9', textShadow: '0 2px 4px rgba(0,0,0,0.4)' },
    black: { color: 'transparent', WebkitTextStroke: '1.5px #0f172a', textShadow: '0 2px 4px rgba(0,0,0,0.3)' },
  },
  neon: {
    label: 'Neon',
    desc: 'Cyber glow',
    white: { color: '#67e8f9', textShadow: '0 0 8px #22d3ee, 0 0 16px #22d3ee' },
    black: { color: '#f0abfc', textShadow: '0 0 8px #d946ef, 0 0 16px #c026d3' },
  },
  warm: {
    label: 'Warm',
    desc: 'Wood-board palette',
    white: { color: '#fef3c7', textShadow: '0 2px 3px rgba(120,53,15,0.6)' },
    black: { color: '#7c2d12', textShadow: '0 2px 3px rgba(0,0,0,0.3)' },
  },
}

// ─── React Component ─────────────────────────────────────────────────────────

export default function ChessEngine() {
  const [gameState, setGameState] = useState(() => createBoard())
  const [selected, setSelected] = useState(null) // sq120 of selected piece
  const [legalMoves, setLegalMoves] = useState([]) // legal moves from selected
  const [lastMove, setLastMove] = useState(null) // { from, to }
  const [aiThinking, setAiThinking] = useState(false)
  const [aiDepth, setAiDepth] = useState(3)
  const [aiInfo, setAiInfo] = useState({ depth: 0, nodes: 0, time: 0, score: 0 })
  const [gameOver, setGameOver] = useState(null) // null | 'checkmate' | 'stalemate' | 'draw'
  const [winner, setWinner] = useState(null) // WHITE | BLACK | null
  // Tracks the specific draw cause so the modal can show the right copy
  // ('50-move rule' / 'threefold repetition' / 'insufficient material').
  const [drawReason, setDrawReason] = useState(null)
  // Visual piece theme — purely cosmetic, no engine impact. Persists per
  // user via localStorage so the choice survives reloads.
  const [pieceTheme, setPieceTheme] = useState(() => {
    try { return localStorage.getItem('sid-chess-theme') || 'classic' } catch { return 'classic' }
  })
  useEffect(() => {
    try { localStorage.setItem('sid-chess-theme', pieceTheme) } catch {}
  }, [pieceTheme])
  const [promoSquare, setPromoSquare] = useState(null) // { from, to } if promotion choice needed
  const [showBestMoves, setShowBestMoves] = useState(false)
  const [bestMoves, setBestMoves] = useState([]) // top moves with eval
  const [arrows, setArrows] = useState([]) // [{from: {row,col}, to: {row,col}}]
  const [highlights, setHighlights] = useState([]) // [{row,col}]
  const [drawStart, setDrawStart] = useState(null) // {row,col} for right-click drag start
  const [drawCurrent, setDrawCurrent] = useState(null) // {row,col} while dragging
  const [dragSq, setDragSq] = useState(null) // sq120 of piece being dragged (for ghost opacity)
  const dragRef = useRef(null) // ref to floating drag element — position updated via DOM, no re-renders
  const dragDataRef = useRef(null) // {sq120, legalMoves} during drag
  const freshPressRef = useRef(false) // this press selected the piece, so its click must not deselect it
  const boardRef = useRef(null)
  const stateRef = useRef(gameState)
  const aiTimerRef = useRef(null)
  useEffect(() => () => clearTimeout(aiTimerRef.current), [])

  useEffect(() => { stateRef.current = gameState }, [gameState])

  const checkGameEnd = useCallback((state) => {
    const moves = generateLegalMoves(state)
    if (moves.length === 0) {
      if (isInCheck(state)) {
        setGameOver('checkmate')
        setWinner(1 - state.side)
      } else {
        setGameOver('stalemate')
      }
      return true
    }
    // 50-move rule
    if (state.halfMove >= 100) {
      setGameOver('draw')
      setDrawReason('50-move rule')
      return true
    }
    // Threefold repetition — current position has appeared at least 3 times
    const curKey = positionKey(state)
    if ((state.posCounts?.get(curKey) || 0) >= 3) {
      setGameOver('draw')
      setDrawReason('threefold repetition')
      return true
    }
    // Insufficient material check (K vs K, K+B vs K, K+N vs K)
    const pieces = { [WHITE]: [], [BLACK]: [] }
    for (let i = 0; i < 64; i++) {
      const sq = SQ120[i]
      if (state.board[sq] !== EMPTY) {
        pieces[state.colors[sq]].push(state.board[sq])
      }
    }
    const wp = pieces[WHITE].filter(p => p !== KING)
    const bp = pieces[BLACK].filter(p => p !== KING)
    if (wp.length === 0 && bp.length === 0) {
      setGameOver('draw')
      setDrawReason('insufficient material (K vs K)')
      return true
    }
    if (wp.length === 0 && bp.length === 1 && (bp[0] === BISHOP || bp[0] === KNIGHT)) {
      setGameOver('draw')
      setDrawReason('insufficient material')
      return true
    }
    if (bp.length === 0 && wp.length === 1 && (wp[0] === BISHOP || wp[0] === KNIGHT)) {
      setGameOver('draw')
      setDrawReason('insufficient material')
      return true
    }
    return false
  }, [])

  const executeMove = useCallback((state, move) => {
    const newState = cloneState(state)
    const movingSide = newState.side

    // Track captures for display (captured piece belongs to enemy)
    if (move.captured !== EMPTY) {
      newState.captured[1 - movingSide].push(move.captured)
    }

    const alg = moveToAlg(move, newState)
    makeMove(newState, move)
    newState.moveList.push(alg)
    // Track repetition. Increment count for the new position. Reset on
    // any irreversible move (capture or pawn push) — those clear the
    // repetition history per FIDE rules because the position can never
    // recur once material disappears or a pawn advances.
    if (move.captured !== EMPTY || newState.halfMove === 0) {
      newState.posCounts = new Map()
    }
    countPosition(newState, 1)
    setLastMove({ from: move.from, to: move.to })
    setSelected(null)
    setLegalMoves([])
    setGameState(newState)
    return newState
  }, [])

  // Compute best moves for recommendation panel using shallow search (not just static eval)
  const computeBestMoves = useCallback((state) => {
    if (state.side !== WHITE) return
    const moves = orderMoves(generateLegalMoves(state), state.board)
    const scored = []
    const searchInfo = { nodes: 0, bestMove: null, maxDepth: 2 }
    for (const move of moves) {
      const undo = makeMove(state, move)
      // Search 2-ply deep + quiescence so it sees recaptures
      const score = -alphaBeta(state, 2, -100000, 100000, searchInfo)
      undoMove(state, undo)
      scored.push({ move, score, alg: moveToAlg(move, state) })
    }
    scored.sort((a, b) => b.score - a.score)
    setBestMoves(scored.slice(0, 5))
  }, [])

  // Keep the open panel in step with the board — AI replies, take-backs, resets.
  useEffect(() => {
    if (showBestMoves && !gameOver) computeBestMoves(cloneState(gameState))
  }, [showBestMoves, gameState, gameOver, computeBestMoves])

  const runAI = useCallback((state) => {
    if (state.side !== BLACK) return
    setAiThinking(true)

    // Quick pondering eval before full search
    const quickEval = evaluate(state)
    setAiInfo(prev => ({ ...prev, score: -quickEval }))

    // Use setTimeout to let React render the thinking state
    aiTimerRef.current = setTimeout(() => {
      const result = searchBestMove(state, aiDepth, (info) => {
        setAiInfo({ ...info })
      })

      if (result.move) {
        const newState = cloneState(state)
        if (result.move.captured !== EMPTY) {
          newState.captured[WHITE].push(result.move.captured)
        }
        const aiAlg = moveToAlg(result.move, newState)
        makeMove(newState, result.move)
        newState.moveList.push(aiAlg)
        countPosition(newState, 1)
        setLastMove({ from: result.move.from, to: result.move.to })
        setGameState(newState)
        setAiInfo({ depth: result.depth || aiDepth, nodes: result.nodes, time: result.time, score: result.score })
        setAiThinking(false)

        // Check game end after AI move
        checkGameEnd(newState)
      } else {
        setAiThinking(false)
      }
    }, 50)
  }, [aiDepth, checkGameEnd])

  const handleSquareClick = useCallback((sq120) => {
    if (aiThinking || gameOver) return
    const state = stateRef.current
    if (state.side !== WHITE) return

    // Promotion selection active
    if (promoSquare) return

    if (selected !== null) {
      // Deselect if clicking same square
      if (sq120 === selected) {
        if (freshPressRef.current) {
          freshPressRef.current = false
          return
        }
        setSelected(null)
        setLegalMoves([])
        return
      }

      // Try to find a legal move to this square
      const promoMoves = legalMoves.filter(m => m.to === sq120 && m.promoted)
      if (promoMoves.length > 0) {
        setPromoSquare({ from: selected, to: sq120, moves: promoMoves })
        return
      }

      const move = legalMoves.find(m => m.to === sq120)
      if (move) {
        const newState = executeMove(state, move)
        if (!checkGameEnd(newState)) {
          runAI(newState)
        }
        return
      }

      // No legal move to this square — if it's our own piece, re-select it
      if (state.board[sq120] !== EMPTY && state.colors[sq120] === WHITE) {
        setSelected(sq120)
        const allLegal = generateLegalMoves(state)
        setLegalMoves(allLegal.filter(m => m.from === sq120))
        return
      }

      // Clicked empty square or enemy with no legal move — just deselect
      setSelected(null)
      setLegalMoves([])
      return
    }

    // No piece selected — select if it's our piece
    if (state.board[sq120] !== EMPTY && state.colors[sq120] === WHITE) {
      setSelected(sq120)
      const allLegal = generateLegalMoves(state)
      setLegalMoves(allLegal.filter(m => m.from === sq120))
    }
  }, [selected, legalMoves, aiThinking, gameOver, promoSquare, executeMove, checkGameEnd, runAI])

  const handlePromoChoice = useCallback((piece) => {
    if (!promoSquare) return
    const move = promoSquare.moves.find(m => m.promoted === piece)
    if (move) {
      const newState = executeMove(stateRef.current, move)
      setPromoSquare(null)
      if (!checkGameEnd(newState)) {
        runAI(newState)
      }
    }
  }, [promoSquare, executeMove, checkGameEnd, runAI])

  const newGame = useCallback(() => {
    clearTimeout(aiTimerRef.current)   // a queued AI reply belongs to the old game
    const s = createBoard()
    setGameState(s)
    setSelected(null)
    setLegalMoves([])
    setLastMove(null)
    setAiThinking(false)
    setGameOver(null)
    setWinner(null)
    setDrawReason(null)
    setPromoSquare(null)
    setAiInfo({ depth: 0, nodes: 0, time: 0, score: 0 })
  }, [])

  const undoMove2 = useCallback(() => {
    if (aiThinking) return
    const state = cloneState(stateRef.current)
    // Undo 2 moves (player + AI) if possible
    let undoCount = state.side === WHITE ? 2 : 1
    if (state.history.length < undoCount) undoCount = state.history.length

    for (let i = 0; i < undoCount; i++) {
      if (state.history.length === 0) break
      // Un-count the position being taken back, or replaying the same move
      // would add up to a false threefold repetition.
      countPosition(state, -1)
      const undo = state.history[state.history.length - 1]

      // Remove from captured: the last move was by (1 - state.side),
      // which captured from state.side's pieces -> captured[state.side]
      // But wait: if BLACK just moved and captured white, it went into captured[WHITE].
      // state.side is currently WHITE (next to move). The mover was BLACK.
      // BLACK captured a WHITE piece => captured[WHITE]. So arr = captured[state.side].
      if (undo.move.captured !== EMPTY) {
        const arr = state.captured[state.side]
        const idx = arr.lastIndexOf(undo.move.captured)
        if (idx >= 0) arr.splice(idx, 1)
      }

      undoMove(state, undo)
      state.moveList.pop()
    }

    setGameState(state)
    setSelected(null)
    setLegalMoves([])
    setGameOver(null)
    setWinner(null)
    setPromoSquare(null)
    if (state.moveList.length >= 2) {
      // reconstruct last move from moveList - simplified
      setLastMove(null)
    } else {
      setLastMove(null)
    }
  }, [aiThinking])

  // Arrow drawing helpers
  const getBoardCoords = useCallback((e) => {
    const board = boardRef.current
    if (!board) return null
    const rect = board.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const sqSize = rect.width / 8
    const col = Math.floor(x / sqSize)
    const row = Math.floor(y / sqSize)
    if (row < 0 || row > 7 || col < 0 || col > 7) return null
    return { row, col }
  }, [])

  const handleBoardContextMenu = useCallback((e) => {
    e.preventDefault()
  }, [])

  const startDrag = useCallback((sq120, e) => {
    const state = stateRef.current
    const piece = state.board[sq120]
    const pieceChar = PIECE_CHARS_W[piece]
    const el = dragRef.current
    if (!el || !boardRef.current) return

    const rect = boardRef.current.getBoundingClientRect()
    el.textContent = pieceChar
    el.style.display = 'block'
    el.style.left = (e.clientX - rect.left) + 'px'
    el.style.top = (e.clientY - rect.top) + 'px'

    const allLegal = generateLegalMoves(state)
    dragDataRef.current = { sq120, moves: allLegal.filter(m => m.from === sq120) }
    setDragSq(sq120)
    setSelected(sq120)
    setLegalMoves(allLegal.filter(m => m.from === sq120))
  }, [])

  const endDrag = useCallback(() => {
    const el = dragRef.current
    if (el) el.style.display = 'none'
    dragDataRef.current = null
    setDragSq(null)
  }, [])

  const handleBoardMouseDown = useCallback((e) => {
    if (e.button === 2) {
      e.preventDefault()
      const coords = getBoardCoords(e)
      if (coords) setDrawStart(coords)
    } else if (e.button === 0) {
      setArrows([])
      setHighlights([])

      if (!aiThinking && !gameOver && !promoSquare) {
        const state = stateRef.current
        if (state.side !== WHITE) return
        const coords = getBoardCoords(e)
        if (!coords) return
        const sq120 = SQ120[coords.row * 8 + coords.col]
        if (state.board[sq120] !== EMPTY && state.colors[sq120] === WHITE) {
          freshPressRef.current = selected !== sq120
          startDrag(sq120, e)
        }
      }
    }
  }, [getBoardCoords, aiThinking, gameOver, promoSquare, selected, startDrag])

  const handleBoardMouseMove = useCallback((e) => {
    if (drawStart && e.buttons === 2) {
      const coords = getBoardCoords(e)
      if (coords) setDrawCurrent(coords)
    }
    // Update floating drag piece via DOM (no state, no re-render)
    if (dragDataRef.current && e.buttons === 1) {
      const el = dragRef.current
      const rect = boardRef.current?.getBoundingClientRect()
      if (el && rect) {
        el.style.left = (e.clientX - rect.left) + 'px'
        el.style.top = (e.clientY - rect.top) + 'px'
      }
    }
  }, [drawStart, getBoardCoords])

  const handleBoardMouseUp = useCallback((e) => {
    // Handle drag-and-drop on left click release
    if (e.button === 0 && dragDataRef.current) {
      const { sq120: fromSq, moves } = dragDataRef.current
      const coords = getBoardCoords(e)
      endDrag()

      if (coords) {
        const targetSq120 = SQ120[coords.row * 8 + coords.col]
        if (targetSq120 !== fromSq) {
          const state = stateRef.current
          const promoMoves = moves.filter(m => m.to === targetSq120 && m.promoted)
          const move = moves.find(m => m.to === targetSq120 && !m.promoted)

          if (promoMoves.length > 0) {
            setPromoSquare({ from: fromSq, to: targetSq120, moves: promoMoves })
          } else if (move) {
            const newState = executeMove(state, move)
            if (!checkGameEnd(newState)) {
              runAI(newState)
            }
          }
        }
      }
      return
    }

    if (e.button === 2 && drawStart) {
      const end = getBoardCoords(e)
      if (end) {
        if (drawStart.row === end.row && drawStart.col === end.col) {
          // Same square — toggle highlight
          setHighlights(prev => {
            const exists = prev.findIndex(h => h.row === end.row && h.col === end.col)
            if (exists >= 0) return prev.filter((_, i) => i !== exists)
            return [...prev, end]
          })
        } else {
          // Different square — toggle arrow
          setArrows(prev => {
            const exists = prev.findIndex(a =>
              a.from.row === drawStart.row && a.from.col === drawStart.col &&
              a.to.row === end.row && a.to.col === end.col
            )
            if (exists >= 0) return prev.filter((_, i) => i !== exists)
            return [...prev, { from: drawStart, to: end }]
          })
        }
      }
      setDrawStart(null)
      setDrawCurrent(null)
    }
  }, [drawStart, getBoardCoords])

  // Replace piece letters with Unicode symbols for display
  const fancyMove = (alg, isWhite) => {
    if (!alg) return ''
    const map = isWhite
      ? { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' }
      : { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞' }
    if (alg === 'O-O' || alg === 'O-O-O') return alg
    // Check if first char is a piece letter
    if ('KQRBN'.includes(alg[0])) {
      return map[alg[0]] + alg.slice(1)
    }
    return alg
  }

  // Render board
  const renderBoard = () => {
    const squares = []
    const legalTargets = new Set(legalMoves.map(m => m.to))

    // Find the king-in-check square (if any) — render its tile in a
    // pulsing fade-red so the player sees the threat immediately.
    // Scan the board for the king of the side-to-move; check is by
    // definition only relevant for the player about to move.
    let checkSquare = -1
    if (!gameOver && isInCheck(gameState)) {
      const side = gameState.side
      for (let i = 0; i < 64; i++) {
        const sq = SQ120[i]
        if (gameState.board[sq] === KING && gameState.colors[sq] === side) {
          checkSquare = sq
          break
        }
      }
    }

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const idx64 = row * 8 + col
        const sq120 = SQ120[idx64]
        const isLight = (row + col) % 2 === 0
        const piece = gameState.board[sq120]
        const color = gameState.colors[sq120]

        const isSelected = sq120 === selected
        const isLegalTarget = legalTargets.has(sq120)
        const isLastFrom = lastMove && sq120 === lastMove.from
        const isLastTo = lastMove && sq120 === lastMove.to
        const isCheckSquare = sq120 === checkSquare

        const isHighlighted = highlights.some(h => h.row === row && h.col === col)

        let bgColor = isLight ? '#ebecd0' : '#779952'
        // Check highlight takes priority over last-move/selected so the
        // threat is unmissable. Light/dark variants keep tile contrast.
        if (isCheckSquare) bgColor = isLight ? '#f87171' : '#dc2626'
        else if (isHighlighted) bgColor = isLight ? '#eb6a5a' : '#d44a3a'
        else if (isSelected) bgColor = isLight ? '#f7f769' : '#bbcc44'
        else if (isLastFrom || isLastTo) bgColor = isLight ? '#f5f682' : '#b9ca43'

        const pieceChar = piece !== EMPTY
          ? (color === WHITE ? PIECE_CHARS_W[piece] : PIECE_CHARS_B[piece])
          : null

        squares.push(
          <div
            key={idx64}
            onClick={() => handleSquareClick(sq120)}
            style={{
              backgroundColor: bgColor,
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              userSelect: 'none',
              transition: 'background-color 0.15s',
            }}
          >
            {/* Coordinate labels */}
            {col === 0 && (
              <span style={{
                position: 'absolute', top: 2, left: 3,
                fontSize: '0.65rem', fontWeight: 700,
                color: isLight ? '#779952' : '#ebecd0',
                lineHeight: 1,
              }}>
                {8 - row}
              </span>
            )}
            {row === 7 && (
              <span style={{
                position: 'absolute', bottom: 1, right: 3,
                fontSize: '0.65rem', fontWeight: 700,
                color: isLight ? '#779952' : '#ebecd0',
                lineHeight: 1,
              }}>
                {String.fromCharCode(97 + col)}
              </span>
            )}
            {/* Legal move dot */}
            {isLegalTarget && !pieceChar && (
              <div style={{
                width: '28%', height: '28%', borderRadius: '50%',
                backgroundColor: 'rgba(0,0,0,0.18)',
              }} />
            )}
            {/* Legal capture ring */}
            {isLegalTarget && pieceChar && (
              <div style={{
                position: 'absolute', inset: '4%',
                borderRadius: '50%',
                border: '3px solid rgba(0,0,0,0.22)',
                pointerEvents: 'none',
              }} />
            )}
            {/* Piece — pulls colour/shadow from the picked piece theme. */}
            {pieceChar && (() => {
              const themeDef = (PIECE_THEMES[pieceTheme] || PIECE_THEMES.classic)
              const tone = color === WHITE ? themeDef.white : themeDef.black
              return (
                <span style={{
                  fontSize: 'min(5.5vw, 46px)',
                  lineHeight: 1,
                  transition: 'transform 0.1s',
                  opacity: dragSq === sq120 ? 0.3 : 1,
                  ...tone,
                }}>
                  {pieceChar}
                </span>
              )
            })()}
          </div>
        )
      }
    }
    return squares
  }

  // Evaluation bar
  const evalScore = aiInfo.score || 0
  // Convert centipawn score to bar percentage (clamp between -1000 and 1000)
  const clampedEval = Math.max(-1000, Math.min(1000, -evalScore)) // negative because AI is black
  const evalPct = 50 + (clampedEval / 1000) * 50

  // Captured pieces display
  const renderCaptured = (side) => {
    const pieces = gameState.captured[side]
    const charMap = side === WHITE ? PIECE_CHARS_W : PIECE_CHARS_B
    const sorted = [...pieces].sort((a, b) => PIECE_VAL[b] - PIECE_VAL[a])
    return sorted.map((p, i) => (
      <span key={i} style={{ fontSize: '1rem', opacity: 0.85 }}>{charMap[p]}</span>
    ))
  }

  // Material advantage
  const materialDiff = () => {
    let diff = 0
    gameState.captured[WHITE].forEach(p => diff -= PIECE_VAL[p]) // white lost
    gameState.captured[BLACK].forEach(p => diff += PIECE_VAL[p]) // black lost
    return diff
  }

  const matDiff = materialDiff()

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      gap: '12px', padding: '12px 4px', color: 'var(--luxe-fg)',
      fontFamily: "'Inter', system-ui, sans-serif",
      maxWidth: '960px', margin: '0 auto', width: '100%', boxSizing: 'border-box',
    }}>
      {/* Title */}
      <div style={{ textAlign: 'center', marginBottom: 4 }}>
        <h2 style={{
          fontSize: '1.5rem', fontWeight: 700, margin: 0,
          background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>
          Chess Engine
        </h2>
        <p style={{ fontSize: '0.75rem', color: 'var(--luxe-fg-dim)', margin: '4px 0 0' }}>
          Alpha-Beta Pruning with Iterative Deepening
        </p>
      </div>

      {/* Main layout */}
      <div style={{
        display: 'flex', gap: '12px', width: '100%',
        justifyContent: 'center', flexWrap: 'wrap',
        alignItems: 'flex-start', boxSizing: 'border-box',
      }}>
        {/* Eval bar + Board */}
        <div style={{ display: 'flex', gap: '4px', width: 'min(100%, 604px)' }}>
          {/* Eval bar */}
          <div style={{
            width: '20px', borderRadius: '4px', overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex', flexDirection: 'column',
            alignSelf: 'stretch', flexShrink: 0,
          }}>
            <div style={{
              flex: `${100 - evalPct} 0 0`, background: 'var(--luxe-surface)',
              transition: 'flex 0.5s ease',
              display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
              paddingBottom: 2,
            }}>
              {evalScore < 0 && (
                <span style={{ fontSize: '0.5rem', color: '#ccc', writingMode: 'vertical-rl' }}>
                  {(-evalScore / 100).toFixed(1)}
                </span>
              )}
            </div>
            <div style={{
              flex: `${evalPct} 0 0`, background: '#f0f0f0',
              transition: 'flex 0.5s ease',
              display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
              paddingTop: 2,
            }}>
              {evalScore >= 0 && (
                <span style={{ fontSize: '0.5rem', color: '#333', writingMode: 'vertical-rl' }}>
                  {(evalScore / 100).toFixed(1)}
                </span>
              )}
            </div>
          </div>

          {/* Board container */}
          <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            {/* Captured by black (top) */}
            <div style={{
              display: 'flex', gap: '2px', minHeight: '22px',
              marginBottom: '4px', alignItems: 'center', paddingLeft: 2,
            }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--luxe-fg-muted)', marginRight: 4 }}>
                {PIECE_CHARS_B[KING]}
              </span>
              {renderCaptured(WHITE)}
              {matDiff < 0 && (
                <span style={{ fontSize: '0.65rem', color: 'var(--luxe-fg-muted)', marginLeft: 4 }}>
                  +{Math.abs(matDiff / 100).toFixed(0)}
                </span>
              )}
            </div>

            {/* Board */}
            <div
              ref={boardRef}
              onContextMenu={handleBoardContextMenu}
              onMouseDown={handleBoardMouseDown}
              onMouseMove={handleBoardMouseMove}
              onMouseUp={handleBoardMouseUp}
              onMouseLeave={() => { endDrag(); setDrawStart(null); setDrawCurrent(null) }}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(8, 1fr)',
                gridTemplateRows: 'repeat(8, 1fr)',
                width: '100%',
                aspectRatio: '1',
                borderRadius: '4px',
                overflow: 'hidden',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                border: '2px solid rgba(255,255,255,0.08)',
                position: 'relative',
              }}
            >
              {renderBoard()}

              {/* Arrow SVG overlay */}
              {(arrows.length > 0 || (drawStart && drawCurrent && (drawStart.row !== drawCurrent.row || drawStart.col !== drawCurrent.col))) && (
                <svg
                  style={{
                    position: 'absolute', inset: 0,
                    width: '100%', height: '100%',
                    pointerEvents: 'none', zIndex: 4,
                  }}
                  viewBox="0 0 800 800"
                >
                  <defs>
                    <marker id="arrowhead" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto">
                      <polygon points="0 0, 4 2, 0 4" fill="rgba(255,170,0,0.85)" />
                    </marker>
                    <marker id="arrowhead-draft" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto">
                      <polygon points="0 0, 4 2, 0 4" fill="rgba(255,170,0,0.5)" />
                    </marker>
                  </defs>
                  {/* Saved arrows */}
                  {arrows.map((a, i) => {
                    const x1 = a.from.col * 100 + 50
                    const y1 = a.from.row * 100 + 50
                    const x2 = a.to.col * 100 + 50
                    const y2 = a.to.row * 100 + 50
                    return (
                      <line key={i}
                        x1={x1} y1={y1} x2={x2} y2={y2}
                        stroke="rgba(255,170,0,0.85)" strokeWidth="7"
                        strokeLinecap="round" markerEnd="url(#arrowhead)"
                        opacity="0.8"
                      />
                    )
                  })}
                  {/* Draft arrow while dragging */}
                  {drawStart && drawCurrent && (drawStart.row !== drawCurrent.row || drawStart.col !== drawCurrent.col) && (
                    <line
                      x1={drawStart.col * 100 + 50} y1={drawStart.row * 100 + 50}
                      x2={drawCurrent.col * 100 + 50} y2={drawCurrent.row * 100 + 50}
                      stroke="rgba(255,170,0,0.5)" strokeWidth="7"
                      strokeLinecap="round" markerEnd="url(#arrowhead-draft)"
                      opacity="0.5"
                    />
                  )}
                </svg>
              )}

              {/* Floating drag piece — positioned via ref, not state */}
              <span
                ref={dragRef}
                style={{
                  position: 'absolute',
                  transform: 'translate(-50%, -50%)',
                  fontSize: 'min(7vw, 62px)',
                  lineHeight: 1,
                  pointerEvents: 'none',
                  zIndex: 20,
                  color: '#fff',
                  textShadow: '0 0 4px rgba(0,0,0,0.9), 0 2px 8px rgba(0,0,0,0.6), 2px 0 0 rgba(0,0,0,0.5), -2px 0 0 rgba(0,0,0,0.5)',
                  filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))',
                  cursor: 'grabbing',
                  display: 'none',
                  willChange: 'left, top',
                }}
              />
            </div>

            {/* Captured by white (bottom) */}
            <div style={{
              display: 'flex', gap: '2px', minHeight: '22px',
              marginTop: '4px', alignItems: 'center', paddingLeft: 2,
            }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--luxe-fg-muted)', marginRight: 4 }}>
                {PIECE_CHARS_W[KING]}
              </span>
              {renderCaptured(BLACK)}
              {matDiff > 0 && (
                <span style={{ fontSize: '0.65rem', color: 'var(--luxe-fg-muted)', marginLeft: 4 }}>
                  +{(matDiff / 100).toFixed(0)}
                </span>
              )}
            </div>

            {/* Promotion overlay */}
            {promoSquare && (
              <div style={{
                position: 'absolute', inset: 0,
                background: 'rgba(0,0,0,0.7)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: '4px', zIndex: 10,
              }}>
                <div style={{
                  background: 'var(--luxe-surface)', borderRadius: '12px', padding: '20px',
                  display: 'flex', gap: '12px',
                  border: '1px solid rgba(255,255,255,0.15)',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
                }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--luxe-fg-muted)', alignSelf: 'center', marginRight: 4 }}>
                    Promote to:
                  </span>
                  {[QUEEN, ROOK, BISHOP, KNIGHT].map(p => (
                    <button
                      key={p}
                      onClick={() => handlePromoChoice(p)}
                      style={{
                        width: 56, height: 56, fontSize: '2.2rem',
                        background: 'var(--luxe-surface-hi)', border: '1px solid rgba(255,255,255,0.15)',
                        borderRadius: '8px', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'background 0.15s, transform 0.15s',
                        color: 'inherit',
                      }}
                      onMouseEnter={e => { e.target.style.background = '#475569'; e.target.style.transform = 'scale(1.1)' }}
                      onMouseLeave={e => { e.target.style.background = '#334155'; e.target.style.transform = 'scale(1)' }}
                    >
                      {PIECE_CHARS_W[p]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Game over overlay */}
            {gameOver && (
              <div style={{
                position: 'absolute', inset: 0,
                background: 'rgba(0,0,0,0.75)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: '4px', zIndex: 10, flexDirection: 'column', gap: 12,
              }}>
                <div style={{
                  fontSize: '1.5rem', fontWeight: 700,
                  color: '#f0f0f0', textAlign: 'center',
                }}>
                  {gameOver === 'checkmate' && winner === WHITE && 'You Win!'}
                  {gameOver === 'checkmate' && winner === BLACK && 'AI Wins!'}
                  {gameOver === 'stalemate' && 'Stalemate'}
                  {gameOver === 'draw' && 'Draw'}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--luxe-fg-muted)' }}>
                  {gameOver === 'checkmate' ? 'Checkmate'
                    : gameOver === 'stalemate' ? 'Stalemate · no legal moves'
                    : `Draw · ${drawReason || 'insufficient material / 50-move rule'}`}
                </div>
                <button
                  onClick={newGame}
                  style={{
                    padding: '8px 24px', background: '#3b82f6', border: 'none',
                    borderRadius: '8px', color: '#fff', fontWeight: 600,
                    cursor: 'pointer', fontSize: '0.9rem',
                  }}
                >
                  New Game
                </button>
              </div>
            )}

            {/* AI thinking overlay */}
            {aiThinking && (
              <div style={{
                position: 'absolute', top: 8, right: 8,
                background: 'rgba(0,0,0,0.8)', borderRadius: '8px',
                padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 8,
                zIndex: 5, border: '1px solid rgba(255,255,255,0.1)',
              }}>
                <div style={{
                  width: 14, height: 14, border: '2px solid #3b82f6',
                  borderTopColor: 'transparent', borderRadius: '50%',
                  animation: 'chess-spin 0.8s linear infinite',
                }} />
                <span style={{ fontSize: '0.75rem', color: 'var(--luxe-fg-muted)' }}>Thinking...</span>
              </div>
            )}
          </div>
        </div>

        {/* Side panel */}
        <div style={{
          display: 'flex', flexDirection: 'column', gap: '10px',
          minWidth: '0', maxWidth: '100%', width: '100%',
          flex: '1 1 200px',
        }}>
          {/* Controls */}
          <div style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: '10px',
            padding: '12px', border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              <button
                onClick={newGame}
                style={{
                  flex: 1, padding: '7px 0', background: '#1e40af',
                  border: 'none', borderRadius: '6px', color: '#fff',
                  fontWeight: 600, cursor: 'pointer', fontSize: '0.78rem',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.target.style.background = '#2563eb'}
                onMouseLeave={e => e.target.style.background = '#1e40af'}
              >
                New Game
              </button>
              <button
                onClick={undoMove2}
                disabled={aiThinking || gameState.history.length === 0}
                style={{
                  flex: 1, padding: '7px 0',
                  background: aiThinking || gameState.history.length === 0 ? 'var(--luxe-surface)' : '#374151',
                  border: 'none', borderRadius: '6px',
                  color: aiThinking || gameState.history.length === 0 ? 'var(--luxe-fg)' : '#fff',
                  fontWeight: 600, cursor: aiThinking ? 'not-allowed' : 'pointer',
                  fontSize: '0.78rem', transition: 'background 0.15s',
                  opacity: aiThinking || gameState.history.length === 0 ? 0.4 : 1,
                }}
                onMouseEnter={e => { if (!aiThinking && gameState.history.length > 0) e.target.style.background = '#4b5563' }}
                onMouseLeave={e => { if (!aiThinking && gameState.history.length > 0) e.target.style.background = '#374151' }}
              >
                Take back
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--luxe-fg-muted)', whiteSpace: 'nowrap' }}>AI Depth:</span>
              <div style={{ display: 'flex', gap: '4px', flex: 1 }}>
                {[1, 2, 3, 4].map(d => (
                  <button
                    key={d}
                    onClick={() => setAiDepth(d)}
                    style={{
                      flex: 1, padding: '4px 0',
                      background: d === aiDepth ? '#3b82f6' : 'var(--luxe-surface)',
                      border: d === aiDepth ? '1px solid #60a5fa' : '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '4px', color: d === aiDepth ? '#fff' : 'var(--luxe-fg-muted)',
                      fontWeight: 600, cursor: 'pointer', fontSize: '0.75rem',
                      transition: 'background 0.15s, border-color 0.15s, color 0.15s',
                    }}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            {/* Piece theme picker — purely cosmetic. Persisted to localStorage. */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--luxe-fg-muted)', whiteSpace: 'nowrap' }}>Pieces:</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', flex: 1, minWidth: 0 }}>
                {Object.entries(PIECE_THEMES).map(([id, t]) => (
                  <button
                    key={id}
                    onClick={() => setPieceTheme(id)}
                    title={t.desc}
                    style={{
                      flex: '1 0 auto', padding: '4px 6px',
                      background: id === pieceTheme ? '#7c3aed' : 'var(--luxe-surface)',
                      border: id === pieceTheme ? '1px solid #a78bfa' : '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '4px', color: id === pieceTheme ? '#fff' : 'var(--luxe-fg-muted)',
                      fontWeight: 600, cursor: 'pointer', fontSize: '0.7rem',
                      transition: 'background 0.15s, border-color 0.15s, color 0.15s',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* AI Info */}
          <div style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: '10px',
            padding: '12px', border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <h3 style={{
              fontSize: '0.7rem', fontWeight: 700, color: 'var(--luxe-fg-dim)',
              textTransform: 'uppercase', letterSpacing: '0.08em',
              margin: '0 0 8px',
            }}>
              AI Analysis
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              {[
                { label: 'Depth', value: aiInfo.depth || '-' },
                { label: 'Nodes', value: aiInfo.nodes ? aiInfo.nodes.toLocaleString() : '-' },
                { label: 'Time', value: aiInfo.time ? `${(aiInfo.time / 1000).toFixed(2)}s` : '-' },
                { label: 'Eval', value: aiInfo.nodes ? `${(-evalScore / 100) >= 0 ? '+' : ''}${(-evalScore / 100).toFixed(2)}` : '-' },
              ].map(({ label, value }) => (
                <div key={label} style={{
                  background: 'rgba(0,0,0,0.2)', borderRadius: '6px',
                  padding: '6px 8px',
                }}>
                  <div style={{ fontSize: '0.6rem', color: 'var(--luxe-fg-dim)', textTransform: 'uppercase' }}>{label}</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--luxe-fg)', fontFamily: 'monospace' }}>{value}</div>
                </div>
              ))}
            </div>
            {aiInfo.nodes > 0 && (
              <div style={{
                marginTop: 8, fontSize: '0.65rem', color: 'var(--luxe-fg-dim)',
              }}>
                NPS: {aiInfo.time > 0 ? Math.round(aiInfo.nodes / (aiInfo.time / 1000)).toLocaleString() : '-'}
              </div>
            )}
          </div>

          {/* Best Moves */}
          <div style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: '10px',
            padding: '12px', border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: showBestMoves ? 8 : 0 }}>
              <h3 style={{
                fontSize: '0.7rem', fontWeight: 700, color: 'var(--luxe-fg-dim)',
                textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0,
              }}>
                Recommended Moves
              </h3>
              <button
                onClick={() => setShowBestMoves(p => !p)}
                style={{
                  background: showBestMoves ? '#1e40af' : 'var(--luxe-surface)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '4px', padding: '2px 8px',
                  color: showBestMoves ? '#fff' : 'var(--luxe-fg-muted)',
                  fontSize: '0.65rem', fontWeight: 600, cursor: 'pointer',
                }}
              >
                {showBestMoves ? 'Hide' : 'Show'}
              </button>
            </div>
            {showBestMoves && bestMoves.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {bestMoves.map((bm, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    background: i === 0 ? 'rgba(59,130,246,0.15)' : 'rgba(0,0,0,0.15)',
                    borderRadius: 4, padding: '4px 8px',
                    border: i === 0 ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent',
                  }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--luxe-fg-dim)', width: 14 }}>#{i + 1}</span>
                    <span style={{
                      fontSize: '0.78rem', fontWeight: 700, fontFamily: 'monospace',
                      color: i === 0 ? '#60a5fa' : 'var(--luxe-fg-muted)',
                    }}>
                      {fancyMove(bm.alg, true)}
                    </span>
                    <span style={{
                      fontSize: '0.65rem', fontFamily: 'monospace', marginLeft: 'auto',
                      color: bm.score >= 0 ? '#4ade80' : '#f87171',
                    }}>
                      {bm.score >= 0 ? '+' : ''}{(bm.score / 100).toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {showBestMoves && bestMoves.length === 0 && (
              <div style={{ fontSize: '0.7rem', color: 'var(--luxe-fg-dim)', fontStyle: 'italic' }}>
                {gameState.side === WHITE ? 'Click Show to analyze' : 'Wait for your turn'}
              </div>
            )}
          </div>

          {/* Status */}
          <div style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: '10px',
            padding: '10px 12px', border: '1px solid rgba(255,255,255,0.06)',
            fontSize: '0.78rem',
          }}>
            {aiThinking ? (
              <span style={{ color: '#fbbf24' }}>AI is thinking...</span>
            ) : gameOver ? (
              <span style={{ color: '#f87171' }}>
                {gameOver === 'checkmate' && winner === WHITE && 'Checkmate - You win!'}
                {gameOver === 'checkmate' && winner === BLACK && 'Checkmate - AI wins!'}
                {gameOver === 'stalemate' && 'Stalemate - Draw'}
                {gameOver === 'draw' && `Draw — ${drawReason || '50-move rule'}`}
              </span>
            ) : isInCheck(gameState) ? (
              <span style={{ color: '#f87171' }}>Check!</span>
            ) : (
              <span style={{ color: 'var(--luxe-fg-muted)' }}>
                {gameState.side === WHITE ? 'Your turn (White)' : 'Black to move'}
              </span>
            )}
          </div>

          {/* Move History */}
          <div style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: '10px',
            padding: '12px', border: '1px solid rgba(255,255,255,0.06)',
            flex: '1 1 0',
            maxHeight: '200px',
          }}>
            <h3 style={{
              fontSize: '0.7rem', fontWeight: 700, color: 'var(--luxe-fg-dim)',
              textTransform: 'uppercase', letterSpacing: '0.08em',
              margin: '0 0 8px',
            }}>
              Move History
            </h3>
            <div style={{
              maxHeight: '150px', overflowY: 'auto', fontSize: '0.75rem',
              fontFamily: 'monospace', color: 'var(--luxe-fg-muted)',
              display: 'grid', gridTemplateColumns: 'auto 1fr 1fr', gap: '2px 6px',
              lineHeight: 1.7,
            }}>
              {Array.from({ length: Math.ceil(gameState.moveList.length / 2) }).map((_, i) => (
                <React.Fragment key={i}>
                  <span style={{ color: 'var(--luxe-fg-dim)' }}>{i + 1}.</span>
                  <span style={{
                    color: i * 2 === gameState.moveList.length - 1 ? '#60a5fa' : 'var(--luxe-fg-muted)',
                    fontWeight: i * 2 === gameState.moveList.length - 1 ? 700 : 400,
                  }}>
                    {fancyMove(gameState.moveList[i * 2], true)}
                  </span>
                  <span style={{
                    color: i * 2 + 1 === gameState.moveList.length - 1 ? '#60a5fa' : 'var(--luxe-fg-muted)',
                    fontWeight: i * 2 + 1 === gameState.moveList.length - 1 ? 700 : 400,
                  }}>
                    {fancyMove(gameState.moveList[i * 2 + 1], false)}
                  </span>
                </React.Fragment>
              ))}
            </div>
            {gameState.moveList.length === 0 && (
              <div style={{ fontSize: '0.7rem', color: 'var(--luxe-fg-dim)', fontStyle: 'italic' }}>
                No moves yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer info */}
      <div style={{
        fontSize: '0.65rem', color: 'var(--luxe-fg-dim)', textAlign: 'center',
        lineHeight: 1.6,
      }}>
        <span>Inspired by a chess engine in C — 10x12 mailbox board representation, alpha-beta search with quiescence. </span>
        <a
          href="https://github.com/SiddharthFulia/portfolio/blob/master/src/components/lab/ChessEngine.jsx"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#60a5fa', textDecoration: 'none' }}
        >
          Chess source on GitHub
        </a>
      </div>

      {/* Spinner keyframes */}
      <style>{`
        @keyframes chess-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

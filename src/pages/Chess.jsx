import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Modal, Input } from 'antd'
import {
  ArrowLeftOutlined, FullscreenOutlined, UndoOutlined, SwapOutlined,
  EyeOutlined, EyeInvisibleOutlined, ReloadOutlined, CopyOutlined,
  SaveOutlined, SendOutlined, CloseOutlined, BookOutlined,
  AimOutlined, SearchOutlined, TeamOutlined,
} from '@ant-design/icons'
import { Chess } from 'chess.js'
import 'chessground/assets/chessground.base.css'
import 'chessground/assets/chessground.brown.css'
// cburnett.css NOT imported — usePieceSet injects piece CSS dynamically
// from /public/piece/{set}/{file}.svg so users can switch themes.

import ChessBoard       from '../components/chess/ChessBoard'
import EvalBar          from '../components/chess/EvalBar'
import EvalGraph        from '../components/chess/EvalGraph'
import MoveList         from '../components/chess/MoveList'
import Variations       from '../components/chess/Variations'
import EnginePanel      from '../components/chess/EnginePanel'
import Pocket           from '../components/chess/Pocket'
import PieceSetPicker   from '../components/chess/PieceSetPicker'
import usePieceSet      from '../components/chess/usePieceSet'
import Clocks           from '../components/chess/Clocks'
import TimeControlPicker, { TIME_CONTROLS } from '../components/chess/TimeControl'
import SavedGames       from '../components/chess/SavedGames'
import PgnDatabaseLoader from '../components/chess/PgnDatabase'
import LiveGamesLobby   from '../components/chess/LiveGamesLobby'
import OpeningExplorer  from '../components/chess/OpeningExplorer'
import VariantsRulesCard from '../components/chess/VariantsHub'
import PuzzleTrainer    from '../components/chess/PuzzleTrainer'
import {
  chessAnalyze, chessPlay, chessEngineStatus,
  chessSaveGame, chessCreateMatch,
  chessIdentifyOpening, chessGetOpening,
} from '../api/ai'
import useQueryState from '../hooks/useQueryState'
import { Button } from '../components/ui'
import { buildVariantGame, uciToMove, ENGINE_SUPPORTED_MODES } from '../lib/variantGame'
import { generate960Fen } from '../lib/chess960'
import { localPlay, localAnalyze } from '../lib/stockfishLocal'
import { InlineThinkOrb } from '../components/loaders/ThinkOrb'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'

// Mode catalogue — drives the chip row near the page heading. `engine`
// flags whether Stockfish can play this variant (KoTH / 3-Check play under
// standard rules; atomic / antichess etc. need a variant-aware engine we
// don't ship). Offline mode is a pure pass-and-play standard board.
const MODES = [
  { id: 'standard',    label: 'Standard',     icon: '♛', engine: true,  rules: 'chess.js' },
  { id: 'chess960',    label: '960',          icon: '🎲', engine: true,  rules: 'chess.js' },
  { id: 'koth',        label: 'KoTH',         icon: '⛰️', engine: true,  rules: 'chessops' },
  { id: 'threeCheck',  label: '3-Check',      icon: '✓✓✓', engine: true,  rules: 'chessops' },
  { id: 'atomic',      label: 'Atomic',       icon: '💥', engine: false, rules: 'chessops' },
  { id: 'antichess',   label: 'Antichess',    icon: '🪞', engine: false, rules: 'chessops' },
  { id: 'horde',       label: 'Horde',        icon: '🛡️', engine: false, rules: 'chessops' },
  { id: 'crazyhouse',  label: 'Crazyhouse',   icon: '♛↺', engine: false, rules: 'chessops' },
  { id: 'racingKings', label: 'Racing Kings', icon: '🏁', engine: false, rules: 'chessops' },
  { id: 'offline',     label: 'Offline 2P',   icon: '🪑', engine: false, rules: 'chess.js' },
]
// Lichess's names for the PGN [Variant] tag.
const PGN_VARIANT = {
  chess960: 'Chess960', koth: 'King of the Hill', threeCheck: 'Three-check',
  atomic: 'Atomic', antichess: 'Antichess', horde: 'Horde',
  crazyhouse: 'Crazyhouse', racingKings: 'Racing Kings',
}
// 960 uses chessops (chess.js v1 can't parse X-FEN castling like "AHah").
const USES_CHESSJS = new Set(['standard', 'offline'])

// /chess — Stockfish-backed analysis board. chess.js owns the move state,
// chessground (Lichess's board) renders, BE Stockfish provides engine
// moves + analysis. Sub-components live in components/chess/*.

const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

const fmtScore = (s) => {
  if (!s) return '—'
  if (s.type === 'mate') return `M${Math.abs(s.value)}${s.value > 0 ? '' : '⁻'}`
  return `${s.value >= 0 ? '+' : ''}${(s.value / 100).toFixed(2)}`
}

const other = (color) => (color === 'white' ? 'black' : 'white')

// Snapshot of the in-flight Play-tab game (variant + startFen + UCI list +
// engine settings), so a refresh picks up where the player left off.
const ENGINE_STATE_KEY = 'sid-chess-engine-state'
function readEngineState() {
  try {
    const s = JSON.parse(localStorage.getItem(ENGINE_STATE_KEY))
    return s?.v === 1 && MODES.some(m => m.id === s.variant) && s.movesUci?.length ? s : null
  } catch { return null }
}

// Fresh rules engine for a mode: chess.js for standard / offline, the
// chessops adapter for everything else. Null if startFen doesn't parse.
function buildGame(mode, startFen) {
  if (USES_CHESSJS.has(mode)) return new Chess(startFen || undefined)
  return buildVariantGame(mode, startFen || (mode === 'chess960' ? generate960Fen() : undefined))
}

// Replay a UCI move list. Stops at the first illegal move (defensive —
// saved rows could come from older versions with subtly different rules).
function replayUci(game, moves) {
  try {
    for (const uci of moves) if (!game.move(uciToMove(uci))) return
  } catch { /* chess.js throws on illegal moves */ }
}

const uciHistory = (game) => (game.historyUci
  ? game.historyUci()
  : game.history({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')))

const NO_EVAL = { score: null, depth: 0 }

export default function ChessPage() {
  const navigate = useNavigate()
  // Chess.js instance — single source of truth for moves IN STANDARD MODES.
  // Lives in a ref so we don't recreate it on every React render. For
  // non-standard variants we swap to a chessops-backed adapter held in
  // variantGameRef so the same ChessBoard component renders any rules.
  const chessRef = useRef(new Chess())
  const variantGameRef = useRef(null)
  // Starting FEN for the CURRENT game — captured at mode-change time. We
  // only persist it on save when it's not the standard initial (960's
  // random back rank, or any custom-FEN load).
  const startFenRef = useRef(null)
  // Which mode the installed game belongs to — lets the mode-change effect
  // tell "the user picked another variant" from "a load already swapped it".
  const installedModeRef = useRef(null)
  // Read once, before any effect can overwrite the stored snapshot.
  const [resume] = useState(readEngineState)
  // Top-level tab — drives the page sections. Variants are NOT a tab; they
  // live inside Play as a mode chip row, so the user never leaves the board.
  const [topTab, setTopTab] = useQueryState('tab', 'play', {
    allowed: ['play', 'puzzles', 'online', 'saved'],
  })
  // Mode chip — variant rules + starting position. Default Standard.
  const [mode, setMode] = useQueryState('variant', 'standard', {
    allowed: MODES.map(m => m.id),
  })
  // Bump this to force ChessBoard to rebuild after a mode swap / new 960
  // shuffle / reset — chessground caches piece positions, we want a fresh
  // mount when the underlying rules engine flips.
  const [boardKey, setBoardKey] = useState(0)
  // Chosen game object for THIS render. For chess.js modes (standard / 960 /
  // offline) it's chessRef.current. For chessops modes it's whatever we
  // built into variantGameRef.current on the last mode-change effect.
  const [fen, setFen] = useState(STARTING_FEN)
  const [history, setHistory] = useState([])
  const [evalHistory, setEvalHistory] = useState([])
  // ?mode= mirrors the engine mode chip; ?elo= mirrors the strength slider.
  // Defaults stay out of the URL so /chess keeps a clean landing path.
  const [engineMode, setEngineMode] = useQueryState('mode', 'play', {
    allowed: ['play', 'analyze', 'human-vs-human'],
  })
  const [playerColor, setPlayerColor] = useState('white')
  // Flip only turns the board around; it must not swap sides with the engine.
  const [flipped, setFlipped] = useState(false)
  const orientation = flipped ? other(playerColor) : playerColor
  const [engineElo, setEngineElo] = useQueryState('elo', 1500, {
    parse: (s) => parseInt(s, 10),
  })
  const [analyzeDepth, setAnalyzeDepth] = useState(14)
  // MultiPV — how many parallel best-lines the engine returns in analyze
  // mode. 1 = best move only (fastest). 3-5 = see runners-up (slower).
  const [multiPv, setMultiPv] = useState(3)
  // Per-side auto-queen toggle. When ON for a side, promotions for that
  // side skip the picker and auto-promote to queen. Toggleable mid-game
  // — useful for fast formats or "I always queen" players. Persists in
  // localStorage so the preference survives refresh.
  const [autoQueenWhite, setAutoQueenWhite] = useState(() => {
    try { return localStorage.getItem('sid-chess-autoq-w') === '1' } catch { return false }
  })
  const [autoQueenBlack, setAutoQueenBlack] = useState(() => {
    try { return localStorage.getItem('sid-chess-autoq-b') === '1' } catch { return false }
  })
  useEffect(() => { try { localStorage.setItem('sid-chess-autoq-w', autoQueenWhite ? '1' : '0') } catch {} }, [autoQueenWhite])
  useEffect(() => { try { localStorage.setItem('sid-chess-autoq-b', autoQueenBlack ? '1' : '0') } catch {} }, [autoQueenBlack])
  const [variations, setVariations] = useState([])
  const [thinking, setThinking] = useState(false)
  const [status, setStatus] = useState({ kind: 'idle', text: 'Ready' })
  const [engineHealth, setEngineHealth] = useState(null)
  const [fenInput, setFenInput] = useState('')
  // Live engine telemetry — populated from every best-move / analyze
  // response. Drives the EnginePanel sidebar widget.
  const [telemetry, setTelemetry] = useState(null)
  // Saved-games refresh trigger — bump after save/delete to re-fetch list.
  const [savedRefresh, setSavedRefresh] = useState(0)
  // Library modal — keeps the sidebar clean. A small button opens this
  // and the user can browse / load / rename / delete saved games here.
  const [libraryOpen, setLibraryOpen] = useState(false)
  // PGN paste — paste any PGN to import a game (like FEN, but full move list).
  const [pgnInput, setPgnInput] = useState('')
  // Pending promotion — set when the user drags a pawn to the last rank.
  // We hold the move until the user picks the piece in the modal so we
  // never auto-queen for them.
  const [pendingPromotion, setPendingPromotion] = useState(null)
  // Crazyhouse — reserve piece picked up and waiting for a target square.
  const [dropPiece, setDropPiece] = useState(null)
  // Save-game modal — replaces the browser prompt() with a real form.
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [saveName, setSaveName] = useState('')
  // Fullscreen board-only mode. Hides header + sidebar + nav so the
  // board can grow to the viewport. Back button restores normal layout.
  const [fullscreen, setFullscreen] = useState(false)
  // Piece set — persists across reloads via localStorage.
  const [pieceSet, setPieceSet] = useState(() => {
    try { return localStorage.getItem('sid-chess-pieces') || 'cburnett' } catch { return 'cburnett' }
  })
  useEffect(() => {
    try { localStorage.setItem('sid-chess-pieces', pieceSet) } catch {}
  }, [pieceSet])
  // Inject the active set's CSS into <head>. Hot-swappable at runtime.
  usePieceSet(pieceSet)
  // Clock state. timeControl is the picked preset (null = no clock).
  // whiteMs / blackMs are the remaining millis; null when no clock.
  const [timeControl, setTimeControl] = useState(TIME_CONTROLS[0])
  const [whiteMs, setWhiteMs] = useState(null)
  const [blackMs, setBlackMs] = useState(null)
  const [flagged, setFlagged] = useState(null)   // 'white' | 'black' on flag fall
  // Eval visibility toggle — peeking at Stockfish's score while you're
  // actively playing (vs engine OR pass-and-play with a friend) is
  // basically cheating, so we default OFF in play/HvH and ON in analyze.
  // Toggle stays in the same session but re-applies the mode default
  // whenever the user switches modes — that's the expected behavior.
  const [showEval, setShowEval] = useState(false)
  // Layout key — bumped on any change that resizes the board container.
  // MUST come after timeControl/fullscreen declarations or we hit TDZ
  // and the page crashes with 'Cannot access timeControl before initialization'.
  const layoutKey = useMemo(
    () => `${fullscreen ? 'fs' : 'win'}-${timeControl.id}`,
    [fullscreen, timeControl.id],
  )
  // ESC key exits fullscreen, mirroring browser fullscreen behavior.
  useEffect(() => {
    if (!fullscreen) return
    const onKey = (e) => { if (e.key === 'Escape') setFullscreen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fullscreen])

  // Tick the active side's clock once per 100ms. Pause when game-over,
  // not started (no clock), or paused (no activeSide).
  useEffect(() => {
    if (!timeControl.baseMs) return    // 'none' control — clocks disabled
    const game = activeGame()
    if (!game || game.isGameOver() || flagged) return
    if (history.length === 0) return    // game hasn't started yet
    const tickActive = game.turn() === 'w' ? 'white' : 'black'
    const setter = tickActive === 'white' ? setWhiteMs : setBlackMs
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const delta = now - last
      last = now
      setter(prev => (prev == null ? prev : Math.max(0, prev - delta)))
    }, 100)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history.length, timeControl, flagged, fen, mode])

  useEffect(() => {
    const loser = whiteMs === 0 ? 'white' : blackMs === 0 ? 'black' : null
    if (!loser) return
    setFlagged(loser)
    setStatus({ kind: 'error', text: `${loser === 'white' ? 'White' : 'Black'} flagged on time` })
  }, [whiteMs, blackMs])

  // Full time back on both clocks — new time control, new game, loaded game.
  const resetClocks = () => {
    setWhiteMs(timeControl.baseMs)
    setBlackMs(timeControl.baseMs)
    setFlagged(null)
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(resetClocks, [timeControl])

  useEffect(() => { document.title = 'Chess · Sid' }, [])

  // Re-apply the eval-visibility default whenever the mode changes —
  // entering analyze auto-shows, returning to play/HvH auto-hides. User
  // can still override via the eyeball toggle after any change.
  useEffect(() => {
    setShowEval(engineMode === 'analyze')
  }, [engineMode])

  // Engine health probe on mount. A server without the Stockfish binary (or
  // no server at all) isn't fatal — standard chess falls back to the bundled
  // browser engine.
  useEffect(() => {
    chessEngineStatus().then(({ data }) => setEngineHealth(data || { status: 'unreachable' }))
  }, [])

  // ── Mode swap — rebuild the active game whenever the user picks a
  // different variant. Uses chess.js for standard/960/offline, chessops
  // for everything else. Resets history + clears engine telemetry so the
  // sidebar doesn't show stale evals from the previous mode.
  const modeMeta = useMemo(() => MODES.find(m => m.id === mode) || MODES[0], [mode])
  const usesChessjs = USES_CHESSJS.has(mode)
  // Variants that DON'T have engine support are forced to pass-and-play.
  // Standard/960/KoTH/3-Check can run the engine for play/analyze.
  const engineSupported = ENGINE_SUPPORTED_MODES.has(mode)
  // Some modes are inherently pass-and-play only:
  //   • offline (by design — user picked the 2-player lane)
  //   • all variants where chessops rules differ from Stockfish's standard
  //     rules (atomic / antichess / horde / crazyhouse / racingKings)
  const forcedPassAndPlay = mode === 'offline' || !engineSupported

  // Put a game on the board and reset everything that described the old one.
  // startFen is only recorded when it isn't the mode's fixed opening position
  // (960 shuffles, pasted FENs) — replays need it.
  const installGame = (gameMode, game, startFen = null) => {
    if (USES_CHESSJS.has(gameMode)) { chessRef.current = game; variantGameRef.current = null }
    else { variantGameRef.current = game; chessRef.current = null }
    installedModeRef.current = gameMode
    startFenRef.current = startFen
    const moves = game.history()
    setFen(game.fen())
    setHistory(moves)
    setEvalHistory(moves.map(() => NO_EVAL)); setVariations([])
    setTelemetry(null)
    setPendingPromotion(null); setDropPiece(null)
    resetClocks()
    setStatus({ kind: 'idle', text: 'Ready' })
    setBoardKey(k => k + 1)
  }

  // Start (or replay) a game in a mode. For chessops variants the opening
  // position is always stored explicitly, so replays don't need to know which
  // chessops version they came from.
  const startGame = (gameMode, startFen = null, movesUci = []) => {
    const game = buildGame(gameMode, startFen) || buildGame(gameMode)
    const from = USES_CHESSJS.has(gameMode) ? startFen : game.fen()
    replayUci(game, movesUci)
    installGame(gameMode, game, from)
  }

  // Build the active game when the mode changes. We do NOT carry FEN across
  // modes — switching variants means a brand new game. On first run, resume
  // the stored game instead, unless the URL asks for a different ?variant=.
  const seenModeRef = useRef(null)
  useEffect(() => {
    const first = seenModeRef.current === null
    const changed = seenModeRef.current !== mode
    seenModeRef.current = mode
    if (first) {
      const urlVariant = new URLSearchParams(window.location.search).get('variant')
      if (resume && (!urlVariant || urlVariant === resume.variant)) {
        startGame(resume.variant, resume.startFen, resume.movesUci)
        setMode(resume.variant)
        if (resume.engineMode) setEngineMode(resume.engineMode)
        if (typeof resume.engineElo === 'number') setEngineElo(resume.engineElo)
        if (resume.playerColor) setPlayerColor(resume.playerColor)
        setStatus({ kind: 'idle', text: 'Restored from last session' })
        return
      }
      startGame(mode)
    } else if (changed && installedModeRef.current !== mode) {
      startGame(mode)
    }
    // When entering a forced pass-and-play mode, swap engineMode to HvH so
    // the engine doesn't try to play a turn against rules it can't handle.
    if (forcedPassAndPlay && engineMode !== 'human-vs-human') {
      setEngineMode('human-vs-human')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  // Persist the game on every move so refresh restores it. Snapshot is
  // per-variant — switching variants overwrites.
  useEffect(() => {
    if (topTab !== 'play') return
    try {
      const game = activeGame()
      const uciList = game ? uciHistory(game) : []
      if (uciList.length === 0) {
        // Empty position → drop the saved state so the next refresh shows
        // the URL-driven default, not a stale game.
        localStorage.removeItem(ENGINE_STATE_KEY)
        return
      }
      const payload = {
        v: 1,
        variant: mode,
        startFen: startFenRef.current,
        movesUci: uciList,
        engineMode,
        engineElo,
        playerColor,
        savedAt: Date.now(),
      }
      localStorage.setItem(ENGINE_STATE_KEY, JSON.stringify(payload))
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, history.length, mode, engineMode, engineElo, playerColor, topTab])

  // ── Live opening detection ───────────────────────────────────────
  // After each completed ply the FE asks the BE to name the line. We
  // keep the LAST known opening in state and only swap to "(out of
  // book)" when the BE returns null — so a 30-move game whose tail
  // wandered off-book still shows the name we identified earlier.
  // - Debounced 300ms so blitz-quick moves don't N+1 the BE.
  // - Gated to matchedPly >= 3 for display (move 1 is noise: "King's
  //   Pawn Game" etc.). Detection still runs from move 1 so the moment
  //   we cross 3 plies the heading appears with the correct name.
  // - Resets when the move list empties (board reset / new game).
  const [openingInfo, setOpeningInfo] = useState(null)
  // null = never identified ↔ { eco, name, slug, matchedPly, outOfBook? }
  const [openingExpanded, setOpeningExpanded] = useState(false)
  const [openingDetail, setOpeningDetail] = useState(null)
  // Cache last-fetched detail keyed by slug so toggling open re-uses it.
  const openingDetailCacheRef = useRef(new Map())

  useEffect(() => {
    // The book is keyed on moves from the standard start, so variants and
    // pasted FENs can't be named.
    if (history.length === 0 || mode !== 'standard' || startFenRef.current) {
      // Fresh board — wipe any prior identification + collapse the panel.
      setOpeningInfo(null)
      setOpeningExpanded(false)
      setOpeningDetail(null)
      return
    }
    let cancelled = false
    const t = setTimeout(async () => {
      const { data, error: err } = await chessIdentifyOpening(history)
      if (cancelled) return
      if (err) return
      const eco  = data?.eco  || null
      const name = data?.name || null
      if (eco && name) {
        setOpeningInfo({
          eco,
          name,
          slug: data.slug,
          matchedPly: data.matchedPly || 0,
          outOfBook: (data.matchedPly || 0) < history.length,
        })
      } else {
        // No prefix match at any depth → stick on the last name we saw,
        // tagged out-of-book. If we never had one in the first place,
        // leave openingInfo as null so the panel stays hidden.
        setOpeningInfo(prev => prev ? { ...prev, outOfBook: true } : null)
      }
    }, 300)
    return () => { cancelled = true; clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history])

  // When the user expands the collapsible, lazy-fetch the full opening
  // record (PGN + computed FEN + the canonical move list) for the body.
  // Cached per slug — switching openings within the same session is free
  // after the first hit on each.
  useEffect(() => {
    if (!openingExpanded || !openingInfo?.slug) {
      setOpeningDetail(null)
      return
    }
    const slug = openingInfo.slug
    const cached = openingDetailCacheRef.current.get(slug)
    if (cached) { setOpeningDetail(cached); return }
    let cancelled = false
    chessGetOpening(slug).then(({ data }) => {
      if (cancelled || !data) return
      openingDetailCacheRef.current.set(slug, data)
      setOpeningDetail(data)
    })
    return () => { cancelled = true }
  }, [openingExpanded, openingInfo?.slug])

  // Accessor — chess.js OR chessops adapter, whichever drives the current
  // mode. ChessBoard treats both identically thanks to the adapter shim.
  const activeGame = () => usesChessjs ? chessRef.current : variantGameRef.current
  // Read on every render, not memoised on fen: a variant that starts from the
  // standard position has the same fen before and after its game is built.
  const turnColor = activeGame()?.turn() === 'b' ? 'black' : 'white'
  // In analyze + pass-and-play, the user drives BOTH sides — movableColor
  // follows whoever's turn it is. In play-vs-engine, lock to the player's
  // chosen colour so they can't move for the engine.
  const bothSidesMovable = engineMode === 'human-vs-human' || engineMode === 'analyze'
  const isPlayerTurn = bothSidesMovable || turnColor === playerColor
  const movableColor = flagged ? null
    : bothSidesMovable ? turnColor : (isPlayerTurn ? playerColor : null)

  // Publish a move that was just played on `game`: position, history, eval
  // slot, and the Fischer increment for whoever moved.
  const commitMove = (game, evaluation = NO_EVAL) => {
    setFen(game.fen())
    setHistory(game.history())
    setEvalHistory(prev => [...prev, evaluation])
    if (timeControl.incMs) {
      const adder = game.turn() === 'w' ? setBlackMs : setWhiteMs
      adder(prev => (prev == null ? prev : prev + timeControl.incMs))
    }
  }

  // Called by ChessBoard when the user finishes a drag/drop legal move.
  // Promotion handling: if the moving side has auto-queen ON, promote to
  // queen silently. Otherwise show the modal picker (Q / R / B / N). Works
  // identically for chess.js modes AND chessops variants.
  const onUserMove = (from, to) => {
    const game = activeGame()
    if (!game) return
    setDropPiece(null)
    const piece = game.get(from)
    const toRank = to[1]
    const isPromotion = piece && piece.type === 'p' &&
      ((piece.color === 'w' && toRank === '8') || (piece.color === 'b' && toRank === '1'))
    if (isPromotion && !(piece.color === 'w' ? autoQueenWhite : autoQueenBlack)) {
      setPendingPromotion({ from, to, color: piece.color })
      return
    }
    try {
      if (!game.move({ from, to, promotion: isPromotion ? 'q' : undefined })) return
    } catch { return }
    commitMove(game)
  }

  // Crazyhouse — second click of a drop: place the held reserve piece.
  const onSquareClick = (square) => {
    if (!dropPiece) return
    const game = activeGame()
    setDropPiece(null)
    if (game?.move({ drop: dropPiece, to: square })) commitMove(game)
  }

  // User picked a promotion piece from the modal — apply the held move.
  const completePromotion = (pieceChar) => {
    const p = pendingPromotion
    if (!p) return
    setPendingPromotion(null)
    const game = activeGame()
    try {
      if (!game.move({ from: p.from, to: p.to, promotion: pieceChar })) return
    } catch { return }
    commitMove(game)
  }

  const cancelPromotion = () => {
    // Restore the board view to current game state — chessground may
    // have already animated the pawn forward; re-set fen pushes it back.
    setPendingPromotion(null)
    const game = usesChessjs ? chessRef.current : variantGameRef.current
    if (game) setFen(game.fen())
  }

  // ── Engine ──
  // Standard chess asks the server's Stockfish first and drops to the bundled
  // browser build once the server can't answer (binary missing, offline).
  // Variants always run in the browser: 960 needs UCI_Chess960, and KoTH /
  // 3-Check are searched under standard rules — the variant win conditions
  // are enforced FE-side by the chessops adapter.
  const askEngine = async (server, local) => {
    if (mode === 'standard' && engineHealth?.status !== 'missing' && engineHealth?.status !== 'unreachable') {
      const { data, error: err } = await server()
      if (!err) return { source: 'server', ...data }
      setEngineHealth(h => ({ ...h, status: 'unreachable' }))
    }
    return local()
  }
  // Stockfish can't read the remaining-checks field of a 3-Check FEN.
  const engineFen = mode === 'threeCheck' ? fen.replace(/ \d\+\d /, ' ') : fen

  // Play the engine's turn.
  useEffect(() => {
    if (!engineSupported || engineMode !== 'play' || isPlayerTurn || flagged) return
    const game = activeGame()
    if (!game || game.isGameOver()) return
    const ctl = new AbortController()
    setThinking(true)
    setStatus({ kind: 'thinking', text: `Engine thinking · ELO ${engineElo}` })
    askEngine(
      () => chessPlay({ fen, elo: engineElo, thinkMs: 600 }),
      () => localPlay(engineFen, { elo: engineElo, chess960: mode === 'chess960', signal: ctl.signal }),
    ).then(data => {
      if (ctl.signal.aborted) return
      setThinking(false)
      setTelemetry(data)
      const move = data.bestmove && game.move(uciToMove(data.bestmove))
      if (!move) throw new Error(data.bestmove ? `Engine move illegal here: ${data.bestmove}` : 'Engine returned no move')
      commitMove(game, { score: data.score || null, depth: data.depth || 0 })
      setStatus({ kind: 'idle', text: 'Your turn' })
    }).catch(err => {
      if (ctl.signal.aborted) return
      setThinking(false)
      setStatus({ kind: 'error', text: err?.message || 'Engine error' })
    })
    return () => { ctl.abort(); setThinking(false) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, isPlayerTurn, engineMode, engineElo, mode, flagged])

  // Auto-analyze in 'analyze' mode (debounced 250ms) for every mode Stockfish
  // understands.
  useEffect(() => {
    if (!engineSupported || engineMode !== 'analyze') return
    const game = activeGame()
    if (!game || game.isGameOver()) { setVariations([]); setStatus({ kind: 'idle', text: 'Game over' }); return }
    const ctl = new AbortController()
    const timer = setTimeout(() => {
      setStatus({ kind: 'analyzing', text: `Analyzing · depth ${analyzeDepth}` })
      askEngine(
        () => chessAnalyze({ fen, multiPv, depth: analyzeDepth, thinkMs: 700 }),
        () => localAnalyze(engineFen, { multiPv, depth: analyzeDepth, chess960: mode === 'chess960', signal: ctl.signal }),
      ).then(data => {
        if (ctl.signal.aborted) return
        setVariations(data.variations || [])
        setTelemetry(data)
        const topScore = data.variations?.[0]?.score || null
        const reached = data.variations?.[0]?.depth || analyzeDepth
        setEvalHistory(prev => (prev.length ? [...prev.slice(0, -1), { score: topScore, depth: reached }] : prev))
        setStatus({ kind: 'idle', text: `Depth ${reached} · ${fmtScore(topScore)}` })
      }).catch(err => {
        if (!ctl.signal.aborted) setStatus({ kind: 'error', text: err?.message || 'Engine error' })
      })
    }, 250)
    return () => { ctl.abort(); clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, engineMode, analyzeDepth, multiPv, mode])

  // ── Controls ──
  // Reset replays the active mode's setup — re-shuffles 960, restarts a
  // chessops variant from defaultPosition, or new() the chess.js game.
  const resetBoard = () => startGame(mode)
  const undoMove = () => {
    // Every rules engine exposes .undo(). In engine play keep rolling back
    // until it's the player's turn, otherwise the engine would just replay.
    const game = activeGame()
    if (!game || !game.undo()) return
    if (engineMode === 'play') {
      const mine = playerColor === 'white' ? 'w' : 'b'
      while (game.turn() !== mine && game.undo()) { /* keep rolling back */ }
    }
    setFen(game.fen())
    setHistory(game.history())
    setEvalHistory(prev => prev.slice(0, game.history().length))
    setPendingPromotion(null); setDropPiece(null)
    setStatus({ kind: 'idle', text: 'Move taken back' })
  }
  const flipBoard = () => setFlipped(f => !f)
  const loadFen = () => {
    const trimmed = fenInput.trim()
    if (!trimmed) return
    try {
      const game = new Chess(trimmed)
      installGame(mode, game, game.fen() === STARTING_FEN ? null : game.fen())
      setStatus({ kind: 'idle', text: 'FEN loaded' })
      setFenInput('')
    } catch (err) {
      setStatus({ kind: 'error', text: `Invalid FEN: ${err.message.replace(/^Invalid FEN: /, '')}` })
    }
  }
  const copyPgn = async () => {
    try {
      const text = usesChessjs
        ? chessRef.current.pgn()
        // chessops adapter doesn't expose a real PGN engine; build one from
        // the starting FEN + SAN list so it pastes into e.g. Lichess analysis.
        : `[Variant "${PGN_VARIANT[mode]}"]\n[SetUp "1"]\n[FEN "${startFenRef.current || ''}"]\n\n${renderPairs(variantGameRef.current?.history() || [])} *`
      await navigator.clipboard.writeText(text)
      setStatus({ kind: 'idle', text: 'PGN copied to clipboard' })
    } catch {
      setStatus({ kind: 'error', text: 'Clipboard unavailable' })
    }
  }

  // "🎯 Challenge a friend" — creates a fresh online match on the BE,
  // stashes the creator's session token (so this tab can post moves as
  // White), and navigates to the live match page. The opponent joins
  // by opening the same share URL and clicking 'Join as Black'.
  const onChallenge = async () => {
    setStatus({ kind: 'thinking', text: 'Creating match…' })
    const { data, error: err } = await chessCreateMatch(timeControl.baseMs
      ? { timeControlId: timeControl.id, baseMs: timeControl.baseMs, incMs: timeControl.incMs }
      : {})
    if (err || !data?.matchId) {
      setStatus({ kind: 'error', text: err || 'Could not create match' })
      return
    }
    try {
      sessionStorage.setItem(`sid-chess-session-${data.matchId}`, data.whiteSession || '')
    } catch {}
    navigate(`/chess/m/${data.matchId}`)
  }

  // Open the Save-game modal pre-filled with a sensible default name.
  // Actual API call happens in confirmSaveGame() once user confirms.
  const openSaveModal = () => {
    setSaveName(`${engineMode === 'play' ? `vs Stockfish ${engineElo}`
                  : engineMode === 'analyze' ? 'Analysis'
                  : 'Pass-and-play'} · ${new Date().toLocaleDateString()}`)
    setSaveModalOpen(true)
  }
  const confirmSaveGame = async () => {
    const name = saveName.trim()
    if (!name) return
    // Saved games rely on chess.js PGN export. For variant games (chessops)
    // we don't have a real PGN engine wired up yet — save the FEN + UCI
    // history string as a fallback so the user still has something to
    // reload (the saved-games panel can render either gracefully).
    const game = usesChessjs ? chessRef.current : variantGameRef.current
    if (!game) { setSaveModalOpen(false); return }
    // Variants end on their own win conditions, not just checkmate.
    const winner = flagged ? other(flagged)
      : game.variantOutcome ? game.variantOutcome()?.winner
      : game.isCheckmate() ? (game.turn() === 'w' ? 'black' : 'white') : null
    const result = winner ? (winner === 'white' ? '1-0' : '0-1')
      : game.isGameOver() ? '1/2-1/2' : '*'
    // UCI list for save (replay-friendly across rules engines). chess.js
    // gives us SAN by default; we ask for verbose so we can stringify each
    // move into UCI. Chessops adapter exposes historyUci() directly.
    const historyUciList = uciHistory(game)
    const moveCount = historyUciList.length
    const pgn = usesChessjs ? chessRef.current.pgn() : `[Variant "${mode}"]\n${historyUciList.join(' ')}`
    const { error: err } = await chessSaveGame({
      name,
      pgn,
      fen: game.fen(),
      side: engineMode === 'play' ? playerColor : null,
      mode: `${mode}/${engineMode}`,
      engineName: engineMode === 'play' && engineSupported ? 'Stockfish' : null,
      engineType: engineMode === 'play' && engineSupported ? 'stockfish' : null,
      engineStrength: engineMode === 'play' && engineSupported ? engineElo : null,
      timeControl: timeControl?.id || 'none',
      result,
      moveCount,
      variant: mode,
      startFen: startFenRef.current,
      movesUci: historyUciList.join(' '),
    })
    setSaveModalOpen(false)
    if (err) setStatus({ kind: 'error', text: `Save failed: ${err}` })
    else { setStatus({ kind: 'idle', text: `Saved as "${name}"` }); setSavedRefresh(k => k + 1) }
  }

  const loadSavedGame = (row) => {
    const variant = MODES.some(m => m.id === row.variant) ? row.variant : 'standard'
    if (USES_CHESSJS.has(variant)) {
      // Standard / offline / legacy rows → chess.js PGN replay.
      const chess = new Chess()
      try {
        chess.loadPgn(row.pgn || '')
      } catch (err) {
        setStatus({ kind: 'error', text: `Couldn't load: ${err.message}` })
        setLibraryOpen(false); setTopTab('play')
        return
      }
      installGame(variant, chess, chess.getHeaders().FEN || null)
    } else {
      // Variant row → start position + replay of the UCI sequence.
      startGame(variant, row.startFen || null, (row.movesUci || '').split(/\s+/).filter(Boolean))
    }
    setMode(variant)
    // Resume in the mode it was saved from ("standard/play"); imported and
    // archived live games have no engine side, so open those for analysis.
    const savedMode = (row.mode || '').split('/')[1]
    setEngineMode(ENGINE_SUPPORTED_MODES.has(variant) ? (savedMode || 'analyze') : 'human-vs-human')
    if (row.side === 'white' || row.side === 'black') setPlayerColor(row.side)
    if (row.engineStrength) setEngineElo(row.engineStrength)
    setLibraryOpen(false)
    setTopTab('play')
    setStatus({ kind: 'idle', text: `Loaded "${row.name}"` })
  }
  // Apply a PGN string to the board. Used by both the textarea paste
  // ('Load PGN' button) and the file-upload picker. Decoupled from
  // pgnInput state so callers can hand us a string directly.
  const applyPgn = (raw) => {
    const trimmed = String(raw || '').trim()
    if (!trimmed) return
    const chess = new Chess()
    try { chess.loadPgn(trimmed) }
    catch (err) {
      setStatus({ kind: 'error', text: `Invalid PGN: ${err.message}` })
      return
    }
    installGame(mode, chess, chess.getHeaders().FEN || null)
    setStatus({ kind: 'idle', text: `Loaded ${chess.history().length}-ply PGN` })
  }
  const loadPgn = () => {
    applyPgn(pgnInput)
    setPgnInput('')
  }

  const activeGameInstance = usesChessjs ? chessRef.current : variantGameRef.current
  const isGameOver = !!flagged || !!(activeGameInstance && activeGameInstance.isGameOver())
  const gameOverReason = (() => {
    const c = activeGameInstance
    if (flagged) return `${flagged === 'white' ? 'Black' : 'White'} wins on time`
    if (!c || !c.isGameOver()) return null
    if (!usesChessjs && typeof c.variantOutcome === 'function') {
      const outcome = c.variantOutcome()
      if (outcome) {
        if (outcome.winner === 'white') return `${modeMeta.label} · White wins`
        if (outcome.winner === 'black') return `${modeMeta.label} · Black wins`
        return `${modeMeta.label} · Draw`
      }
    }
    if (c.isCheckmate()) return `Checkmate · ${c.turn() === 'w' ? 'Black' : 'White'} wins`
    if (c.isStalemate()) return 'Stalemate'
    if (c.isInsufficientMaterial()) return 'Draw — insufficient material'
    if (typeof c.isThreefoldRepetition === 'function' && c.isThreefoldRepetition()) return 'Draw — threefold repetition'
    if (c.isDraw && c.isDraw()) return 'Draw — 50-move rule'
    return 'Game over'
  })()

  // Analyze scores the position on the board; play mode has the score that
  // came with the engine's last move.
  const evalScore = engineMode === 'analyze'
    ? variations[0]?.score
    : [...evalHistory].reverse().find(e => e.score)?.score

  const lastUci = activeGameInstance ? uciHistory(activeGameInstance).pop() : null
  const lastSquares = lastUci
    ? (lastUci[1] === '@' ? [lastUci.slice(2)] : [lastUci.slice(0, 2), lastUci.slice(2, 4)])
    : null
  const pockets = variantGameRef.current && !usesChessjs ? variantGameRef.current.pockets() : null
  const dropSquares = dropPiece ? activeGameInstance.dropDests(dropPiece) : []
  const boardProps = {
    chess: activeGameInstance,
    fen, orientation, movableColor, layoutKey,
    onMove: onUserMove,
    lastMove: lastSquares,
    dropSquares, onSquareClick,
    candidateMoves: engineMode === 'analyze' ? variations.slice(0, 3).map(v => v.pv?.[0]).filter(Boolean) : [],
  }
  const pocketFor = (color) => pockets && (
    <Pocket color={color} pieces={pockets[color]} pieceSet={pieceSet}
      active={!isGameOver && color === turnColor}
      selected={color === turnColor ? dropPiece : null}
      onSelect={(piece) => setDropPiece(p => (p === piece ? null : piece))} />
  )

  // ── Fullscreen render: just the board + eval bar + clocks + back button.
  // No sidebar, no header. Footer is hidden via ConditionalFooter at the
  // App level (it already hides on '/'). We use position:fixed inset:0 so
  // the entire viewport becomes the board.
  // Promotion picker — overlay rendered on top of the board (works both
  // in normal layout AND fullscreen via z-50).
  const promotionPicker = pendingPromotion && (
    <PromotionPicker
      color={pendingPromotion.color}
      pieceSet={pieceSet}
      allowKing={mode === 'antichess'}
      onPick={completePromotion}
      onCancel={cancelPromotion}
    />
  )

  // Portalled to <body>: the page wrapper is its own stacking context, so a
  // z-index inside it can't rise above the navbar or footer.
  if (fullscreen) {
    return createPortal(
      <div className="fixed inset-0 bg-bg z-[70] flex items-center justify-center p-3 sm:p-6">
        {promotionPicker}
        {/* Back button — top-left corner, always visible */}
        <button onClick={() => setFullscreen(false)}
          className="absolute top-4 left-4 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                     bg-surface-1/90 border border-line-strong hover:border-accent/60
                     text-ink-1 hover:text-accent text-xs font-semibold transition-colors">
          <ArrowLeftOutlined /> Back
        </button>
        {/* Status pill — fullscreen has no status bar, surface the basics */}
        <div className="absolute top-4 right-4 z-10 flex items-center gap-2 text-[11px]">
          <span className={`px-2 py-0.5 rounded-lg border font-mono ${
            status.kind === 'error' ? 'border-accent-rose/40 bg-accent-rose/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
            : (thinking || status.kind === 'thinking' || status.kind === 'analyzing') ? 'border-accent-cyan/40 bg-accent-cyan/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'
            : 'border-line-strong bg-surface-1/60 text-ink-2'
          }`}>
            {(thinking || status.kind === 'thinking' || status.kind === 'analyzing') && (
              <InlineThinkOrb state="solving" className="mr-1.5" aria-label="Engine solving" />
            )}
            {status.text}{isGameOver && ` · ${gameOverReason}`}
          </span>
        </div>
        {/* Board + side rails. max-h ensures it scales to viewport height
            even on tall windows; aspect-square inside keeps it a square. */}
        <div className="flex gap-3 items-center w-full justify-center" style={{ height: 'min(100%, calc(100vh - 60px))' }}>
          {showEval && engineSupported && <EvalBar score={evalScore} orientation={orientation} />}
          {timeControl.baseMs != null && (
            <div className="w-24 sm:w-28">
              <Clocks
                white={whiteMs} black={blackMs}
                activeSide={isGameOver || flagged ? null
                            : history.length === 0 ? null
                            : turnColor}
                orientation={orientation}
              />
            </div>
          )}
          <div style={{ width: 'min(calc(100vh - 60px), 100%)', maxWidth: '100%' }}>
            {pocketFor(other(orientation))}
            <ChessBoard key={`fs-${mode}-${boardKey}`} {...boardProps} />
            {pocketFor(orientation)}
          </div>
        </div>
      </div>,
      document.body,
    )
  }

  // Variant-specific status row (3-Check counters / KoTH hill / Atomic blast info).
  const threeCheckCounts = (mode === 'threeCheck' && variantGameRef.current)
    ? variantGameRef.current.threeCheckCounts() : null

  return (
    <div className="relative min-h-screen bg-bg text-ink-1 pt-24 sm:pt-32 pb-16 px-3 sm:px-6">
      <AmbientBackdrop hues={['var(--cat-eng)', 'var(--accent)']} className="fixed" />
      {promotionPicker}
      <div className="max-w-6xl mx-auto">
        <Header engineHealth={engineHealth} onFullscreen={() => setFullscreen(true)} />

        {/* ── Top-level tabs ── peer sections of /chess. Puzzles & Online live
            up here so the user doesn't have to scroll past the entire play
            stack to find them. */}
        <TopTabs value={topTab} onChange={setTopTab} />

        {topTab === 'play' && (
          <>
            {/* ── Mode chip row — variants live here. ONE shared board renders
                whichever rules engine the active mode requires. Chessops drives
                atomic / antichess / horde / crazyhouse / racingKings / koth /
                threeCheck; chess.js drives standard / 960 / offline. */}
            <ModeChips
              value={mode} onChange={setMode}
              modes={MODES}
            />

            <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[1fr_320px] mt-4">
              {/* ── Board column ── Board renders FIRST on mobile (order -1)
                  so the playing surface is the first thing on screen; the
                  settings ModeBar drops below it until lg. */}
              <div className="flex flex-col gap-3">
                <ModeBar
                  engineMode={engineMode} setEngineMode={setEngineMode}
                  playerColor={playerColor} setPlayerColor={setPlayerColor}
                  engineElo={engineElo} setEngineElo={setEngineElo}
                  analyzeDepth={analyzeDepth} setAnalyzeDepth={setAnalyzeDepth}
                  multiPv={multiPv} setMultiPv={setMultiPv}
                  autoQueenWhite={autoQueenWhite} setAutoQueenWhite={setAutoQueenWhite}
                  autoQueenBlack={autoQueenBlack} setAutoQueenBlack={setAutoQueenBlack}
                  forcedPassAndPlay={forcedPassAndPlay}
                  modeId={mode}
                />

                {/* Variant info row — for chessops modes, show the rule
                    summary + any per-variant counters (3-Check, KoTH hill). */}
                {mode !== 'standard' && (
                  <VariantInfoStrip
                    modeId={mode}
                    threeCheckCounts={threeCheckCounts}
                  />
                )}

                <div className="flex gap-2 sm:gap-3 touch-manipulation -order-1 lg:order-none">
                  {/* EvalBar — disabled in variants where Stockfish would
                      lie (atomic explosions / antichess captures-only /
                      horde / crazyhouse / racing kings). */}
                  {showEval && engineSupported && (
                    <div className="hidden sm:block">
                      <EvalBar score={evalScore} orientation={orientation} />
                    </div>
                  )}
                  {timeControl.baseMs != null && (
                    <div className="w-20 sm:w-24 shrink-0">
                      <Clocks
                        white={whiteMs} black={blackMs}
                        activeSide={isGameOver || flagged ? null
                                    : history.length === 0 ? null
                                    : turnColor}
                        orientation={orientation}
                      />
                    </div>
                  )}
                  {/* Board sized from the viewport: as wide as the column
                      allows, capped by the window height minus page chrome so
                      the whole board fits on screen without scrolling. */}
                  <div
                    className="flex-1 min-w-0 w-full mx-auto"
                    style={{ maxWidth: 'min(100%, max(300px, calc(100vh - 240px)))' }}
                  >
                    {pocketFor(other(orientation))}
                    <ChessBoard key={`board-${mode}-${boardKey}`} {...boardProps} />
                    {pocketFor(orientation)}
                  </div>
                </div>

                <StatusBar
                  status={status} thinking={thinking}
                  isGameOver={isGameOver} gameOverReason={gameOverReason}
                  onUndo={undoMove} canUndo={history.length > 0 && !flagged} onFlip={flipBoard}
                  onReset={resetBoard} onCopyPgn={copyPgn}
                  onSave={openSaveModal}
                  onChallenge={mode === 'standard' ? onChallenge : null}
                  showEval={showEval}
                  onToggleEval={engineSupported ? () => setShowEval(v => !v) : null}
                />

                {/* FEN / PGN import only for standard chess.js modes. */}
                {usesChessjs && (
                  <>
                    <FenImport
                      value={fenInput} setValue={setFenInput} onLoad={loadFen} currentFen={fen}
                    />
                    <PgnImport
                      value={pgnInput} setValue={setPgnInput} onLoad={loadPgn}
                    />
                    <PgnDatabaseLoader onLoad={applyPgn} />
                  </>
                )}
              </div>

              {/* ── Sidebar ── */}
              <div className="flex flex-col gap-3">
                {engineSupported && (
                  <EnginePanel telemetry={telemetry} status={status} thinking={thinking} />
                )}
                {engineMode === 'analyze' && variations.length > 0 && (
                  <div className="hidden md:block">
                    <Variations variations={variations} chess={activeGameInstance} />
                  </div>
                )}
                <div className="glass-surface rounded-2xl p-3">
                  {openingInfo && openingInfo.matchedPly >= 3 && mode === 'standard' && (
                    <OpeningHeading
                      info={openingInfo}
                      expanded={openingExpanded}
                      onToggle={() => setOpeningExpanded(v => !v)}
                      detail={openingDetail}
                    />
                  )}
                  <p className="text-[10px] uppercase tracking-wider text-ink-3 mb-2">Moves</p>
                  <MoveList history={history} evalHistory={evalHistory} />
                </div>
                {showEval && engineSupported && evalHistory.some(e => e?.score) && (
                  <div className="glass-surface rounded-2xl p-3 hidden md:block">
                    <p className="text-[10px] uppercase tracking-wider text-ink-3 mb-2">Eval over time</p>
                    <EvalGraph history={evalHistory} />
                  </div>
                )}
                <TimeControlPicker value={timeControl} onChange={setTimeControl} />
                <PieceSetPicker value={pieceSet} onChange={setPieceSet} />
              </div>
            </div>

            {/* ECO opening database — only meaningful in standard chess.
                Collapsed by default. */}
            {mode === 'standard' && <OpeningExplorer defaultOpen={false} />}

            {/* Variants rules-only reference card — shown when the user is in
                a chessops variant, gives the canonical rule summary. NO board:
                the only board on this page is the one above. */}
            {mode !== 'standard' && mode !== 'offline' && (
              <VariantsRulesCard activeMode={mode} />
            )}
          </>
        )}

        {topTab === 'puzzles' && (
          <div className="mt-2">
            <PuzzleTrainer />
          </div>
        )}

        {topTab === 'online' && (
          <div className="mt-2 space-y-4">
            <LiveGamesLobby defaultOpen={true} />
            <div className="glass-surface rounded-2xl p-4">
              <p className="text-sm text-ink-2">
                Challenge a friend from the Play tab's <span className="text-accent">Challenge</span> button —
                or join an open match above.
              </p>
            </div>
          </div>
        )}

        {topTab === 'saved' && (
          <div className="mt-2">
            <SavedGames refreshKey={savedRefresh} onLoad={loadSavedGame} />
          </div>
        )}
      </div>

      {/* Save-game modal — replaces window.prompt with antd input */}
      <Modal
        open={saveModalOpen}
        onCancel={() => setSaveModalOpen(false)}
        onOk={confirmSaveGame}
        title="Save game"
        okText="Save"
        okButtonProps={{ disabled: !saveName.trim() }}
        cancelText="Cancel"
      >
        <div className="space-y-3 py-2">
          <p className="text-xs text-ink-2">
            Give this game a name. {history.length} ply, {isGameOver ? 'finished' : 'in progress'}.
          </p>
          <Input
            size="large"
            value={saveName}
            onChange={e => setSaveName(e.target.value)}
            onPressEnter={confirmSaveGame}
            placeholder="e.g. Najdorf vs Stockfish 1500"
            maxLength={80}
            autoFocus
          />
        </div>
      </Modal>

      {/* Library modal — full SavedGames panel tucked behind a button */}
      <Modal
        open={libraryOpen}
        onCancel={() => setLibraryOpen(false)}
        footer={null}
        title="Saved games"
        width={520}
      >
        <SavedGames refreshKey={savedRefresh} onLoad={loadSavedGame} />
      </Modal>
    </div>
  )
}

// ── Header ──
function Header({ engineHealth, onFullscreen }) {
  return (
    <header className="mb-6">
      <div className="flex items-end justify-between gap-3 mb-2 flex-wrap">
        <div>
          <p className="eyebrow mb-2">~/chess</p>
          <SplitHeading
            as="h1"
            className="text-h2 font-semibold tracking-tight"
            text="Play, analyze, *outthink.*"
            animateOnMount
          />
          <p className="mt-1 text-xs font-mono text-ink-3">
            {MODES.length} variants · lichess puzzles · Stockfish analysis
          </p>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <button onClick={onFullscreen}
            title="Fullscreen board (ESC to exit)"
            className="px-2 py-1 rounded-lg border border-accent/40 bg-accent/10 text-accent hover:bg-accent/20 font-semibold inline-flex items-center gap-1">
            <FullscreenOutlined /> Fullscreen
          </button>
          {engineHealth?.status === 'ok' ? (
            <span className="px-2 py-0.5 rounded-lg border border-accent-emerald/40 bg-accent-emerald/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]">
              Stockfish online
            </span>
          ) : engineHealth?.status === 'missing' || engineHealth?.status === 'unreachable' ? (
            <span title="The server's Stockfish isn't available, so the engine runs in your browser instead."
              className="px-2 py-0.5 rounded-lg border border-accent-cyan/40 bg-accent-cyan/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
              Stockfish in your browser
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-lg border border-line-strong bg-surface-1/60 text-ink-2">
              Engine status…
            </span>
          )}
        </div>
      </div>
      <p className="text-sm text-ink-2 max-w-2xl">
        Stockfish on the server, chessground board on the client. Play vs the engine,
        analyze any position, or import a FEN / export a PGN.
      </p>
    </header>
  )
}

// ── Top-level tabs ── Play / Puzzles / Online / Saved.
// Variants live INSIDE the Play tab (mode chip row) so the user never has
// to scroll past the entire play stack to find puzzles or vice-versa.
function TopTabs({ value, onChange }) {
  const tabs = [
    { id: 'play',    label: 'Play',    icon: <AimOutlined /> },
    { id: 'puzzles', label: 'Puzzles', icon: <BookOutlined /> },
    { id: 'online',  label: 'Online',  icon: <SendOutlined /> },
    { id: 'saved',   label: 'Saved',   icon: <SaveOutlined /> },
  ]
  return (
    <div className="glass-surface rounded-2xl p-2 mb-4 flex items-center gap-1 flex-wrap">
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          aria-pressed={value === t.id}
          className={`text-xs font-semibold px-3 min-h-[44px] sm:min-h-[34px] sm:py-1.5 rounded-lg transition-colors inline-flex items-center gap-1.5 ${
            value === t.id
              ? 'bg-accent/90 text-accent-ink shadow-sm'
              : 'text-ink-2 hover:text-ink-1 hover:bg-surface-2/70'
          }`}>
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  )
}

// ── Mode chip row — sits above the board inside the Play tab. Changing
// the mode resets the board to that variant's starting position. The board
// component below uses chess.js for standard/960/offline and the chessops
// adapter for everything else; same chessground render in either case.
// Variant picker — themed segmented control. Every variant stays visible
// (the row wraps on small screens, never scrolls); the active segment is a
// solid accent pill, the rest sit flat on the glass track. ≥44px targets
// on touch via min-height.
function ModeChips({ value, onChange, modes }) {
  return (
    <div className="glass-surface rounded-2xl p-2" role="group" aria-label="Game variant">
      <div className="flex items-center gap-1 flex-wrap">
        <span className="text-[10px] uppercase tracking-wider text-ink-3 px-2">Mode</span>
        {modes.map(m => (
          <button key={m.id} onClick={() => onChange(m.id)}
            aria-pressed={value === m.id}
            title={m.engine ? `${m.label} · Stockfish supported` : `${m.label} · Pass-and-play only (chessops rules)`}
            className={`text-[11px] font-semibold px-3 min-h-[44px] sm:min-h-[34px] sm:py-1.5 rounded-lg transition-colors inline-flex items-center gap-1.5 ${
              value === m.id
                ? 'bg-accent/90 text-accent-ink shadow-sm'
                : 'text-ink-2 hover:text-ink-1 hover:bg-surface-2/70'
            }`}>
            <span className="text-sm leading-none">{m.icon}</span>
            {m.label}
            {!m.engine && m.id !== 'offline' && (
              <span className={`text-[9px] uppercase tracking-wider ml-0.5 ${
                value === m.id ? 'text-accent-ink' : 'text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]'
              }`}>chessops</span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Variant info strip — surfaced just under the mode chips, gives the
// rule summary + per-variant live counters (3-Check counts, KoTH hint).
const VARIANT_BLURB = {
  chess960:    'Back rank shuffled. Bishops on opposite colours, king between rooks. Castling adapts to starting files.',
  koth:        'First king to reach d4, e4, d5 or e5 wins. Checkmate ends the game as normal.',
  threeCheck:  'First side to deliver three checks wins. Mate also ends the game.',
  atomic:      "Captures detonate a 3×3 square (pawns excepted). Explode the opponent's king to win. Rules by chessops.",
  antichess:   'Captures are mandatory. No check, no mate. First to lose all pieces wins. Rules by chessops.',
  horde:       'White has 36 pawns and no other pieces. White wins by mating Black; Black wins by capturing every pawn. Rules by chessops.',
  crazyhouse:  'Captured pieces switch sides and join your reserve. Drops are a move. Rules by chessops.',
  racingKings: 'No checks allowed. First king to reach the 8th rank wins. Rules by chessops.',
  offline:     'Pass-and-play — two humans on one device. No engine, no network. Standard rules.',
}
function VariantInfoStrip({ modeId, threeCheckCounts }) {
  const blurb = VARIANT_BLURB[modeId]
  if (!blurb) return null
  return (
    <div className="glass-surface rounded-2xl p-3 flex items-start gap-3 flex-wrap">
      <p className="text-xs text-ink-2 leading-relaxed flex-1 min-w-[200px]">
        {blurb}
      </p>
      {modeId === 'threeCheck' && threeCheckCounts && (
        <div className="flex items-center gap-2 text-[11px] font-mono shrink-0">
          <span className="text-ink-2">Checks:</span>
          <span className="text-accent">W {threeCheckCounts.white}/3</span>
          <span className="text-ink-3">·</span>
          <span className="text-accent">B {threeCheckCounts.black}/3</span>
        </div>
      )}
      {modeId === 'koth' && (
        <div className="text-[11px] font-mono shrink-0 text-accent">
          <span className="text-ink-3">Hill:</span> d4 · e4 · d5 · e5
        </div>
      )}
    </div>
  )
}

// ── Mode + colour + slider bar ──
// forcedPassAndPlay = true when the active variant has rules Stockfish can't
// play (atomic, antichess, etc.). We grey-out Play / Analyze in that case and
// surface a helpful pill explaining why.
// antd size presets don't cover the compact chip sizing these bars use.
const CHIP_CLS = '!text-[11px] !font-semibold !h-auto !px-3 !py-2 sm:!px-2.5 sm:!py-1 min-h-[44px] sm:min-h-0 !rounded-lg'
const TOGGLE_CLS = '!text-[10px] !font-semibold !h-auto !px-2 !py-1 !rounded-lg'

function ModeBar({ engineMode, setEngineMode, playerColor, setPlayerColor, engineElo, setEngineElo, analyzeDepth, setAnalyzeDepth, multiPv, setMultiPv, autoQueenWhite, setAutoQueenWhite, autoQueenBlack, setAutoQueenBlack, forcedPassAndPlay, modeId }) {
  const ENGINE_MODES = [
    { id: 'play',            label: 'Play vs engine', icon: <AimOutlined />,    engine: true },
    { id: 'analyze',         label: 'Analyze',        icon: <SearchOutlined />, engine: true },
    { id: 'human-vs-human',  label: 'Pass and play',  icon: <TeamOutlined />,   engine: false },
  ]
  return (
    <div className="glass-surface rounded-2xl p-3 flex items-center gap-2 flex-wrap">
      {ENGINE_MODES.map(m => {
        const disabled = m.engine && forcedPassAndPlay
        return (
        <Button key={m.id} onClick={() => !disabled && setEngineMode(m.id)}
          disabled={disabled}
          variant={engineMode === m.id ? 'tonal' : 'ghost'}
          title={disabled ? `Stockfish can't play ${modeId} — Pass-and-play only.` : ''}
          icon={m.icon}
          className="!text-xs !font-semibold !h-auto !px-3 !py-1.5 !rounded-lg">
          {m.label}
        </Button>
      )})}
      {forcedPassAndPlay && (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-line-strong bg-surface-1/60 text-ink-2 ml-1">
          Engine: variant unsupported
        </span>
      )}
      {engineMode === 'play' && !forcedPassAndPlay && (
        <>
          <span className="text-[10px] text-ink-3 mx-1">·</span>
          <span className="text-[10px] text-ink-2">You:</span>
          <div className="flex items-center gap-1">
            {[{ id: 'white', label: 'White' }, { id: 'black', label: 'Black' }].map(c => (
              <Button key={c.id} onClick={() => setPlayerColor(c.id)}
                variant={playerColor === c.id ? 'tonal' : 'ghost'}
                className={TOGGLE_CLS}>{c.label}</Button>
            ))}
          </div>
          <span className="text-[10px] text-ink-3 mx-1">·</span>
          <label className="text-[10px] text-ink-2 flex items-center gap-1.5">
            Engine ELO
            <input type="range" min="1320" max="3190" step="50" value={engineElo}
              onChange={e => setEngineElo(parseInt(e.target.value, 10))}
              className="w-24 accent-accent" />
            <span className="text-accent font-mono text-[11px] w-10 text-right">{engineElo}</span>
          </label>
        </>
      )}
      {engineMode === 'analyze' && (
        <>
          <span className="text-[10px] text-ink-3 mx-1">·</span>
          <label className="text-[10px] text-ink-2 flex items-center gap-1.5">
            Depth
            <input type="range" min="6" max="22" step="1" value={analyzeDepth}
              onChange={e => setAnalyzeDepth(parseInt(e.target.value, 10))}
              className="w-24 accent-accent-cyan" />
            <span className="text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] font-mono text-[11px] w-6 text-right">{analyzeDepth}</span>
          </label>
          <span className="text-[10px] text-ink-3 mx-1">·</span>
          <label className="text-[10px] text-ink-2 flex items-center gap-1.5"
                 title="How many parallel best lines Stockfish returns. 1 = best move only (fast). 3-5 = see runners-up.">
            MultiPV
            <input type="range" min="1" max="5" step="1" value={multiPv}
              onChange={e => setMultiPv(parseInt(e.target.value, 10))}
              className="w-16 accent-accent-fuchsia" />
            <span className="text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))] font-mono text-[11px] w-4 text-right">{multiPv}</span>
          </label>
        </>
      )}
      {/* Per-side auto-queen toggles — always visible, toggleable mid-game.
          OFF = pop the promotion picker; ON = silently queen for that side. */}
      <span className="text-[10px] text-ink-3 mx-1">·</span>
      <div className="flex items-center gap-1">
        <span className="text-[10px] text-ink-3">Auto-Q</span>
        <Button onClick={() => setAutoQueenWhite(v => !v)}
          title="Auto-queen for white promotions"
          variant={autoQueenWhite ? 'tonal' : 'ghost'}
          className={TOGGLE_CLS}>♕ W</Button>
        <Button onClick={() => setAutoQueenBlack(v => !v)}
          title="Auto-queen for black promotions"
          variant={autoQueenBlack ? 'tonal' : 'ghost'}
          className={TOGGLE_CLS}>♛ B</Button>
      </div>
    </div>
  )
}

// ── Status + action buttons row ──
function StatusBar({ status, thinking, isGameOver, gameOverReason, onUndo, canUndo, onFlip, onReset, onCopyPgn, onSave, onChallenge, showEval, onToggleEval }) {
  return (
    <div className="glass-surface rounded-2xl p-3 flex items-center justify-between gap-2 flex-wrap">
      <span className={`text-xs font-mono ${
        status.kind === 'error' ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
        : status.kind === 'thinking' || status.kind === 'analyzing' ? 'text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'
        : 'text-ink-2'
      }`}>
        {thinking && <InlineThinkOrb state="solving" className="mr-2" aria-label="Engine solving" />}
        {status.text}
        {isGameOver && ` · ${gameOverReason}`}
      </span>
      {/* Action buttons — wrap to a second row on mobile so they don't
          cram into a single line on narrow screens. Each button has a
          40×40 minimum tap target on mobile per Apple HIG / Material. */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Button onClick={onUndo}
          disabled={!canUndo}
          title="Roll one move back (two in engine play)"
          variant="ghost" icon={<UndoOutlined />} className={CHIP_CLS}>
          Take back
        </Button>
        <Button onClick={onFlip} variant="ghost" icon={<SwapOutlined />} className={CHIP_CLS}>
          Flip
        </Button>
        {/* Eval visibility toggle — off during play / human-vs-human so
            Stockfish's score doesn't give away the answer; user can
            still peek with one click. Auto-syncs to the mode default
            (analyze=on, play/HvH=off) on mode change. Hidden in variants
            Stockfish can't score. */}
        {onToggleEval && (
          <Button onClick={onToggleEval}
            title={showEval ? 'Hide engine eval' : 'Show engine eval'}
            variant={showEval ? 'info' : 'ghost'}
            icon={showEval ? <EyeOutlined /> : <EyeInvisibleOutlined />}
            className={CHIP_CLS}>
            Eval
          </Button>
        )}
        <Button onClick={onReset} variant="danger" icon={<ReloadOutlined />} className={CHIP_CLS}>
          New game
        </Button>
        <Button onClick={onCopyPgn} variant="tonal" icon={<CopyOutlined />} className={CHIP_CLS}>
          Copy PGN
        </Button>
        <Button onClick={onSave} variant="success" icon={<SaveOutlined />} className={CHIP_CLS}>
          Save game
        </Button>
        {onChallenge && (
          <Button onClick={onChallenge} variant="tonal" icon={<SendOutlined />} className={CHIP_CLS}>
            Challenge
          </Button>
        )}
      </div>
    </div>
  )
}

// ── Promotion picker ──
// Centred modal with the 4 promotion pieces (Q R B N) rendered as SVGs
// from the user's active piece set, so the picker matches the board look.
// Click any piece to apply; click backdrop or × to cancel.
function PromotionPicker({ color, pieceSet, allowKing, onPick, onCancel }) {
  // chess.js uses lowercase piece chars for moves.
  const choices = [
    { piece: 'q', label: 'Queen'  },
    { piece: 'r', label: 'Rook'   },
    { piece: 'b', label: 'Bishop' },
    { piece: 'n', label: 'Knight' },
    ...(allowKing ? [{ piece: 'k', label: 'King' }] : []),
  ]
  // Filename letter for the SVG (cburnett etc. use uppercase role letters).
  const colorLetter = color === 'w' ? 'w' : 'b'
  return createPortal(
    <div className="fixed inset-0 z-[80] bg-bg/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onCancel}>
      <div onClick={e => e.stopPropagation()}
        className="glass-surface rounded-2xl p-6 max-w-md w-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-accent">
            Promote pawn
          </h3>
          <button onClick={onCancel}
            className="text-xs text-ink-3 hover:text-ink-1 px-2 py-1 rounded border border-line hover:border-line-strong inline-flex items-center gap-1">
            <CloseOutlined /> Cancel
          </button>
        </div>
        <p className="text-xs text-ink-2 mb-4">Pick what your pawn becomes.</p>
        <div className="grid grid-cols-4 gap-2">
          {choices.map(c => (
            <button key={c.piece}
              onClick={() => onPick(c.piece)}
              className="group aspect-square rounded-lg bg-surface-1/60 border-2 border-line hover:border-accent hover:bg-accent/10 transition-colors flex flex-col items-center justify-center p-1">
              <img
                src={`/piece/${pieceSet}/${colorLetter}${c.piece.toUpperCase()}.svg`}
                alt={c.label}
                className="w-full h-full max-w-[88px] max-h-[88px] object-contain"
              />
              <span className="text-[10px] uppercase tracking-wider text-ink-3 group-hover:text-accent mt-1">
                {c.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}

// ── FEN import box ──
function FenImport({ value, setValue, onLoad, currentFen }) {
  return (
    <div className="glass-surface rounded-2xl p-3 space-y-2">
      <label className="text-[10px] uppercase tracking-wider text-ink-3 block">Import FEN</label>
      <div className="flex gap-2">
        <input value={value} onChange={e => setValue(e.target.value)}
          placeholder="rnbqkbnr/... w KQkq - 0 1"
          className="flex-1 bg-surface-elevated border border-line rounded-lg px-3 py-1.5 text-xs font-mono text-ink-1 focus:outline-none focus:border-accent/60" />
        <button onClick={onLoad}
          disabled={!value.trim()}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-accent/40 bg-accent/15 text-accent hover:bg-accent/25 disabled:opacity-40 disabled:cursor-not-allowed">
          Load
        </button>
      </div>
      <p className="text-[10px] text-ink-3 font-mono truncate">Current: {currentFen}</p>
    </div>
  )
}

// ── PGN import box ──
// Same shape as FEN import but textarea-sized for full game move lists.
// PGN export already lives behind the 'Copy PGN' button on the status bar.
function PgnImport({ value, setValue, onLoad }) {
  return (
    <div className="glass-surface rounded-2xl p-3 space-y-2">
      <label className="text-[10px] uppercase tracking-wider text-ink-3 block">Import PGN</label>
      <textarea value={value} onChange={e => setValue(e.target.value)}
        placeholder={'1. e4 e5 2. Nf3 Nc6 3. Bb5 ...'}
        rows={3}
        className="w-full bg-surface-elevated border border-line rounded-lg px-3 py-1.5 text-xs font-mono text-ink-1 focus:outline-none focus:border-accent/60 resize-y" />
      <button onClick={onLoad}
        disabled={!value.trim()}
        className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-accent/40 bg-accent/15 text-accent hover:bg-accent/25 disabled:opacity-40 disabled:cursor-not-allowed">
        Load PGN
      </button>
    </div>
  )
}

// ── Live opening heading ──
// Collapsible chip that sits above the move list on the sidebar.
// Collapsed view = a single tappable row with ECO + name. Expanded
// view shows the canonical SAN sequence + PGN string + a copy button.
// The "out of book" tag appears when the live game has wandered past
// the line we recognise — the displayed name stays the LAST identified
// one rather than regressing to a shorter / less specific match.
function OpeningHeading({ info, expanded, onToggle, detail }) {
  if (!info) return null
  const pgnFromDetail = detail?.pgn || (Array.isArray(detail?.moves) ? renderPairs(detail.moves) : '')
  const copyPgn = async () => {
    const text = detail?.pgn || pgnFromDetail || ''
    if (!text) return
    try { await navigator.clipboard.writeText(text) } catch {}
  }
  return (
    <div className="mb-3 -mt-1">
      <button
        type="button"
        onClick={onToggle}
        className={`w-full flex items-center justify-between gap-2 text-left rounded-lg border px-2.5 py-1.5 transition-colors
          ${expanded
            ? 'border-accent/50 bg-accent/10'
            : 'border-accent/25 bg-accent/5 hover:bg-accent/10'}`}
        title={info.name}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className={`inline-block text-[10px] leading-none transition-transform ${expanded ? 'rotate-90' : ''} text-accent`}>▶</span>
          <span className="text-[10px] uppercase tracking-wider text-accent">Opening</span>
          <span className="text-accent font-mono text-[11px] tabular-nums shrink-0">{info.eco}</span>
          <span className="text-accent text-xs font-semibold truncate">{info.name}</span>
        </span>
        {info.outOfBook && (
          <span className="text-[9px] uppercase tracking-wider text-accent font-mono shrink-0">out of book</span>
        )}
      </button>
      {expanded && (
        <div className="mt-2 rounded-lg border border-accent/20 bg-surface-elevated p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] uppercase tracking-wider text-ink-3">Canonical line · {info.matchedPly} ply</p>
            <button
              type="button"
              onClick={copyPgn}
              disabled={!detail?.pgn}
              className="text-[10px] font-mono px-2 py-0.5 rounded border border-line-strong text-ink-2 hover:text-accent hover:border-accent/50 disabled:opacity-30">
              Copy PGN
            </button>
          </div>
          {!detail ? (
            <p className="text-[11px] text-ink-3 font-mono">Loading…</p>
          ) : (
            <p className="text-[11px] text-ink-1 font-mono break-words leading-relaxed">
              {detail.pgn || (Array.isArray(detail.moves) ? renderPairs(detail.moves) : '—')}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// Numbered SAN pairs as a plain string fallback for when detail.pgn is
// empty (some openings have no PGN string indexed — only the moves[] array).
function renderPairs(moves) {
  if (!Array.isArray(moves) || moves.length === 0) return ''
  const out = []
  for (let i = 0; i < moves.length; i += 2) {
    const n = Math.floor(i / 2) + 1
    out.push(moves[i + 1] ? `${n}. ${moves[i]} ${moves[i + 1]}` : `${n}. ${moves[i]}`)
  }
  return out.join(' ')
}

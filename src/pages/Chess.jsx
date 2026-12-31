import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Modal, Input } from 'antd'
import { Bot, Globe, Minimize2, Puzzle, Save, Search, Swords, Users } from 'lucide-react'
import { Chess } from 'chess.js'
import 'chessground/assets/chessground.base.css'
import 'chessground/assets/chessground.brown.css'
// cburnett.css NOT imported — usePieceSet injects piece CSS dynamically
// from /public/piece/{set}/{file}.svg so users can switch themes.

import ChessBoard       from '../components/chess/ChessBoard'
import EvalBar, { fmtScore } from '../components/chess/EvalBar'
import EvalGraph        from '../components/chess/EvalGraph'
import MoveList, { walks } from '../components/chess/MoveList'
import Variations       from '../components/chess/Variations'
import EnginePanel      from '../components/chess/EnginePanel'
import Pocket           from '../components/chess/Pocket'
import PieceSetPicker   from '../components/chess/PieceSetPicker'
import usePieceSet      from '../components/chess/usePieceSet'
import PlayerStrip, { CheckLights, PiecesLeft, RaceTrack } from '../components/chess/PlayerStrip'
import Promotion        from '../components/chess/Promotion'
import ResultCard       from '../components/chess/ResultCard'
import Segmented        from '../components/chess/Segmented'
import ShapeSection, { LiveShape } from '../components/chess/ShapeSection'
import ImportExport     from '../components/chess/ImportExport'
import OpeningHeading, { renderPairs } from '../components/chess/OpeningHeading'
import Credits          from '../components/chess/Credits'
import { Headline, MoveNav, Setup, Toolbar, levelName } from '../components/chess/GamePanel'
import { VariantButton, VariantRail, VariantRules } from '../components/chess/VariantPicker'
import { useChessClock } from '../components/chess/Clocks'
import { TIME_CONTROLS } from '../components/chess/TimeControl'
import { MODES, modeOf } from '../components/chess/variants'
import SavedGames       from '../components/chess/SavedGames'
import LiveGamesLobby   from '../components/chess/LiveGamesLobby'
import OpeningExplorer  from '../components/chess/OpeningExplorer'
import PuzzleTrainer    from '../components/chess/PuzzleTrainer'
import {
  chessAnalyze, chessPlay, chessEngineStatus,
  chessSaveGame, chessCreateMatch,
  chessIdentifyOpening, chessGetOpening,
} from '../api/ai'
import useQueryState from '../hooks/useQueryState'
import { uciToMove, ENGINE_SUPPORTED_MODES } from '../lib/variantGame'
import { generate960Fen } from '../lib/chess960'
import { gameFor, materialOf, placement, uciSquares } from '../lib/chessTrack'
import { FIRST, famousGame } from '../lib/famousGames'
import { plain } from '../lib/plainError'
import { notForLong, tooLong } from '../lib/savedGames'
import { pgnResult, reasonOf, resultOf, timeResult } from '../lib/chessResult'
import { LOWEST, OWN_SCALE } from '../lib/chessBeginner'
import { localPlay, localAnalyze, localBeginner, localEngineAwake } from '../lib/stockfishLocal'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import Heart from '../components/arcade/likes/Heart'
import usePlayed from '../components/arcade/likes/usePlayed'
import PlayerChip from '../components/player/Chip'

const GameShape = lazy(() => import('../components/chess/shape/GameShape'))

// /chess — play, analyze, puzzles, online games, saved games.
//
// The rules live in a game object (chess.js for standard chess, the chessops
// adapter in lib/variantGame for everything else); this page moves it along
// and mirrors it into state. chessground draws the board, the engine answers
// from the server or from a worker in the browser.

// 960 uses chessops (chess.js v1 can't parse X-FEN castling like "AHah").
const USES_CHESSJS = new Set(['standard', 'offline'])
const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const NO_EVAL = { score: null, depth: 0 }
const TABS = [
  { value: 'play', label: 'Play', icon: <Swords size={15} aria-hidden /> },
  { value: 'puzzles', label: 'Puzzles', icon: <Puzzle size={15} aria-hidden /> },
  { value: 'online', label: 'Online', icon: <Globe size={15} aria-hidden /> },
  { value: 'saved', label: 'Saved', icon: <Save size={15} aria-hidden /> },
]

const other = (color) => (color === 'white' ? 'black' : 'white')
const Name = (color) => (color === 'white' ? 'White' : 'Black')
const stored = (key) => { try { return localStorage.getItem(key) } catch { return null } }
// chess.js names the move it stumbles over; the rest is its parser talking.
const unreadable = (err) => {
  const move = /^Invalid move in PGN: (\S{1,12})$/.exec(err?.message)?.[1]
  return move ? `That game can't be read: "${move}" is not a move there.` : "That game can't be read. Check that all of it was copied."
}
const store = (key, value) => { try { localStorage.setItem(key, value) } catch { /* private window */ } }

const uciHistory = (game) => (game.historyUci
  ? game.historyUci()
  : game.history({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')))

// A game in a mode, moved forward by a UCI list. Stops at the first illegal
// move: saved rows could come from older versions with different rules.
// `startFen` is only kept when a replay needs it: a pasted position, a 960
// shuffle, and always for the chessops variants.
function makeGame(mode, startFen = null, moves = []) {
  const fresh = mode === 'chess960' && !startFen ? generate960Fen() : startFen
  let game = null
  try { game = gameFor(mode, fresh) } catch { /* unreadable position */ }
  game ||= gameFor(mode, mode === 'chess960' ? generate960Fen() : undefined)
  const from = USES_CHESSJS.has(mode) ? startFen : game.fen()
  try { for (const uci of moves) if (!game.move(uciToMove(uci))) break } catch { /* chess.js throws */ }
  return { mode, game, startFen: from }
}

// Snapshot of the game on the Play tab, so a refresh picks it up again.
const ENGINE_STATE_KEY = 'sid-chess-engine-state'
function readEngineState() {
  try {
    const s = JSON.parse(localStorage.getItem(ENGINE_STATE_KEY))
    return s?.v === 1 && MODES.some(m => m.id === s.variant) && s.movesUci?.length ? s : null
  } catch { return null }
}

const MIDDLE = [[3, 3], [4, 3], [3, 4], [4, 4]]
const kingOf = (pieces, color) => [...pieces].find(([, p]) => p.role === 'king' && p.color === color)?.[0]
const count = (pieces, color) => [...pieces.values()].filter(p => p.color === color).length

export default function ChessPage() {
  const navigate = useNavigate()
  const [topTab, setTopTab] = useQueryState('tab', 'play', { allowed: TABS.map(t => t.value) })
  const [urlMode, setUrlMode] = useQueryState('variant', 'standard', { allowed: MODES.map(m => m.id) })
  // ?mode= and ?elo= mirror the engine settings. Defaults stay out of the URL.
  const [engineMode, setEngineMode] = useQueryState('mode', 'play', { allowed: ['play', 'analyze', 'human-vs-human'] })
  const [engineElo, setEngineElo] = useQueryState('elo', 1500, { parse: (s) => Math.min(3190, Math.max(LOWEST, parseInt(s, 10) || 1500)) })

  // First render: pick up the stored game, unless the URL asks for another variant.
  const [boot] = useState(() => {
    const asked = new URLSearchParams(window.location.search).get('variant')
    const saved = readEngineState()
    const resume = saved && (!asked || asked === saved.variant) ? saved : null
    const mode = resume?.variant || (MODES.some(m => m.id === asked) ? asked : 'standard')
    return { resume, ...makeGame(mode, resume?.startFen, resume?.movesUci) }
  })
  // The game itself is one mutable object; `setup` changes when it is replaced.
  const setupRef = useRef(null)
  const [setup, setSetup] = useState(() => (setupRef.current = { id: 1, mode: boot.mode, game: boot.game, startFen: boot.startFen }))
  const { mode, game, startFen } = setup
  const [fen, setFen] = useState(() => boot.game.fen())
  const [history, setHistory] = useState(() => boot.game.history())
  const [evalHistory, setEvalHistory] = useState(() => boot.game.history().map(() => NO_EVAL))
  // How the game ended when the rules can't tell: { winner, kind }.
  const [ended, setEnded] = useState(boot.resume?.ended || null)
  // Only a game that ends in front of the visitor gets the full finale.
  const playedRef = useRef(false)
  const finaleSeen = useRef(new Set())
  const enteredRef = useRef(false)
  useEffect(() => { enteredRef.current = true }, [])
  const modeBeforeRef = useRef(null)
  // Clocks and engine wait until the board has been opened and a stored game
  // has its own settings back.
  const [live, setLive] = useState(false)
  useEffect(() => { if (topTab === 'play') setLive(true) }, [topTab])
  // Earlier position being looked at (number of moves), or null for "now".
  const [viewPly, setViewPly] = useState(null)

  const [playerColor, setPlayerColor] = useState(boot.resume?.playerColor || 'white')
  // The engine only opens the game as White after "Start": the visitor may
  // still be choosing a side and a strength.
  const [started, setStarted] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  // Flip only turns the board around; it must not swap sides with the engine.
  const [flipped, setFlipped] = useState(false)
  const orientation = flipped ? other(playerColor) : playerColor
  const [timeControl, setTimeControl] = useState(() => TIME_CONTROLS.find(t => t.id === boot.resume?.timeControl) || TIME_CONTROLS[0])
  const [analyzeDepth, setAnalyzeDepth] = useState(14)
  const [multiPv, setMultiPv] = useState(3)
  const [queens, setQueens] = useState(() => ({ white: stored('sid-chess-autoq-w') === '1', black: stored('sid-chess-autoq-b') === '1' }))
  const setQueen = (color, on) => {
    setQueens(q => ({ ...q, [color]: on }))
    store(`sid-chess-autoq-${color[0]}`, on ? '1' : '0')
  }
  const [pieceSet, setPieceSet] = useState(() => stored('sid-chess-pieces') || 'cburnett')
  useEffect(() => store('sid-chess-pieces', pieceSet), [pieceSet])
  usePieceSet(pieceSet)

  // Best lines, together with the position they belong to.
  const [lines, setLines] = useState({ fen: null, list: [] })
  const [thinking, setThinking] = useState(false)
  const [waking, setWaking] = useState(false)
  const [engineHealth, setEngineHealth] = useState(null)
  const [telemetry, setTelemetry] = useState(null)
  const [notice, setNotice] = useState(null)
  const [savedRefresh, setSavedRefresh] = useState(0)
  const [pendingPromotion, setPendingPromotion] = useState(null)
  const [syncKey, setSyncKey] = useState(0)
  const [dropPiece, setDropPiece] = useState(null)     // Crazyhouse: held reserve piece
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [saveError, setSaveError] = useState('')
  const [fullscreen, setFullscreen] = useState(false)
  const [shapeOpen, setShapeOpen] = useState(false)    // false | 'own' | 'famous'
  const [cardFor, setCardFor] = useState(null)
  const boardApi = useRef(null)

  const say = useCallback((text, kind = 'info') => setNotice({ text, kind, id: Date.now() + Math.random() }), [])
  useEffect(() => {
    if (!notice || notice.kind === 'error') return
    const id = setTimeout(() => setNotice(null), 5000)
    return () => clearTimeout(id)
  }, [notice])

  // Seeing the engine's score while playing gives the answer away, so it is
  // off in a game and on in analysis; the toolbar can change it any time.
  const [showEval, setShowEval] = useState(engineMode === 'analyze')
  useEffect(() => setShowEval(engineMode === 'analyze'), [engineMode])

  // A server without the engine (or no server) isn't fatal: standard chess
  // falls back to the engine in the browser.
  useEffect(() => {
    chessEngineStatus().then(({ data }) => setEngineHealth(data || { status: 'unreachable' }))
  }, [])
  const onServer = mode === 'standard' && engineHealth?.status !== 'missing' && engineHealth?.status !== 'unreachable'

  // ── What the board shows ────────────────────────────────────────────
  const engineSupported = ENGINE_SUPPORTED_MODES.has(mode)
  const vsEngine = engineSupported && engineMode === 'play'
  const analyzing = engineSupported && engineMode === 'analyze'
  const ply = viewPly ?? history.length
  const past = viewPly != null && viewPly < history.length
  // A finished replay up to the move being looked at.
  const shown = useMemo(
    () => (past ? makeGame(mode, startFen, uciHistory(game).slice(0, viewPly)).game : game),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [past, viewPly, setup, fen],
  )
  const shownFen = past ? shown.fen() : fen
  const pieces = useMemo(() => placement(shownFen), [shownFen])
  const turnColor = game.turn() === 'b' ? 'black' : 'white'
  const shownTurn = shown.turn() === 'b' ? 'black' : 'white'

  const result = resultOf(game, mode, ended)
  const over = !!result
  const resultId = result ? `${setup.id}-${history.length}-${result.kind}` : null
  const bothSides = !vsEngine
  const isPlayerTurn = bothSides || turnColor === playerColor
  const inProgress = history.length > 0 && !over
  // A game that is played, not looked at: its time runs from the first press on the board.
  usePlayed('chess', { status: over && !analyzing ? 'over' : inProgress && !analyzing && !past && topTab === 'play' ? 'playing' : 'ready', board: '.cg-wrap' })
  // Analysis may branch off from any earlier move; a game may not.
  const movableColor = past
    ? (analyzing ? shownTurn : null)
    : over ? null : bothSides ? turnColor : (isPlayerTurn ? playerColor : null)
  const premoveColor = vsEngine && !over && !past && !isPlayerTurn ? playerColor : null

  // ── Clocks ──────────────────────────────────────────────────────────
  const endGame = (end) => { playedRef.current = true; setEnded(end); setPendingPromotion(null); setDropPiece(null) }
  const { clock, reset: resetClock, give } = useChessClock({
    baseMs: timeControl.baseMs,
    initial: boot.resume?.clock,
    running: live && timeControl.baseMs && inProgress && !analyzing ? turnColor : null,
    onFlag: (side) => endGame(timeResult(side, game, mode)),
  })
  const clockRef = useRef(clock)
  clockRef.current = clock
  const pickTimeControl = (t) => { setTimeControl(t); resetClock(t.baseMs) }

  // ── Putting a game on the board ─────────────────────────────────────
  const install = ({ mode: m, game: g, startFen: from }) => {
    const next = { id: setupRef.current.id + 1, mode: m, game: g, startFen: from }
    setupRef.current = next
    playedRef.current = false
    const moves = g.history()
    setSetup(next)
    setFen(g.fen()); setHistory(moves); setEvalHistory(moves.map(() => NO_EVAL))
    setLines({ fen: null, list: [] }); setTelemetry(null); setNotice(null)
    setPendingPromotion(null); setDropPiece(null)
    setEnded(null); setViewPly(null); setShapeOpen(false); setCardFor(null); setSetupOpen(false)
    setStarted(false)
    resetClock(timeControl.baseMs)
    // Variants the engine can't play are for two people; coming back from one
    // brings the engine back too.
    if (!ENGINE_SUPPORTED_MODES.has(m)) {
      if (engineMode !== 'human-vs-human') { modeBeforeRef.current = engineMode; setEngineMode('human-vs-human') }
    } else if (modeBeforeRef.current) { setEngineMode(modeBeforeRef.current); modeBeforeRef.current = null }
  }
  const startGame = (m, from, moves) => install(makeGame(m, from, moves))
  const pickVariant = (m) => { if (m !== mode) startGame(m); setUrlMode(m) }
  const newGame = () => startGame(mode)
  const rematch = () => { startGame(mode); setStarted(true) }

  // The URL and the board follow each other: a resumed game writes its variant
  // into the URL once, after that a changed ?variant= starts that variant.
  const seenUrlMode = useRef(null)
  useEffect(() => {
    if (seenUrlMode.current === urlMode) return
    const first = seenUrlMode.current === null
    seenUrlMode.current = urlMode
    if (first) {
      if (boot.resume?.engineMode) setEngineMode(boot.resume.engineMode)
      if (typeof boot.resume?.engineElo === 'number') setEngineElo(boot.resume.engineElo)
      if (urlMode !== mode) setUrlMode(mode)
      if (!ENGINE_SUPPORTED_MODES.has(mode)) setEngineMode('human-vs-human')
      if (boot.resume) say('Your last game, where you left it')
    } else if (urlMode !== setupRef.current.mode) startGame(urlMode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlMode])

  // Keep the game over a refresh.
  useEffect(() => {
    if (topTab !== 'play') return
    try {
      const movesUci = uciHistory(game)
      if (!movesUci.length) { localStorage.removeItem(ENGINE_STATE_KEY); return }
      const { white, black } = clockRef.current
      store(ENGINE_STATE_KEY, JSON.stringify({
        v: 1, variant: mode, startFen, movesUci, engineMode, engineElo, playerColor, ended,
        timeControl: timeControl.id, clock: { white, black }, savedAt: Date.now(),
      }))
    } catch { /* storage full */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, history.length, mode, engineMode, engineElo, playerColor, topTab, ended, clock])

  // ── Moves ───────────────────────────────────────────────────────────
  // Publish a move that was just played on `game`: position, history, eval
  // slot, and the increment for whoever moved.
  const commitMove = (evaluation = NO_EVAL) => {
    playedRef.current = true
    const moves = game.history()
    setFen(game.fen())
    setHistory(moves)
    setEvalHistory(prev => [...prev.slice(0, moves.length - 1), evaluation])
    setStarted(true); setSetupOpen(false); setNotice(null); setViewPly(null)
    if (timeControl.incMs) give(game.turn() === 'w' ? 'black' : 'white', timeControl.incMs)
  }
  const tryMove = (move) => {
    // Analysis from an earlier position: what came after makes room.
    if (past && analyzing) while (uciHistory(game).length > viewPly && game.undo()) { /* step back */ }
    try { if (game.move(move)) { commitMove(); return } } catch { /* illegal */ }
    setSyncKey(k => k + 1)
  }
  const onUserMove = (from, to) => {
    setDropPiece(null)
    const piece = shown.get(from)
    const promotes = piece?.type === 'p' && to[1] === (piece.color === 'w' ? '8' : '1')
    if (promotes && !queens[piece.color === 'w' ? 'white' : 'black']) {
      setPendingPromotion({ from, to, color: piece.color })
      return
    }
    tryMove({ from, to, promotion: promotes ? 'q' : undefined })
  }
  const onSquareClick = (square) => {
    if (!dropPiece) return
    setDropPiece(null)
    if (dropSquares.includes(square)) tryMove({ drop: dropPiece, to: square })
  }
  const completePromotion = (piece) => {
    const { from, to } = pendingPromotion
    setPendingPromotion(null)
    tryMove({ from, to, promotion: piece })
  }
  // chessground has already moved the pawn; syncing puts it back.
  const cancelPromotion = () => { setPendingPromotion(null); setSyncKey(k => k + 1) }

  // ── Engine ──────────────────────────────────────────────────────────
  // Standard chess asks the server first and drops to the browser build once
  // the server can't answer. Variants always run in the browser: 960 needs
  // UCI_Chess960; King of the Hill and Three-check are searched under standard
  // rules and their win conditions are enforced by the chessops adapter. The levels
  // below 1320 are the browser's own, there is nothing to ask the server for.
  const easy = vsEngine && engineElo < OWN_SCALE
  const askEngine = async (server, local) => {
    if (onServer && server) {
      const { data, error: err } = await server()
      if (!err) return { source: 'server', ...data }
      setEngineHealth(h => ({ ...h, status: 'unreachable' }))
    }
    return local()
  }
  // The engine can't read the remaining-checks field of a Three-check FEN.
  const engineFen = (f) => (mode === 'threeCheck' ? f.replace(/ \d\+\d /, ' ') : f)
  // Show the square the engine is reading, at most eight times a second.
  const lookAt = () => {
    let last = 0
    return (info) => {
      const now = performance.now()
      if (now - last < 125 || info.rank > 3) return
      last = now
      boardApi.current?.look(info.pv[0]?.slice(2, 4))
    }
  }
  const search = (signal, server, local, done) => {
    const late = setTimeout(() => { if (!localEngineAwake()) setWaking(true) }, 1500)
    setThinking(true)
    const stop = () => { clearTimeout(late); setWaking(false); setThinking(false); boardApi.current?.look(null) }
    askEngine(server, local).then(data => {
      if (signal.aborted) return
      stop()
      done(data)
    }).catch(err => {
      if (signal.aborted) return
      stop()
      say(err?.message || 'The engine did not answer', 'error')
    })
    return stop
  }

  // The engine's turn.
  const engineToMove = live && vsEngine && !isPlayerTurn && !over && (started || history.length > 0)
  const [engineTry, setEngineTry] = useState(0)     // press "Try again" after an error
  useEffect(() => {
    if (!engineToMove) return
    const ctl = new AbortController()
    const thinkMs = timeControl.baseMs && timeControl.baseMs <= 120_000 ? 300 : 600, play = easy ? localBeginner : localPlay
    const stop = search(ctl.signal,
      easy ? null : () => chessPlay({ fen, elo: engineElo, thinkMs }),
      () => play(engineFen(fen), { elo: engineElo, movetime: thinkMs, chess960: mode === 'chess960', signal: ctl.signal, onInfo: lookAt() }),
      data => {
        setTelemetry(data)
        let move = null
        try { move = data.bestmove && game.move(uciToMove(data.bestmove)) } catch { /* illegal here */ }
        if (!move) throw new Error('The engine sent a move that is not allowed here')
        commitMove({ score: data.score || null, depth: data.depth || 0 })
      })
    return () => { ctl.abort(); stop() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, engineToMove, engineElo, setup.id, engineTry])

  // Analysis of the position on the board, a moment after it changes.
  const canAnalyze = analyzing && topTab === 'play' && !shown.isGameOver()
  useEffect(() => {
    if (!canAnalyze) return
    const ctl = new AbortController()
    let stop
    const at = ply
    const timer = setTimeout(() => {
      stop = search(ctl.signal,
        () => chessAnalyze({ fen: shownFen, multiPv, depth: analyzeDepth, thinkMs: 700 }),
        () => localAnalyze(engineFen(shownFen), { multiPv, depth: analyzeDepth, chess960: mode === 'chess960', signal: ctl.signal, onInfo: lookAt() }),
        data => {
          const list = data.variations || []
          setLines({ fen: shownFen, list })
          setTelemetry(data)
          if (at) setEvalHistory(prev => prev.map((e, i) => (i === at - 1 ? { score: list[0]?.score || null, depth: list[0]?.depth || 0 } : e)))
        })
    }, 250)
    return () => { ctl.abort(); clearTimeout(timer); stop?.() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownFen, canAnalyze, analyzeDepth, multiPv, setup.id])

  // ── Opening name ────────────────────────────────────────────────────
  // After each move the server names the line. The last known name stays when
  // the game leaves the book. Variants and pasted positions can't be named.
  const [openingInfo, setOpeningInfo] = useState(null)
  const [openingExpanded, setOpeningExpanded] = useState(false)
  const [openingDetail, setOpeningDetail] = useState(null)
  const openingDetailCacheRef = useRef(new Map())
  useEffect(() => {
    if (history.length === 0 || mode !== 'standard' || startFen) {
      setOpeningInfo(null)
      setOpeningExpanded(false)
      setOpeningDetail(null)
      return
    }
    let cancelled = false
    const t = setTimeout(async () => {
      const { data, error: err } = await chessIdentifyOpening(history)
      if (cancelled || err) return
      if (data?.eco && data?.name) {
        const matchedPly = data.matchedPly || 0
        setOpeningInfo({ eco: data.eco, name: data.name, slug: data.slug, matchedPly, outOfBook: matchedPly < history.length })
      } else setOpeningInfo(prev => (prev ? { ...prev, outOfBook: true } : null))
    }, 300)
    return () => { cancelled = true; clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history])
  useEffect(() => {
    if (!openingExpanded || !openingInfo?.slug) { setOpeningDetail(null); return }
    const { slug } = openingInfo
    const cached = openingDetailCacheRef.current.get(slug)
    if (cached) { setOpeningDetail(cached); return }
    let cancelled = false
    chessGetOpening(slug).then(({ data }) => {
      if (cancelled || !data) return
      openingDetailCacheRef.current.set(slug, data)
      setOpeningDetail(data)
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openingExpanded, openingInfo?.slug])

  // ── Buttons ─────────────────────────────────────────────────────────
  const undoMove = () => {
    // Against the engine keep going back until it's the player's turn,
    // otherwise the engine would just play again.
    if (!game.undo()) return
    if (vsEngine) {
      const mine = playerColor[0]
      while (game.turn() !== mine && game.undo()) { /* keep going back */ }
    }
    const moves = game.history()
    setFen(game.fen()); setHistory(moves)
    setEvalHistory(prev => prev.slice(0, moves.length))
    setPendingPromotion(null); setDropPiece(null); setViewPly(null); setShapeOpen(false)
    say('Move taken back')
  }
  const offerDraw = () => {
    if (!vsEngine) { endGame({ winner: null, kind: 'agreed' }); return }
    // The engine takes a draw when it is not better, late enough in the game,
    // and gladly when it is losing.
    const last = [...evalHistory].reverse().find(e => e?.score)?.score
    const mine = (last?.value ?? 0) * (playerColor === 'white' ? -1 : 1) * (last?.type === 'mate' ? 1000 : 1)
    if (last && ((history.length >= 30 && mine <= 40) || (history.length >= 10 && mine <= -150))) endGame({ winner: null, kind: 'agreed' })
    else say('The engine wants to play on')
  }
  const resign = () => endGame({ winner: other(vsEngine ? playerColor : turnColor), kind: 'resign' })
  const pickSide = (side) => {
    const color = side === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : side
    setPlayerColor(color); setFlipped(false)
    if (side === 'random') say(`You play ${Name(color)}`)
  }
  const pickEngineMode = (m) => {
    setEngineMode(m)
    setSetupOpen(false); setViewPly(null)
  }
  const goTo = (n) => {
    setPendingPromotion(null); setDropPiece(null)
    setViewPly(n >= history.length ? null : Math.max(0, n))
  }
  const analyzeGame = () => { setCardFor(null); setEngineMode('analyze'); setViewPly(null) }

  const loadFen = (text) => {
    try {
      const g = new Chess(text.trim())
      install({ mode, game: g, startFen: g.fen() === STARTING_FEN ? null : g.fen() })
      say('Position loaded')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return true
    } catch (err) {
      say(/^Invalid FEN: /.test(err.message) ? `That position can't be read: ${err.message.replace(/^Invalid FEN: /, '')}` : "That position can't be read. Check that all of it was copied.", 'error')
      return false
    }
  }
  const applyPgn = (raw) => {
    const text = String(raw || '').trim()
    if (!text) return false
    const g = new Chess()
    try { g.loadPgn(text) } catch (err) {
      say(unreadable(err), 'error')
      return false
    }
    install({ mode, game: g, startFen: g.getHeaders().FEN || null })
    if (engineMode === 'play') setEngineMode('analyze')
    say(`Game loaded, ${Math.ceil(g.history().length / 2)} moves`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return true
  }

  // PGN with names filled in where the game has none of its own.
  const names = vsEngine
    ? { [playerColor]: 'You', [other(playerColor)]: `Engine (${engineElo})` }
    : { white: 'White', black: 'Black' }
  const gamePgn = () => {
    const tags = { White: names.white, Black: names.black, Result: pgnResult(result) }
    if (USES_CHESSJS.has(mode)) {
      const copy = new Chess()
      copy.loadPgn(game.pgn())
      const has = copy.getHeaders()
      for (const [k, v] of Object.entries(tags)) if (!has[k] || has[k] === '?' || has[k] === '*') copy.setHeader(k, v)
      if (!has.Date || has.Date.startsWith('?')) copy.setHeader('Date', new Date().toISOString().slice(0, 10).replaceAll('-', '.'))
      return copy.pgn()
    }
    // chessops has no PGN writer; this pastes into Lichess's analysis.
    return `[White "${tags.White}"]\n[Black "${tags.Black}"]\n[Result "${tags.Result}"]\n[Variant "${modeOf(mode).pgn}"]\n[SetUp "1"]\n[FEN "${startFen || ''}"]\n\n${renderPairs(history)} ${tags.Result}`
  }
  const copyPgn = async () => {
    try {
      await navigator.clipboard.writeText(gamePgn())
      say('PGN copied')
    } catch { say('This browser does not allow copying here', 'error') }
  }

  // Creates the match, keeps this tab's session (it plays White) and goes to
  // the match page; a friend joins with the same link.
  const onChallenge = async (tc = timeControl) => {
    say('Setting up the match')
    const { data, error: err } = await chessCreateMatch(tc.baseMs
      ? { timeControlId: tc.id, baseMs: tc.baseMs, incMs: tc.incMs }
      : {})
    if (err || !data?.matchId) { say(err || 'The match could not be set up', 'error'); return err || 'The match could not be set up' }
    try { sessionStorage.setItem(`sid-chess-session-${data.matchId}`, data.whiteSession || '') } catch { /* private window */ }
    navigate(`/chess/m/${data.matchId}`)
  }

  const openSaveModal = () => {
    setSaveName(`${vsEngine ? `You vs the engine (${engineElo})` : analyzing ? 'Analysis' : modeOf(mode).name}, ${new Date().toLocaleDateString()}`)
    setSaveError('')
    setSaveModalOpen(true)
  }
  const confirmSaveGame = async () => {
    const name = saveName.trim()
    if (!name) return
    const movesUci = uciHistory(game)
    // Variant rows are replayed from startFen + movesUci.
    const pgn = USES_CHESSJS.has(mode) ? gamePgn() : `[Variant "${mode}"]\n${movesUci.join(' ')}`
    const refused = tooLong(pgn)
    if (refused) { setSaveModalOpen(false); say(`Not saved: ${refused}`, 'error'); return }
    const { error: err } = await chessSaveGame({
      name,
      pgn,
      fen: game.fen(),
      side: vsEngine ? playerColor : null,
      mode: `${mode}/${engineMode}`,
      engineName: vsEngine ? 'Engine' : null,
      engineType: vsEngine ? 'stockfish' : null,
      engineStrength: vsEngine ? engineElo : null,
      timeControl: timeControl.id,
      result: pgnResult(result),
      moveCount: movesUci.length,
      variant: mode,
      startFen,
      movesUci: movesUci.join(' '),
    })
    // The dialog stays open with the name in it, so that Save can be pressed again.
    if (err) { setSaveError(`Not saved. ${plain(err)}`); return }
    setSaveModalOpen(false)
    const warning = notForLong()
    if (warning) say(`Saved as "${name}". ${warning}`, 'error')
    else say(`Saved as "${name}"`)
    setSavedRefresh(k => k + 1)
  }
  const loadSavedGame = (row) => {
    const variant = MODES.some(m => m.id === row.variant) ? row.variant : 'standard'
    setTopTab('play')
    if (USES_CHESSJS.has(variant)) {
      const g = new Chess()
      try { g.loadPgn(row.pgn || '') } catch (err) { say(unreadable(err), 'error'); return }
      install({ mode: variant, game: g, startFen: g.getHeaders().FEN || null })
    } else startGame(variant, row.startFen || null, (row.movesUci || '').split(/\s+/).filter(Boolean))
    seenUrlMode.current = variant
    setUrlMode(variant)
    // Open it the way it was saved ("standard/play"); imported and archived
    // online games have no engine side, so those open for analysis.
    const savedMode = (row.mode || '').split('/')[1]
    setEngineMode(ENGINE_SUPPORTED_MODES.has(variant) ? (savedMode || 'analyze') : 'human-vs-human')
    if (row.side === 'white' || row.side === 'black') setPlayerColor(row.side)
    if (row.engineStrength) setEngineElo(row.engineStrength)
    say(`Opened "${row.name}"`)
  }

  // ── Keys ────────────────────────────────────────────────────────────
  // Left and right walk through the game when nothing else has the focus.
  const keysRef = useRef()
  keysRef.current = (e) => {
    if (e.key === 'Escape' && fullscreen && !shapeOpen) { setFullscreen(false); return }
    if (topTab !== 'play' || !walks(e)) return
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(ply - 1) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(ply + 1) }
    else if (e.key === 'f') setFlipped(f => !f)
  }
  useEffect(() => {
    const on = (e) => keysRef.current(e)
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  // A game that begins takes the board back from the famous one.
  useEffect(() => { setShapeOpen(which => (which === 'famous' ? false : which)) }, [started, history.length])

  // The card comes after the board's own finale, for games played here.
  useEffect(() => {
    if (!resultId || !playedRef.current) return
    const id = setTimeout(() => { finaleSeen.current.add(resultId); setCardFor(resultId) }, 1250)
    return () => clearTimeout(id)
  }, [resultId])

  // ── Derived for drawing ─────────────────────────────────────────────
  const evalFresh = analyzing && lines.fen === shownFen
  const evalScore = analyzing
    ? (evalFresh ? lines.list[0]?.score : evalHistory[ply - 1]?.score || lines.list[0]?.score) || null
    : evalHistory.slice(0, ply).reverse().find(e => e?.score)?.score || null
  const lastUci = uciHistory(game)[ply - 1]
  const lastMove = uciSquares(lastUci)
  const dropSquares = dropPiece ? game.dropDests(dropPiece) : []
  const material = useMemo(() => materialOf(startFen || STARTING_FEN, shownFen), [startFen, shownFen])
  const pockets = mode === 'crazyhouse' ? shown.pockets() : null
  const checks = mode === 'threeCheck' ? shown.threeCheckCounts() : null
  const gameData = { mode, startFen, moves: uciHistory(game) }

  const title = !result ? '' : !result.winner ? 'Draw'
    : vsEngine ? (result.winner === playerColor ? 'You won' : 'The engine won') : `${Name(result.winner)} won`
  const tone = !result ? null : !result.winner ? 'draw' : vsEngine && result.winner !== playerColor ? 'lost' : 'won'
  const boardResult = useMemo(
    () => (result && !past ? { id: resultId, kind: result.kind, winner: result.winner, cheer: tone === 'won', quiet: !playedRef.current || finaleSeen.current.has(resultId) } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resultId, past, fullscreen],
  )
  const showSetup = !past && !over && (setupOpen || (history.length === 0 && !started))
  const headline = past ? `Looking at move ${Math.ceil(ply / 2) || 'one'}`
    : over ? title
    : waking ? 'The engine is loading, about 7 MB'
    : analyzing ? describe(evalFresh ? evalScore : null, thinking)
    : thinking ? 'The engine is thinking'
    : vsEngine && showSetup && !history.length ? (playerColor === 'white' ? 'Make a move to start' : 'Ready when you are')
    : engineToMove ? 'No answer from the engine'
    : vsEngine ? 'Your move'
    : `${Name(turnColor)} to move`
  const headTone = over ? tone : thinking ? 'busy' : isPlayerTurn && !past ? 'go' : 'plain'

  const strip = (color) => {
    const engine = vsEngine && color !== playerColor
    const king = kingOf(pieces, color)
    let note = engine ? `Plays like a ${levelName(engineElo)}`.replace('a expert', 'an expert').replace('like a beyond any human', 'beyond any human') : null
    let tally = null
    if (checks) tally = <CheckLights given={checks[color]} />
    if (mode === 'antichess') tally = <PiecesLeft count={count(pieces, color)} label="to lose" />
    if (mode === 'horde' && color === 'white') tally = <PiecesLeft count={count(pieces, 'white')} label="pawns" />
    if (mode === 'racingKings' && king) tally = <RaceTrack rank={+king[1]} />
    if (mode === 'koth' && king) {
      const [x, y] = [king.charCodeAt(0) - 97, king.charCodeAt(1) - 49]
      const far = Math.min(...MIDDLE.map(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y))))
      note = far ? `King ${far} ${far === 1 ? 'step' : 'steps'} from the hill` : 'King on the hill'
    }
    return (
      <PlayerStrip
        color={color}
        name={vsEngine ? (engine ? `The engine (${engineElo})` : 'You') : Name(color)}
        note={note}
        isTurn={!over && shownTurn === color}
        thinking={engine && thinking}
        material={mode === 'horde' || mode === 'racingKings' ? null : material}
        pieceSet={pieceSet}
        clock={clock} baseMs={analyzing ? null : timeControl.baseMs}
        tally={tally}
        outcome={over && !past ? (result.winner ? (result.winner === color ? 'won' : 'lost') : 'draw') : null}
        pocket={pockets && (
          <Pocket color={color} pieces={pockets[color]} pieceSet={pieceSet}
            active={!over && !past && color === turnColor}
            selected={color === turnColor ? dropPiece : null}
            onSelect={(piece) => setDropPiece(p => (p === piece ? null : piece))} />
        )}
      />
    )
  }

  // The 3D shape over the board: this game, or a famous one while there is none.
  const shapeOf = (which) => (which === 'famous'
    ? { game: famousGame(FIRST.id), fromStart: true, caption: { name: FIRST.name, note: FIRST.short } }
    : { game: gameData })

  const evalOn = showEval && engineSupported
  const stage = (full) => (
    <div className={`relative mx-auto w-full ${full ? 'gb-fit-full' : 'gb-fit'}`}>
      {strip(other(orientation))}
      <div className="relative my-2.5 max-sm:-mx-3 sm:my-3.5">
        {evalOn && (
          <>
            <EvalBar score={evalScore} orientation={orientation} className="absolute -left-9 inset-y-0 hidden w-3.5 lg:block" />
            <EvalBar score={evalScore} orientation={orientation} flat className="absolute -top-2 inset-x-3 h-1.5 sm:inset-x-0 sm:-top-3.5 lg:hidden" />
          </>
        )}
        <ChessBoard
          chess={shown} fen={shownFen} orientation={orientation}
          movableColor={pendingPromotion ? null : movableColor} premoveColor={premoveColor}
          onMove={onUserMove} lastMove={lastMove}
          candidateMoves={evalFresh ? lines.list.map(v => v.pv?.[0]).filter(Boolean) : null}
          dropSquares={dropSquares} onSquareClick={onSquareClick}
          variant={mode} setupKey={setup.id} syncKey={syncKey} entrance={!enteredRef.current}
          quick={!!timeControl.baseMs && timeControl.baseMs <= 120_000}
          result={boardResult}
          checksGiven={checks ? checks[other(shownTurn)] : null}
          label={vsEngine ? 'Chess board, you against the engine' : `${modeOf(mode).name} board`}
          apiRef={boardApi}
        />
        {pendingPromotion && (
          <Promotion to={pendingPromotion.to} color={pendingPromotion.color} orientation={orientation} pieceSet={pieceSet}
            allowKing={mode === 'antichess'} onPick={completePromotion} onCancel={cancelPromotion} />
        )}
        {cardFor && cardFor === resultId && !past && !shapeOpen && (
          <ResultCard title={title} reason={reasonOf(result)} tone={tone} game={gameData}
            onClose={() => setCardFor(null)}
            onShape={history.length > 1 ? () => setShapeOpen('own') : null}
            onAgain={rematch}
            onAnalyze={engineSupported ? analyzeGame : null}
            onSave={openSaveModal} />
        )}
        {shapeOpen && (
          <Suspense fallback={null}>
            <GameShape inPlace {...shapeOf(shapeOpen)} orientation={orientation} pieceSet={pieceSet}
              onClose={() => { setShapeOpen(false); setCardFor(null) }} className="!absolute inset-0 z-20" />
          </Suspense>
        )}
      </div>
      {strip(orientation)}
    </div>
  )

  return (
    <div className="gb-page relative min-h-screen bg-bg px-3 pb-16 pt-[78px] text-ink-1 sm:px-6 sm:pt-[88px] lg:pt-[80px]">
      <AmbientBackdrop hues={['var(--cat-eng)', 'var(--accent)']} className="fixed" />
      <div className="mx-auto max-w-[1320px]">
        <header className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2.5 lg:mb-2">
          <h1 className="text-[1.75rem] font-semibold leading-none tracking-tight">Chess</h1>
          <Heart game="chess" title="Chess" className="-ml-2" />
          <p className="hidden text-[13.5px] text-ink-2 min-[1180px]:block">Ten ways to play, with an engine or a friend. Free, without an account.</p>
          {topTab === 'play' && <VariantButton value={mode} onChange={pickVariant} className="ml-auto sm:order-last sm:ml-0 xl:hidden" />}
          <PlayerChip className="chess-who" />
          <Segmented direct label="Section" options={TABS} value={topTab} onChange={setTopTab} className="max-sm:w-full sm:w-[404px]" />
        </header>

        {topTab === 'play' && (
          <>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-6 xl:grid-cols-[188px_minmax(0,1fr)_340px]">
              <nav aria-label="Variants" className="hidden flex-col xl:flex">
                <VariantRail value={mode} onChange={pickVariant} />
                <VariantRules value={mode} className="mt-3 border-t border-line px-2.5 pt-3.5" />
                <LiveShape game={gameData} over={over} onOpen={() => setShapeOpen(history.length ? 'own' : 'famous')} />
              </nav>

              <div className="min-w-0">{fullscreen ? <div className="gb-fit mx-auto aspect-square w-full" /> : stage(false)}</div>

              <aside className="relative min-w-0">
                {/* On wide screens the board sets the height and the panel fills it. */}
                <div className="lg:absolute lg:inset-0">
                <div data-lenis-prevent className="glass-card flex h-full flex-col overflow-hidden rounded-2xl lg:overflow-y-auto">
                  <Headline text={headline} tone={headTone}
                    notice={notice || (over && !past ? { id: resultId, text: reasonOf(result) } : null)}
                    action={past
                      ? <button type="button" onClick={() => goTo(history.length)} className="min-h-[36px] shrink-0 rounded-lg px-2.5 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/10 [@media(pointer:coarse)]:min-h-[44px]">Back to now</button>
                      : over && history.length > 1
                        ? <button type="button" onClick={() => setShapeOpen('own')} className="min-h-[36px] shrink-0 rounded-lg px-2.5 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/10 [@media(pointer:coarse)]:min-h-[44px]">See its shape</button>
                        : notice?.kind === 'error' && engineToMove && !thinking
                          ? <button type="button" onClick={() => { setNotice(null); setEngineTry(n => n + 1) }} className="min-h-[36px] shrink-0 rounded-lg px-2.5 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/10 [@media(pointer:coarse)]:min-h-[44px]">Try again</button>
                          : null} />
                  <div className="px-4 pb-3 max-lg:order-2 max-lg:pt-3">
                    <Segmented label="Who plays" value={engineSupported ? engineMode : 'human-vs-human'} onChange={pickEngineMode}
                      options={[
                        { value: 'play', label: 'Engine', icon: <Bot size={15} aria-hidden />, disabled: !engineSupported, title: 'Play against the engine' },
                        { value: 'analyze', label: 'Analyze', icon: <Search size={15} aria-hidden />, disabled: !engineSupported, title: 'See the best moves' },
                        { value: 'human-vs-human', label: '2 players', icon: <Users size={15} aria-hidden />, title: 'Two people, one device' },
                      ]} />
                  </div>
                  <div className="max-lg:order-3">
                    {showSetup ? (
                      <Setup
                        engineMode={engineSupported ? engineMode : 'human-vs-human'}
                        playerColor={playerColor} onSide={pickSide}
                        elo={engineElo} setElo={setEngineElo}
                        depth={analyzeDepth} setDepth={setAnalyzeDepth} lines={multiPv} setLines={setMultiPv}
                        timeControl={timeControl} setTimeControl={pickTimeControl}
                        queens={queens} setQueens={setQueen}
                        onStart={vsEngine && !history.length ? () => setStarted(true) : null} />
                    ) : !over && !past && (
                      <button type="button" onClick={() => setSetupOpen(true)}
                        className="mx-4 mb-2 flex min-h-[32px] items-center gap-2 text-left text-[12.5px] text-ink-2 transition-colors hover:text-ink-1 [@media(pointer:coarse)]:min-h-[44px]">
                        <span className="first-letter:uppercase">
                          {analyzing ? `Depth ${analyzeDepth}, ${multiPv} ${multiPv === 1 ? 'line' : 'lines'}`
                            : `${vsEngine ? `You play ${Name(playerColor)}, ` : ''}${timeControl.baseMs ? `${timeControl.label.toLowerCase()} ${timeControl.short}` : 'no clock'}`}
                        </span>
                        <span className="font-semibold text-accent">Change</span>
                      </button>
                    )}
                    {setupOpen && history.length > 0 && !over && (
                      <button type="button" onClick={() => setSetupOpen(false)} className="mx-4 mb-3 min-h-[32px] text-[12.5px] font-semibold text-accent [@media(pointer:coarse)]:min-h-[44px]">Done</button>
                    )}
                  </div>

                  <div className="xl:hidden max-lg:order-6">
                    {mode !== 'standard' && !showSetup && <VariantRules value={mode} className="mx-4 mb-3 border-t border-line pt-3" />}
                  </div>

                  {analyzing && (
                    <div className="border-t border-line px-2.5 py-2 max-lg:order-4" style={{ minHeight: 17 + multiPv * 31 }}>
                      {evalFresh ? <Variations variations={lines.list} chess={shown} />
                        : <p className="px-1.5 py-1 text-[13px] text-ink-2">{canAnalyze ? 'Reading the position' : 'The game is over here'}</p>}
                    </div>
                  )}

                  <div data-moves className="flex min-h-[112px] flex-1 flex-col border-t border-line pt-2 max-lg:order-5 max-lg:max-h-[320px]">
                    {openingInfo && openingInfo.matchedPly >= 3 && mode === 'standard' && (
                      <OpeningHeading info={openingInfo} expanded={openingExpanded} onToggle={() => setOpeningExpanded(v => !v)} detail={openingDetail} />
                    )}
                    <div className="min-h-0 flex-1 px-2">
                      <MoveList history={history} evalHistory={evalOn ? evalHistory : []} ply={ply} onPly={goTo}
                        empty={analyzing ? 'Move any piece, or load a game below' : 'The moves appear here'} />
                    </div>
                  </div>
                  {evalOn && evalHistory.some(e => e?.score) && (
                    <div className="px-4 pt-2 max-lg:order-5"><EvalGraph history={evalHistory} /></div>
                  )}
                  <div className="max-lg:order-5"><MoveNav ply={ply} last={history.length} onPly={goTo} /></div>
                  {/* At hand while the rest scrolls, where the window is tall enough for both. */}
                  <div className="border-t border-line max-lg:order-1 lg:[@media(min-height:850px)]:sticky lg:[@media(min-height:850px)]:bottom-0 lg:[@media(min-height:850px)]:z-10 lg:[@media(min-height:850px)]:bg-surface-1">
                    <Toolbar
                      playing={inProgress && history.length > 1} started={history.length > 0}
                      onUndo={history.length > 0 && !ended && !past ? undoMove : null}
                      onDraw={inProgress && !analyzing && !past ? offerDraw : null}
                      onResign={inProgress && !analyzing && !past ? resign : null}
                      onNew={newGame} onSave={openSaveModal} onCopy={copyPgn}
                      onFlip={() => setFlipped(f => !f)}
                      evalShown={evalOn} onEval={engineSupported ? () => setShowEval(v => !v) : null}
                      onFullscreen={() => setFullscreen(true)}
                      onChallenge={mode === 'standard' ? () => onChallenge() : null}
                    />
                  </div>
                  {engineSupported && (
                    <div className="max-lg:order-6"><EnginePanel telemetry={telemetry} where={onServer && !easy ? 'runs on the server' : 'runs in your browser'} /></div>
                  )}
                </div>
                </div>
              </aside>
            </div>

            <ShapeSection own={history.length > 5 ? gameData : null} orientation={orientation} pieceSet={pieceSet} />

            <div className={`mt-14 grid gap-4 ${USES_CHESSJS.has(mode) ? 'lg:grid-cols-2' : ''}`}>
              <section className="glass-card rounded-2xl p-5">
                <h2 className="mb-4 text-lg font-semibold tracking-tight">Make the board yours</h2>
                <PieceSetPicker value={pieceSet} onChange={setPieceSet} />
              </section>
              {USES_CHESSJS.has(mode) && (
                <section className="glass-card rounded-2xl p-5">
                  <h2 className="mb-4 text-lg font-semibold tracking-tight">Bring your own</h2>
                  <ImportExport fen={fen} onFen={loadFen} onPgn={applyPgn} />
                </section>
              )}
            </div>

            {mode === 'standard' && <OpeningExplorer defaultOpen={false} />}
          </>
        )}

        {topTab === 'puzzles' && <PuzzleTrainer />}
        {topTab === 'online' && <LiveGamesLobby onCreate={onChallenge} />}
        {topTab === 'saved' && <SavedGames refreshKey={savedRefresh} onLoad={loadSavedGame} onPlay={() => setTopTab('play')} />}

        <p className="mt-10 text-[13.5px] text-ink-2 min-[1180px]:hidden">Ten ways to play, with an engine or a friend. Free, without an account.</p>
        <Credits />
      </div>

      {/* Portalled to <body>: the page wrapper is its own stacking context, so
          a z-index inside it can't rise above the navbar or footer. */}
      {fullscreen && topTab === 'play' && createPortal(
        <div className="gb-page fixed inset-0 z-[70] flex items-center justify-center bg-bg px-3 py-3 text-ink-1 sm:px-14" role="dialog" aria-label="Board, full screen">
          {stage(true)}
          <button type="button" onClick={() => setFullscreen(false)} aria-label="Leave full screen" title="Leave full screen (Esc)"
            className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-xl border border-line-strong bg-surface-1 text-ink-1 transition-colors hover:border-accent hover:text-accent max-sm:bottom-3 max-sm:top-auto">
            <Minimize2 size={18} aria-hidden />
          </button>
        </div>,
        document.body,
      )}

      <Modal
        open={saveModalOpen}
        onCancel={() => setSaveModalOpen(false)}
        onOk={confirmSaveGame}
        title="Save this game"
        okText="Save"
        okButtonProps={{ disabled: !saveName.trim() }}
        cancelText="Cancel"
      >
        <div className="space-y-3 py-2">
          <p className="text-[13px] text-ink-2">
            {Math.ceil(history.length / 2)} moves, {over ? 'finished' : 'still going'}. You find it under Saved.
          </p>
          <Input
            size="large"
            aria-label="Name of the game"
            value={saveName}
            onChange={e => setSaveName(e.target.value)}
            onPressEnter={confirmSaveGame}
            placeholder="A name you will recognise"
            maxLength={80}
            autoFocus
          />
          {saveError && (
            <p role="alert" className="text-[13px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">{saveError}</p>
          )}
        </div>
      </Modal>
    </div>
  )
}

// An evaluation in words, from White's side.
function describe(score, thinking) {
  if (!score) return thinking ? 'Reading the position' : 'Analysis'
  const side = score.value > 0 ? 'White' : 'Black'
  if (score.type === 'mate') return `${side} mates in ${Math.abs(score.value)}`
  const size = Math.abs(score.value)
  if (size < 30) return `Equal (${fmtScore(score)})`
  return `${side} is ${size < 90 ? 'slightly better' : size < 250 ? 'better' : 'winning'} (${fmtScore(score)})`
}

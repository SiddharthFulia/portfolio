// PuzzleTrainer — the /chess Puzzles section. One board, one panel.
//
// State machine per puzzle:
//   loading  → fetch /chess/puzzles/next on user+difficulty change; the last
//              position stays on the board meanwhile
//   setup    → the opponent's move that creates the puzzle is played
//   playing  → each user move is checked against the expected solution ply;
//              the opponent's reply is played from the script
//   wrong    → the move did NOT match: the board shakes and snaps back,
//              triesLeft--, and it is the user's turn again
//   done     → solved, or missed (no tries left / solution shown). The arrows
//              under the board now walk through the solution.
//
// A player belongs to the browser that made it, so this shows one's own; with the
// vault open everybody's. A server from before that sends no `mine`: then all.
//
// Why not ask the engine for the opponent's reply? Lichess puzzles ship with
// the FULL solution (UCI moves), starting with the opponent's setup move.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { Modal, Input, Select, message } from 'antd'
import { ArrowRight, Check, ExternalLink, Flame, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { Button } from '../ui'
import ChessBoard from './ChessBoard'
import MiniBoard from './MiniBoard'
import Segmented from './Segmented'
import MoveList from './MoveList'
import { MoveNav } from './GamePanel'
import { prefersStill } from './boardFx'
import { positionsOf } from '../../lib/chessTrack'
import FAMOUS, { famousMoves } from '../../lib/famousGames'
import { useVault } from '../../contexts/VaultContext'
import {
  chessPuzzleListUsers, chessPuzzleCreateUser, chessPuzzleDeleteUser,
  chessPuzzleNext, chessPuzzleAttempt, chessPuzzleStats, chessPuzzleGlobalStats,
} from '../../api/ai'

// ── Difficulty tiers — keep in lock-step with services/chess/puzzleStore.js
const DIFFS = [
  { value: 'easy',   label: 'Easy',   from: 1,   to: 100, title: 'Solved +15, missed -10' },
  { value: 'medium', label: 'Medium', from: 200, to: 400, title: 'Solved +25, missed -15' },
  { value: 'hard',   label: 'Hard',   from: 500, to: 800, title: 'Solved +40, missed -20' },
]
const MAX_TRIES = 3
const REPLY_MS = 380
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

const toMove = (uci) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
const tokenize = (moves) => (moves || '').trim().split(/\s+/).filter(Boolean)
// "mateIn2" → "mate in 2"
const plain = (theme) => theme.replace(/([A-Z]|\d+)/g, ' $1').toLowerCase()

const streakKey = (id) => `sid-chess-streak-${id}`
const readStreak = (id) => { try { return parseInt(localStorage.getItem(streakKey(id)), 10) || 0 } catch { return 0 } }

// A number that counts to its new value instead of jumping.
function CountTo({ value }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    if (value == null || from.current == null || prefersStill()) { setShown(value); from.current = value; return }
    const a = from.current
    const t0 = performance.now()
    let raf
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 700)
      const v = Math.round(a + (value - a) * (1 - (1 - p) ** 3))
      from.current = v
      setShown(v)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{shown ?? '–'}</>
}

export default function PuzzleTrainer() {
  const { isUnlocked } = useVault()
  const [users, setUsers] = useState(null)      // null = still loading
  const [userId, setUserId] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [difficulty, setDifficulty] = useState('easy')
  const [puzzle, setPuzzle] = useState(null)    // { puzzleId, fen, moves, rating, themes, gameUrl, openingTags, ... }
  const [loadError, setLoadError] = useState(null)
  const [modal, modalHolder] = Modal.useModal()
  const [toast, toastHolder] = message.useMessage()

  // What is on the board. `step` counts half-moves of the solution that have
  // been played, the opponent's setup move included.
  const chessRef = useRef(new Chess())
  const [boardFen, setBoardFen] = useState(START)
  const [setupKey, setSetupKey] = useState(0)
  const [syncKey, setSyncKey] = useState(0)
  const [playerSide, setPlayerSide] = useState('white')
  const [step, setStep] = useState(0)

  const [phase, setPhase] = useState('loading')  // loading | setup | playing | wrong | done
  const [triesLeft, setTriesLeft] = useState(MAX_TRIES)
  const [won, setWon] = useState(false)
  const [outcome, setOutcome] = useState(null)   // { message, delta }
  const [review, setReview] = useState(null)     // step looked at once done
  const [stats, setStats] = useState(null)       // { rating, solvedCount, totalAvailable }
  const [globalStats, setGlobalStats] = useState(null)
  const [streak, setStreak] = useState(0)
  const boardApi = useRef(null)
  const boxRef = useRef(null)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])

  const solution = useMemo(() => tokenize(puzzle?.moves), [puzzle])
  const timeline = useMemo(() => (puzzle ? positionsOf({ mode: 'standard', startFen: puzzle.fen, moves: solution }) : []), [puzzle, solution])

  // ── Players ─────────────────────────────────────────────────────────
  const refreshUsers = useCallback(async () => {
    const { data, error } = await chessPuzzleListUsers()
    if (error) toast.error(error)
    const items = (data?.items || []).filter(u => isUnlocked || u.mine !== false)
    setUsers(items)
    return items
  }, [toast, isUnlocked])
  useEffect(() => {
    refreshUsers().then(items => setUserId(id => (items.some(u => u.id === id) ? id : (items.find(u => u.mine) ?? items[0])?.id ?? null)))
  }, [refreshUsers])
  useEffect(() => {
    chessPuzzleGlobalStats().then(({ data, error }) => { if (!error && data) setGlobalStats(data) })
  }, [])
  const refreshStats = useCallback(async (id) => {
    const { data, error } = await chessPuzzleStats(id)
    if (!error) setStats(data)
  }, [])
  useEffect(() => {
    if (!userId) return
    setStreak(readStreak(userId))
    refreshStats(userId)
  }, [userId, refreshStats])

  // ── Load a puzzle ───────────────────────────────────────────────────
  const loadId = useRef(0)
  const loadPuzzle = useCallback(async () => {
    if (!userId) return
    clearTimeout(timer.current)
    const id = ++loadId.current
    setPhase('loading'); setLoadError(null); setOutcome(null); setReview(null)
    const { data, error } = await chessPuzzleNext({ userId, difficulty })
    if (id !== loadId.current) return
    if (error) { setLoadError(error); setPuzzle(null); return }
    const game = new Chess()
    try { game.load(data.fen) } catch { setLoadError('This puzzle could not be read'); setPuzzle(null); return }
    chessRef.current = game
    setPuzzle(data)
    setPlayerSide(game.turn() === 'w' ? 'black' : 'white')
    setBoardFen(game.fen())
    setSetupKey(k => k + 1)
    setStep(0); setTriesLeft(MAX_TRIES); setWon(false)
    setPhase('setup')
    // On a phone the page may be scrolled down to the last solution.
    if (boxRef.current?.getBoundingClientRect().top < 70) {
      boxRef.current.scrollIntoView({ behavior: prefersStill() ? 'auto' : 'smooth', block: 'start' })
    }
    // Let the pieces settle, then show the move that made the puzzle.
    timer.current = setTimeout(() => {
      const first = tokenize(data.moves)[0]
      try { if (first) game.move(toMove(first)) } catch { /* malformed */ }
      setBoardFen(game.fen())
      setStep(1)
      setPhase('playing')
    }, prefersStill() ? 0 : 750)
  }, [userId, difficulty])
  useEffect(() => { loadPuzzle() }, [loadPuzzle])

  // ── Result ──────────────────────────────────────────────────────────
  const finish = async (success, { attemptsUsed, viewedSolution = false }) => {
    setPhase('done'); setWon(success)
    const next = success ? streak + 1 : 0
    setStreak(next)
    try { localStorage.setItem(streakKey(userId), next) } catch { /* private window */ }
    const { data, error } = await chessPuzzleAttempt({
      userId, puzzleId: puzzle.puzzleId, success, attemptsUsed, viewedSolution, difficulty,
    })
    if (error) { toast.error(error); return }
    setOutcome({ message: data.message, delta: data.ratingDelta })
    refreshStats(userId)
  }
  const used = MAX_TRIES - triesLeft + 1

  // ── Moves ───────────────────────────────────────────────────────────
  // Auto-queens: the script names the promotion piece, and a move to the same
  // square with another piece is accepted as the right idea.
  const onUserMove = (from, to) => {
    if (phase !== 'playing') return
    const game = chessRef.current
    const expected = solution[step]
    if (!expected) return
    if (expected.slice(0, 4) !== from + to) {
      const probe = new Chess(game.fen())
      try { probe.move({ from, to, promotion: 'q' }) } catch { return }
      // Lichess rule: any move that mates solves the puzzle, scripted or not.
      if (!probe.isCheckmate()) {
        const left = triesLeft - 1
        setTriesLeft(left)
        setPhase('wrong')
        boardApi.current?.bad(to)
        timer.current = setTimeout(() => {
          setSyncKey(k => k + 1)
          if (left > 0) setPhase('playing')
          else { setReview(step); finish(false, { attemptsUsed: MAX_TRIES }) }
        }, 620)
        return
      }
      game.move({ from, to, promotion: 'q' })
      setBoardFen(game.fen())
      setStep(solution.length)
      boardApi.current?.good(to, true, streak + 1)
      finish(true, { attemptsUsed: used })
      return
    }
    try { game.move(toMove(expected)) } catch { return }
    setBoardFen(game.fen())
    const reply = solution[step + 1]
    boardApi.current?.good(to, !reply, streak + 1)
    setStep(step + 1)
    if (!reply) { finish(true, { attemptsUsed: used }); return }
    setPhase('setup')
    timer.current = setTimeout(() => {
      try { game.move(toMove(reply)) } catch { return }
      setBoardFen(game.fen())
      setStep(step + 2)
      setPhase('playing')
    }, REPLY_MS)
  }
  const showSolution = () => {
    clearTimeout(timer.current)
    setReview(step)
    finish(false, { attemptsUsed: used, viewedSolution: true })
  }

  // ── Players: new, delete ────────────────────────────────────────────
  const create = async () => {
    const name = newName.trim()
    if (!name) return
    const { data, error } = await chessPuzzleCreateUser(name)
    if (error) { toast.error(error); return }
    setCreateOpen(false); setNewName('')
    await refreshUsers()
    setUserId(data.id)
  }
  const remove = () => {
    const target = users.find(u => u.id === userId)
    if (!target) return
    modal.confirm({
      title: `Delete "${target.name}"?`,
      content: 'The rating and every attempt are gone after this. Only the owner of the site can do it.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      // Not awaited by the dialog: a locked vault asks for its password in a
      // dialog of its own, which has to be on top.
      onOk: () => { erase(target.id) },
    })
  }
  const erase = async (id) => {
    const { error, status } = await chessPuzzleDeleteUser(id)
    if (error) { toast.error(status === 401 ? 'Unlock the vault in Settings first.' : error); return }
    const left = await refreshUsers()
    setUserId(left[0]?.id ?? null)
  }

  const loadFilm = useCallback(() => positionsOf({ mode: 'standard', moves: famousMoves('opera') }), [])

  // ── Nobody here yet ─────────────────────────────────────────────────
  if (users && !users.length) {
    return (
      <section className="mx-auto mt-6 grid max-w-[980px] items-center gap-8 md:grid-cols-2">
        {toastHolder}
        <div className="mx-auto w-full max-w-[400px] rounded-2xl border border-line-strong p-2">
          <MiniBoard fen={START} load={loadFilm} tail={16} play />
          <p className="px-1 pb-0.5 pt-2 text-[12.5px] text-ink-2">{FAMOUS[0].name}, {FAMOUS[0].where}. White gives up the queen and mates.</p>
        </div>
        <div>
          <h2 className="text-h2">Find the move that wins</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            Positions from real games with one right answer. You start at 1000, and your rating moves with every puzzle. Your player belongs to this browser.
          </p>
          <form className="mt-5 flex gap-2" onSubmit={e => { e.preventDefault(); create() }}>
            <Input size="large" aria-label="Your nickname" placeholder="Your nickname" maxLength={24} value={newName} onChange={e => setNewName(e.target.value)} className="!min-h-[44px] !rounded-xl" />
            <Button variant="primary" htmlType="submit" disabled={!newName.trim()} className="!min-h-[44px] !rounded-xl !px-5 !font-semibold">Start</Button>
          </form>
          {globalStats?.totalPuzzles > 0 && <p className="mt-3 text-[13px] text-ink-2">{globalStats.totalPuzzles.toLocaleString()} puzzles from Lichess.</p>}
        </div>
      </section>
    )
  }

  const done = phase === 'done'
  const at = done && review != null ? review : step
  const shown = done && review != null ? timeline[review] : null
  const lastUci = done && review != null ? solution[review - 1] : chessRef.current.history({ verbose: true }).at(-1)?.lan
  const mine = solution.filter((_, i) => i % 2 === 1).length
  const found = done && won ? mine : Math.floor(step / 2)
  const base = stats?.rating ?? 1000
  const range = DIFFS.find(d => d.value === difficulty)
  const headline = loadError ? 'No puzzle' : phase === 'loading' ? 'Looking for a puzzle'
    : phase === 'wrong' ? 'Not this one'
    : done ? (won ? (streak >= 3 ? `Solved, ${streak} in a row` : 'Solved') : 'Missed')
    : phase === 'setup' ? 'Watch the last move' : `Find the best move for ${playerSide === 'white' ? 'White' : 'Black'}`

  return (
    <section className="mx-auto grid max-w-[1120px] gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
      <div className="min-w-0">
        <div ref={boxRef} className="gb-fit relative mx-auto w-full scroll-mt-[84px] pt-1 max-sm:-mx-3 max-sm:w-auto">
          <ChessBoard
            chess={shown ? new Chess(shown.fen) : chessRef.current}
            fen={shown ? shown.fen : boardFen}
            orientation={playerSide}
            movableColor={phase === 'playing' ? playerSide : null}
            onMove={onUserMove}
            lastMove={lastUci ? [lastUci.slice(0, 2), lastUci.slice(2, 4)] : null}
            candidateMoves={done && review != null && solution[review] ? [solution[review]] : null}
            setupKey={setupKey} syncKey={syncKey} entrance={false}
            label="Puzzle board" apiRef={boardApi}
          />
        </div>
      </div>

      <aside className="glass-card flex flex-col self-start overflow-hidden rounded-2xl">
        <div className={`px-5 pb-4 pt-5 ${phase === 'wrong' ? 'gb-shake' : ''}`} aria-live="polite">
          <p key={headline} className={`gb-rise text-[1.35rem] font-semibold leading-tight tracking-tight ${
            done && won ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
            : (done && !won) || phase === 'wrong' ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-1'}`}>{headline}</p>
          <p className="mt-1.5 min-h-[20px] text-[13px] leading-snug text-ink-2">
            {loadError || (done ? outcome?.message || '' : puzzle ? `Rated ${puzzle.rating}. ${triesLeft === MAX_TRIES ? 'You have three tries.' : triesLeft === 0 ? '' : `${triesLeft} ${triesLeft === 1 ? 'try' : 'tries'} left.`}` : '')}
          </p>

          {/* One step per move to find; a cross for every miss. */}
          <div className="mt-3 flex min-h-[28px] items-center gap-1.5" aria-label={`${found} of ${mine} moves found`}>
            {Array.from({ length: mine }, (_, i) => (
              <span key={`${puzzle.puzzleId}-${i}-${i < found}`} className={`grid h-7 flex-1 max-w-[56px] place-items-center rounded-lg ${
                i < found ? 'gb-pop bg-[#10b981] text-[#04170f]' : i === found && !done ? 'bg-accent/20 text-accent' : 'bg-surface-2 text-ink-3'}`}>
                {i < found ? <Check size={15} strokeWidth={3} /> : <span className="text-[12px] font-semibold">{i + 1}</span>}
              </span>
            ))}
            <span className="ml-auto flex gap-1" aria-label={`${MAX_TRIES - triesLeft} misses`}>
              {Array.from({ length: MAX_TRIES - triesLeft }, (_, i) => <X key={i} size={18} strokeWidth={3} className="gb-pop text-[#f43f5e]" aria-hidden />)}
            </span>
          </div>

          <div className="mt-4">
            {loadError ? <Button variant="secondary" block icon={<RotateCcw size={15} />} onClick={loadPuzzle} className="!min-h-[44px] !rounded-xl">Try again</Button>
              : done ? <Button variant="primary" block onClick={loadPuzzle} className="!min-h-[44px] !rounded-xl !font-semibold">Next puzzle <ArrowRight size={16} className="ml-1 inline" /></Button>
              : <Button variant="ghost" block disabled={phase === 'loading'} onClick={showSolution} className="!min-h-[44px] !rounded-xl">Show the solution</Button>}
          </div>
        </div>

        {done && timeline.length > 1 && (
          <div className="gb-rise border-t border-line pt-2">
            <div className="max-h-[132px] px-3">
              <MoveList history={timeline.slice(1).map(t => t.san)} ply={at} onPly={setReview} />
            </div>
            <MoveNav ply={at} last={timeline.length - 1} onPly={setReview} />
            <div className="flex flex-wrap items-center gap-1.5 px-4 pb-4">
              {puzzle.themes?.map(t => <span key={t} className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] text-ink-2">{plain(t)}</span>)}
              {puzzle.openingTags?.slice(0, 1).map(o => <span key={o} className="rounded-full bg-accent/10 px-2.5 py-1 text-[12px] text-accent">{o.replace(/_/g, ' ')}</span>)}
              {puzzle.gameUrl && (
                <a href={puzzle.gameUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[32px] items-center gap-1.5 px-1 text-[12.5px] font-semibold text-accent hover:underline">
                  The game it comes from <ExternalLink size={13} aria-hidden />
                </a>
              )}
            </div>
          </div>
        )}

        <dl className="grid grid-cols-3 border-t border-line text-center">
          {[
            ['Rating', <CountTo key={userId} value={stats?.rating} />, outcome?.delta],
            ['Solved', stats?.solvedCount ?? '–'],
            ['In a row', <span key={streak} className={`inline-flex items-center gap-1 ${streak ? 'gb-pop' : ''}`}>{streak}{streak >= 3 && <Flame size={18} className="text-[#fb923c]" fill="currentColor" aria-hidden />}</span>],
          ].map(([name, value, delta]) => (
            <div key={name} className="flex flex-col-reverse px-2 py-3.5 [&+&]:border-l [&+&]:border-line">
              <dt className="mt-1 text-[12px] text-ink-2">
                {name}
                {done && !!delta && <b key={puzzle?.puzzleId} className={`gb-pop ml-1.5 inline-block tabular-nums ${delta > 0 ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' : 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'}`}>{delta > 0 ? '+' : '−'}{Math.abs(delta)}</b>}
              </dt>
              <dd className="flex items-center justify-center text-[1.45rem] font-semibold leading-none tabular-nums text-ink-1">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="space-y-3 border-t border-line p-4">
          <div>
            <Segmented label="Difficulty" options={DIFFS} value={difficulty} onChange={setDifficulty} />
            <p className="mt-1.5 text-[12.5px] text-ink-2">Puzzles rated {base + range.from} to {base + range.to}</p>
          </div>
          <div className="flex gap-2">
            <Select value={userId} onChange={setUserId} aria-label="Player" loading={!users} className="!min-h-[44px] min-w-0 flex-1"
              options={(users || []).map(u => ({ value: u.id, label: `${u.name}, ${(u.id === userId && stats?.rating) || u.rating}` }))} />
            <Button variant="ghost" icon={<Plus size={17} />} onClick={() => setCreateOpen(true)} aria-label="New player" title="New player" className="!min-h-[44px] !w-11 !rounded-xl" />
            <Button variant="ghost" icon={<Trash2 size={16} />} onClick={remove} disabled={!userId} aria-label="Delete this player" title="Delete this player" className="!min-h-[44px] !w-11 !rounded-xl" />
          </div>
          {(stats?.totalAvailable || globalStats?.totalPuzzles) > 0 && (
            <p className="text-[12.5px] text-ink-2">
              {(stats?.totalAvailable || globalStats.totalPuzzles).toLocaleString()} puzzles from Lichess
              {globalStats?.totalSolved > 0 && `, solved ${globalStats.totalSolved.toLocaleString()} times here`}
            </p>
          )}
        </div>
      </aside>

      {modalHolder}{toastHolder}
      <Modal
        open={createOpen}
        onCancel={() => { setCreateOpen(false); setNewName('') }}
        onOk={create}
        title="New player"
        okText="Create"
        okButtonProps={{ disabled: !newName.trim() }}
        cancelText="Cancel"
      >
        <div className="space-y-3 py-2">
          <p className="text-[13px] text-ink-2">Pick a nickname. You start at 1000, and the player belongs to this browser.</p>
          <Input size="large" aria-label="Nickname" value={newName} onChange={e => setNewName(e.target.value)} onPressEnter={create} placeholder="Your nickname" maxLength={24} autoFocus />
        </div>
      </Modal>
    </section>
  )
}

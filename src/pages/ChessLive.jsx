// /chess/m/:matchId — an online game between two people.
//
// Flow:
//   1. The creator lands here from /chess. Their whiteSession token is already
//      in sessionStorage under sid-chess-session-${matchId}.
//   2. They send the link to a friend.
//   3. The friend opens it, sees "waiting" without a session, and presses
//      Join: that returns the blackSession, which is stored the same way.
//      Anybody else with the link just watches.
//   4. Both tabs poll GET /matches/:id every 1.5 s while the match is on.
//   5. Moves go out as UCI strings. The board shows the move at once; the
//      server checks it and its answer is what counts.

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpDown, Check, Copy, Flag, Link2, RotateCcw, Share2, Swords, Undo2 } from 'lucide-react'
import { Chess } from 'chess.js'
import 'chessground/assets/chessground.base.css'
import 'chessground/assets/chessground.brown.css'

import { Button, ButtonLink } from '../components/ui'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import ChessBoard from '../components/chess/ChessBoard'
import MoveList, { walks } from '../components/chess/MoveList'
import PlayerStrip from '../components/chess/PlayerStrip'
import Promotion from '../components/chess/Promotion'
import ResultCard from '../components/chess/ResultCard'
import { Headline, MoveNav, Tool } from '../components/chess/GamePanel'
import { timeLeft } from '../components/chess/Clocks'
import { TIME_CONTROLS } from '../components/chess/TimeControl'
import usePieceSet from '../components/chess/usePieceSet'
import { materialOf, uciSquares } from '../lib/chessTrack'
import { reasonOf, resultOf } from '../lib/chessResult'
import { notForLong } from '../lib/savedGames'
import {
  chessGetMatch, chessJoinMatch, chessMatchMove, chessResignMatch,
  chessMatchTakebackRequest, chessMatchTakebackAccept, chessMatchTakebackDecline,
} from '../api/ai'

const GameShape = lazy(() => import('../components/chess/shape/GameShape'))

const POLL_MS = 1500
// The link can be opened moments before the creator's match is stored:
// 30 tries, 1.5 s apart, cover about 45 s.
const NOTFOUND_RETRY_MAX = 30
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

const other = (color) => (color === 'white' ? 'black' : 'white')
const Name = (color) => (color === 'white' ? 'White' : 'Black')
const sessionKey = (id) => `sid-chess-session-${id}`
const read = (key) => { try { return sessionStorage.getItem(key) || '' } catch { return '' } }
const write = (key, value) => { try { sessionStorage.setItem(key, value) } catch { /* private window */ } }

const uciOf = (m) => m.from + m.to + (m.promotion || '')
const toMove = (uci) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })

function Notice({ title, children }) {
  return (
    <div className="gb-page flex min-h-screen items-center justify-center bg-bg px-4 pb-16 pt-24 text-ink-1">
      <div className="glass-card w-full max-w-md rounded-2xl p-7 text-center">
        <h1 className="text-[1.4rem] font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </div>
  )
}

export default function ChessLive() {
  const { matchId } = useParams()
  const navigate = useNavigate()

  const [match, setMatch] = useState(null)         // public view from the server
  const matchRef = useRef(null)
  const [session, setSession] = useState(() => read(sessionKey(matchId)))
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  // A move of ours the server has not answered yet: { uci, at }.
  const [sent, setSent] = useState(null)
  const [promotion, setPromotion] = useState(null)
  const [syncKey, setSyncKey] = useState(0)
  const [clock, setClock] = useState(null)
  const [viewPly, setViewPly] = useState(null)
  const [flipped, setFlipped] = useState(false)
  const [cardOpen, setCardOpen] = useState(false)
  const [shapeOpen, setShapeOpen] = useState(false)
  const [notFoundAttempts, setNotFoundAttempts] = useState(0)
  const [givenUp, setGivenUp] = useState(false)
  // Only a game that ends in front of the visitor gets the full finale.
  const watchedRef = useRef(false)

  // Piece set: chosen on the main chess page.
  const [pieceSet] = useState(() => { try { return localStorage.getItem('sid-chess-pieces') || 'cburnett' } catch { return 'cburnett' } })
  usePieceSet(pieceSet)
  useEffect(() => { document.title = `Chess Match · ${matchId}` }, [matchId])

  // Every answer from the server goes through here. A poll that left before a
  // move and comes back after it carries the older state, so that one is
  // dropped.
  const applyMatch = useCallback((data) => {
    if (!data) return
    const old = matchRef.current
    if (old?.updatedAt && data.updatedAt && data.updatedAt < old.updatedAt) return
    matchRef.current = data
    if (data.status === 'active') watchedRef.current = true
    setMatch(data)
    if (data.baseMs) {
      setClock({
        white: data.whiteMs ?? data.baseMs, black: data.blackMs ?? data.baseMs,
        side: data.status === 'active' ? (data.sideToMove === 'w' ? 'white' : 'black') : null,
        since: performance.now(),
      })
    }
  }, [])

  // ?session= tells the server this side is still here; without it the match
  // is closed after a minute of silence.
  const fetchState = useCallback(async (how) => {
    const { data, error: err } = await chessGetMatch(matchId, session, how)
    if (err) {
      if (/not found/i.test(err)) setNotFoundAttempts(n => n + 1)
      else if (!matchRef.current) setError(err)
      return
    }
    setError(e => (matchRef.current ? e : null))
    setNotFoundAttempts(0); setGivenUp(false)
    applyMatch(data)
  }, [matchId, session, applyMatch])
  useEffect(() => { fetchState() }, [fetchState])

  useEffect(() => {
    if (match || !notFoundAttempts) return
    if (notFoundAttempts >= NOTFOUND_RETRY_MAX) { setGivenUp(true); return }
    const id = setTimeout(fetchState, POLL_MS)
    return () => clearTimeout(id)
  }, [match, notFoundAttempts, fetchState])

  const status = match?.status
  const waiting = status === 'waiting'
  const active = status === 'active'
  const over = status === 'completed' || status === 'aborted'
  useEffect(() => {
    if (!waiting && !active) return
    const id = setInterval(fetchState, POLL_MS, { once: true })
    return () => clearInterval(id)
  }, [waiting, active, fetchState])

  // ── Which side is this tab? ─────────────────────────────────────────
  // The creator arrives with a session and no role, so that means White; the
  // Join button writes "black".
  const roleKey = `${sessionKey(matchId)}-role`
  const mySide = session ? (read(roleKey) === 'black' ? 'black' : 'white') : null
  useEffect(() => { if (session && !read(roleKey)) write(roleKey, 'white') }, [session, roleKey])

  // ── The game ────────────────────────────────────────────────────────
  // Rebuilt from the server's move list, plus our own move on its way there.
  const mine = sent && match?.moveCount === sent.at ? sent.uci : null
  const { game, moves } = useMemo(() => {
    const g = new Chess()
    try {
      for (const san of (match?.pgn || '').split(/\s+/).filter(Boolean)) g.move(san)
    } catch { if (match?.fen) return { game: new Chess(match.fen), moves: [] } }
    if (mine) { try { g.move(toMove(mine)) } catch { /* the server will say */ } }
    return { game: g, moves: g.history({ verbose: true }) }
  }, [match?.pgn, match?.fen, mine])
  const last = moves.length
  const ply = viewPly ?? last
  const past = ply < last
  const shown = useMemo(() => (past ? new Chess(ply ? moves[ply - 1].after : START) : game), [past, ply, moves, game])
  useEffect(() => { setViewPly(null) }, [last])

  const turn = game.turn() === 'w' ? 'white' : 'black'
  const myTurn = active && mySide === turn && !mine
  const result = useMemo(() => {
    if (status !== 'completed') return null
    const byRules = resultOf(game, 'standard')
    if (byRules) return byRules
    const winner = match.result === '1-0' ? 'white' : match.result === '0-1' ? 'black' : null
    if (!winner) return { winner: null, kind: 'agreed' }
    const left = winner === 'white' ? match.blackMs : match.whiteMs
    return { winner, kind: match.baseMs && left <= 0 ? 'time' : 'resign' }
  }, [status, game, match])

  const refused = (err) => { setError(err); setSyncKey(k => k + 1) }
  const sendMove = async (uci) => {
    const at = match.moveCount
    setError(null); setPromotion(null)
    setSent({ uci, at })
    setClock(c => c && { white: timeLeft(c, 'white'), black: timeLeft(c, 'black'), side: other(mySide), since: performance.now() })
    const { data, error: err } = await chessMatchMove(matchId, { session, uci })
    if (err) { setSent(null); refused(err); fetchState(); return }
    applyMatch(data); setSent(null)
  }
  const onUserMove = (from, to) => {
    const piece = game.get(from)
    if (piece?.type === 'p' && (to[1] === '8' || to[1] === '1')) { setPromotion({ from, to, color: piece.color }); return }
    sendMove(from + to)
  }

  // ── Buttons ─────────────────────────────────────────────────────────
  const call = async (request) => {
    if (busy) return
    setBusy(true)
    const { data, error: err } = await request(matchId, { session })
    setBusy(false)
    if (err) setError(err)
    else { setError(null); applyMatch(data) }
  }
  const join = async () => {
    setBusy(true)
    const { data, error: err } = await chessJoinMatch(matchId, { blackName: 'Friend' })
    setBusy(false)
    if (err) { setError(err); fetchState(); return }
    write(sessionKey(matchId), data?.blackSession || '')
    write(roleKey, 'black')
    setError(null)
    setSession(data?.blackSession || '')
  }
  const leave = () => {
    // A finished game's token must not follow the visitor into the next one.
    try { sessionStorage.removeItem(sessionKey(matchId)); sessionStorage.removeItem(roleKey) } catch { /* private window */ }
    navigate('/chess?tab=online')
  }
  const url = `${window.location.origin}/chess/m/${matchId}`
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true); setTimeout(() => setCopied(false), 1800)
    } catch { setError('This browser does not allow copying here. Copy the address from the address bar.') }
  }
  const copyPgn = async () => {
    const g = new Chess()
    for (const m of moves) g.move(m.san)
    g.setHeader('White', match.whiteName || 'White'); g.setHeader('Black', match.blackName || 'Black')
    g.setHeader('Date', (match.createdAt || '').slice(0, 10).replaceAll('-', '.')); g.setHeader('Result', match.result || '*')
    try { await navigator.clipboard.writeText(g.pgn()); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { setError('This browser does not allow copying here') }
  }

  const keysRef = useRef()
  keysRef.current = (e) => {
    if (!walks(e)) return
    if (e.key === 'ArrowLeft') { e.preventDefault(); setViewPly(Math.max(0, ply - 1)) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setViewPly(ply + 1 >= last ? null : ply + 1) }
    else if (e.key === 'f') setFlipped(f => !f)
  }
  useEffect(() => {
    const on = (e) => keysRef.current(e)
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  // The card comes after the board's own finale.
  useEffect(() => {
    if (!result) return
    const id = setTimeout(() => setCardOpen(true), watchedRef.current ? 1250 : 0)
    return () => clearTimeout(id)
  }, [result])

  const boardResult = useMemo(
    () => (result && !past ? { id: `${matchId}-${result.kind}`, kind: result.kind, winner: result.winner, cheer: result.winner === mySide, quiet: !watchedRef.current } : null),
    [result, past, matchId, mySide],
  )
  const material = useMemo(() => materialOf(START, shown.fen()), [shown])
  const gameData = useMemo(() => ({ mode: 'standard', startFen: null, moves: moves.map(uciOf) }), [moves])

  // ── No match to show ────────────────────────────────────────────────
  if (!match) {
    if (givenUp) {
      return (
        <Notice title="Match not found">
          <p className="mt-2 text-[14px] text-ink-2">There is no game at this link. It may have been closed, or the link is not complete.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button variant="primary" icon={<RotateCcw size={15} />} onClick={() => { setNotFoundAttempts(0); setGivenUp(false); fetchState() }} className="!min-h-[44px] !rounded-xl">Try again</Button>
            <ButtonLink to='/chess' variant="ghost" icon={<ArrowLeft size={15} />} className="!min-h-[44px] !rounded-xl">Back to chess</ButtonLink>
          </div>
        </Notice>
      )
    }
    if (error) {
      return (
        <Notice title="This match can't be opened">
          <p className="mt-2 break-words text-[14px] text-ink-2">{error}</p>
          <ButtonLink to='/chess' variant="ghost" icon={<ArrowLeft size={15} />} className="mt-5 !min-h-[44px] !rounded-xl">Back to chess</ButtonLink>
        </Notice>
      )
    }
    return (
      <Notice title={notFoundAttempts ? 'Looking for this match' : 'Opening the match'}>
        <p className="mt-2 text-[14px] text-ink-2" role="status">
          {notFoundAttempts ? 'Nothing at this link yet. It keeps looking for a moment.' : 'One moment.'}
        </p>
      </Notice>
    )
  }

  // ── Page ────────────────────────────────────────────────────────────
  const bottom = mySide || (waiting ? 'black' : 'white')
  const orientation = flipped ? other(bottom) : bottom
  const ask = match.takebackRequest
  const theyAsk = active && mySide && ask && ask.requestedBy !== mySide
  const iAsked = active && mySide && ask && ask.requestedBy === mySide
  const back = ask ? Math.max(1, (ask.requestedAtPly ?? 0) - (ask.plyToRevertTo ?? 0)) : 0
  const tc = TIME_CONTROLS.find(t => t.id === match.timeControlId && t.baseMs)
  const title = !over ? '' : status === 'aborted' ? 'Match closed'
    : !result.winner ? 'Draw' : !mySide ? `${Name(result.winner)} won` : result.winner === mySide ? 'You won' : 'You lost'
  const tone = !result ? 'plain' : !result.winner ? 'draw' : mySide && result.winner !== mySide ? 'lost' : 'won'
  const headline = past ? `Looking at move ${Math.ceil(ply / 2) || 'one'}`
    : over ? title
    : waiting ? (mySide ? 'Waiting for your friend' : 'You were challenged')
    : !mySide ? `${Name(turn)} to move`
    : myTurn ? 'Your move' : "Your friend's move"
  const notice = error ? { id: error, text: error, kind: 'error' }
    : status === 'aborted' ? { id: 'left', text: 'Both players left' }
    : result ? { id: 'why', text: reasonOf(result) }
    : active && !mySide ? { id: 'watch', text: 'You are watching' } : null

  const strip = (color) => (
    <PlayerStrip
      color={color}
      name={mySide === color ? 'You' : mySide ? 'Your friend' : (waiting && color === 'black' ? 'You, if you join' : Name(color))}
      note={waiting && color === 'black' && mySide ? 'Not here yet' : Name(color)}
      isTurn={active && (shown.turn() === 'w' ? 'white' : 'black') === color}
      material={material} pieceSet={pieceSet}
      clock={clock} baseMs={match.baseMs}
      outcome={result && !past ? (result.winner ? (result.winner === color ? 'won' : 'lost') : 'draw') : null}
    />
  )

  return (
    <div className="gb-page relative min-h-screen bg-bg px-3 pb-16 pt-[78px] text-ink-1 sm:px-6 sm:pt-[88px]">
      <AmbientBackdrop hues={['var(--cat-eng)', 'var(--accent)']} className="fixed" />
      <div className="mx-auto max-w-[1120px]">
        <header className="mb-3 flex items-center gap-4">
          <h1 className="text-[1.75rem] font-semibold leading-none tracking-tight">Online match</h1>
          <p className="hidden text-[13.5px] text-ink-2 sm:block">{tc ? `${tc.label}, ${tc.short}` : 'No clock'}</p>
          <Link to="/chess" className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-[13.5px] font-semibold text-accent hover:underline">
            <ArrowLeft size={15} aria-hidden /> All of chess
          </Link>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
          <div className="min-w-0">
            <div className="gb-fit relative mx-auto w-full">
              {strip(other(orientation))}
              <div className="relative my-2.5 max-sm:-mx-3 sm:my-3.5">
                <ChessBoard
                  chess={shown} fen={shown.fen()} orientation={orientation}
                  movableColor={myTurn && !past && !promotion ? mySide : null}
                  premoveColor={active && mySide && !myTurn && !past ? mySide : null}
                  onMove={onUserMove}
                  lastMove={ply ? uciSquares(gameData.moves[ply - 1]) : null}
                  setupKey={waiting ? 0 : 1} syncKey={syncKey}
                  quick={!!match.baseMs && match.baseMs <= 120_000}
                  result={boardResult}
                  label="Online match board"
                />
                {promotion && (
                  <Promotion to={promotion.to} color={promotion.color} orientation={orientation} pieceSet={pieceSet}
                    onPick={piece => sendMove(promotion.from + promotion.to + piece)}
                    onCancel={() => { setPromotion(null); setSyncKey(k => k + 1) }} />
                )}
                {waiting && (
                  <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center p-3">
                    <div className="gb-result pointer-events-auto w-full max-w-[360px] rounded-2xl border border-white/15 bg-[#121019] p-5 text-center text-[#f3eefc] shadow-[0_40px_90px_-24px_rgb(0_0_0/0.95)]">
                      {mySide ? (
                        <>
                          <h2 className="text-[1.45rem] font-bold leading-tight tracking-tight">Send this link to a friend</h2>
                          <p className="mt-1.5 text-[13.5px] text-[#cfc8df]">Whoever opens it first plays Black. Keep this page open.</p>
                          <p className="mt-4 select-all break-all rounded-xl bg-white/[0.07] px-3 py-2.5 font-mono text-[13px] text-[#f3eefc]">{url}</p>
                          <div className="mt-3 flex gap-2">
                            <Button variant="primary" onClick={copyLink} icon={copied ? <Check size={16} /> : <Link2 size={16} />} className="!min-h-[44px] flex-1 !rounded-xl !font-semibold">{copied ? 'Copied' : 'Copy the link'}</Button>
                            {typeof navigator.share === 'function' && (
                              <Button onClick={() => navigator.share({ title: 'A game of chess', url }).catch(() => {})} icon={<Share2 size={16} />} className="gb-dark-btn !min-h-[44px] !rounded-xl">Share</Button>
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          <h2 className="text-[1.45rem] font-bold leading-tight tracking-tight">Somebody wants to play you</h2>
                          <p className="mt-1.5 text-[13.5px] text-[#cfc8df]">{tc ? `${tc.label}, ${tc.short}. ` : 'No clock. '}You play Black.</p>
                          <Button variant="primary" block loading={busy} onClick={join} icon={<Swords size={17} />} className="mt-4 !min-h-[48px] !rounded-xl !text-[15px] !font-semibold">Join as Black</Button>
                        </>
                      )}
                    </div>
                  </div>
                )}
                {result && cardOpen && !past && !shapeOpen && (
                  <ResultCard title={title} reason={reasonOf(result)} tone={tone} game={gameData}
                    onClose={() => setCardOpen(false)}
                    onShape={last > 1 ? () => setShapeOpen(true) : null}
                    onAgain={leave} againLabel="New match">
                    {last > 0 && match.saved != null && <p className="mt-3 text-[12.5px] text-[#cfc8df]">{match.saved ? notForLong() || 'The game is kept under Saved, in Live Matches.' : 'There was no room to keep this game under Saved.'}</p>}
                  </ResultCard>
                )}
                {shapeOpen && (
                  <Suspense fallback={null}>
                    <GameShape inPlace game={gameData} orientation={orientation} pieceSet={pieceSet}
                      onClose={() => { setShapeOpen(false); setCardOpen(false) }} className="!absolute inset-0 z-20" />
                  </Suspense>
                )}
              </div>
              {strip(orientation)}
            </div>
          </div>

          <aside className="relative min-w-0">
            <div className="lg:absolute lg:inset-0">
              <div data-lenis-prevent className="glass-card flex h-full flex-col overflow-hidden rounded-2xl">
                <Headline text={headline} tone={over ? tone : myTurn && !past ? 'go' : 'plain'} notice={notice}
                  action={past
                    ? <button type="button" onClick={() => setViewPly(null)} className="min-h-[44px] shrink-0 rounded-lg px-2.5 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/10">Back to now</button>
                    : over && last > 1
                      ? <button type="button" onClick={() => setShapeOpen(true)} className="min-h-[44px] shrink-0 rounded-lg px-2.5 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/10">See its shape</button>
                      : null} />
                {theyAsk && (
                  <div role="alert" className="gb-rise mx-3 mb-3 rounded-xl border border-accent/50 bg-accent/10 p-3.5">
                    <p className="text-[14px] font-semibold text-ink-1">Your friend asks to take back {back === 1 ? 'the last move' : `the last ${back} moves`}</p>
                    <div className="mt-2.5 flex gap-2">
                      <Button variant="primary" disabled={busy} onClick={() => call(chessMatchTakebackAccept)} className="!min-h-[44px] flex-1 !rounded-xl !font-semibold">Allow</Button>
                      <Button variant="ghost" disabled={busy} onClick={() => call(chessMatchTakebackDecline)} className="!min-h-[44px] flex-1 !rounded-xl">No</Button>
                    </div>
                  </div>
                )}
                <div data-moves className="flex min-h-[112px] flex-1 flex-col border-t border-line px-2 pt-2 max-lg:order-3 max-lg:max-h-[320px]">
                  <MoveList history={moves.map(m => m.san)} ply={ply} onPly={n => setViewPly(n >= last ? null : n)} empty={waiting ? 'The game starts when your friend is here' : 'The moves appear here'} />
                </div>
                <div className="max-lg:order-4"><MoveNav ply={ply} last={last} onPly={n => setViewPly(n >= last ? null : Math.max(0, n))} /></div>
                <div className="grid grid-cols-4 gap-1 border-t border-line px-3 py-2 max-lg:order-2" role="toolbar" aria-label="Match">
                  {iAsked
                    ? <Tool icon={Undo2} label="Asked, cancel" onClick={() => call(chessMatchTakebackDecline)} disabled={busy} active title="You asked to take back a move. Press to cancel." />
                    : <Tool icon={Undo2} label="Take back" onClick={() => call(chessMatchTakebackRequest)} title="Ask to take back your last move"
                        disabled={busy || !active || !mySide || theyAsk || last < (mySide === 'black' ? 2 : 1)} />}
                  <Tool icon={Flag} label="Resign" onClick={() => call(chessResignMatch)} disabled={!active || !mySide || busy} confirm="Give up?" />
                  <Tool icon={ArrowUpDown} label="Flip" onClick={() => setFlipped(f => !f)} title="Turn the board around" />
                  <Tool icon={copied && !waiting ? Check : Copy} label={copied && !waiting ? 'Copied' : 'Copy PGN'} onClick={copyPgn} disabled={!last} />
                </div>
                {over && <div className="px-3 pb-3 max-lg:order-1"><Button variant="secondary" block onClick={leave} className="!min-h-[44px] !rounded-xl !font-semibold">New match</Button></div>}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

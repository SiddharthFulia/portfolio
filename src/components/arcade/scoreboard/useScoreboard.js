// The scoreboard of one game, from what GameShell knows anyway: how long a round
// was played, whether its result goes on the board, and what became of it.
// null for a game without one. Nothing is asked of the server before the window
// is opened or a score is sent.
import { createContext, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { sendScore } from '../../../api/scoreboard'
import { BOARDS, MODES } from './boards'
import { figureFor, remember, useMine, wouldCount } from './mine'

export const EndContext = createContext(null) // the board once a round has ended

/** `result`: what a page says about a round if the score alone does not tell it.
    null: this round does not count for the scoreboard. */
export default function useScoreboard({ slug, title, status, score, difficulty, result }) {
  const board = BOARDS[slug]
  const { on, figure: chosen } = useMine()
  const [open, setOpen] = useState(false)
  const [round, setRound] = useState(null) // { difficulty, value, seconds } of the round that has just ended
  const [answer, setAnswer] = useState(null) // { busy } | { place, number } | { error }

  // How long this round has been played. A new round begins with its score at 0;
  // a game may pass through 'ready' in the middle of one.
  const clock = useRef({ ms: 0, since: null, score: 0 }).current
  useEffect(() => {
    if (status !== 'playing') return undefined
    clock.since = performance.now()
    return () => { clock.ms += performance.now() - clock.since; clock.since = null }
  }, [status, clock])
  useEffect(() => {
    const at = Number(score) || 0
    if (at === 0 && (status === 'ready' || clock.score > 0)) {
      clock.ms = 0
      if (clock.since !== null) clock.since = performance.now()
    }
    clock.score = at
  }, [score, status, clock])

  const ended = Boolean(board) && (board.ends ?? ['over', 'won']).includes(status)
  const value = Math.floor(Number(score)) || 0
  // Another difficulty can be picked on the end card: what counts is the one played.
  const mode = useRef(difficulty)
  mode.current = result === null ? null : difficulty
  useLayoutEffect(() => {
    setAnswer(null)
    setRound(ended && value > 0 && MODES.includes(mode.current) ? { difficulty: mode.current, value, seconds: Math.min(86400, Math.ceil(clock.ms / 1000)) } : null)
  }, [ended, value, clock])

  const entry = useMemo(() => round && { game: slug, ...round }, [slug, round])
  const fits = Boolean(entry) && !answer && wouldCount(board, entry, entry.value)
  const figure = board ? figureFor(slug, board, chosen) : null

  const put = useCallback(async (sent) => {
    const { data, error, away } = await sendScore(sent)
    if (data) remember(sent, data.allTime.value, data.thisWeek.value)
    return data ? { figure: sent.figure, number: data.number, week: data.thisWeek, all: data.allTime } : { error, away }
  }, [])
  const send = useCallback(async () => {
    if (!entry) return
    const mine = { busy: true }
    setAnswer(mine)
    const said = await put({ ...entry, figure })
    setAnswer((now) => (now === mine ? said : now)) // a new round may have begun
  }, [entry, figure, put])

  // Who has said yes is not asked again. A moment later, because some games set
  // the last points only after the end; who starts again before that is not forgotten.
  const due = useRef(null)
  useEffect(() => {
    if (!on || !fits) return undefined
    due.current = { ...entry, figure }
    const id = setTimeout(() => { due.current = null; send() }, 500)
    return () => clearTimeout(id)
  }, [on, fits, send, figure, entry])
  useEffect(() => {
    const late = () => { if (due.current) put(due.current); due.current = null }
    if (!ended) late()
    return () => { if (ended) setTimeout(late, 0) }
  }, [ended, put])

  if (!board) return null
  return { slug, title, board, difficulty: MODES.includes(difficulty) ? difficulty : null, figure, on, open, setOpen, ended, round, answer, offer: fits && on === null, send }
}

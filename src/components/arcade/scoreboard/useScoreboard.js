// The scoreboard of one game, from what GameShell knows anyway: how long a round
// was played, whether its result goes on the board, and what became of it.
// null for a game without one. Nothing is asked of the server before the window
// is opened or a score is sent.
import { createContext, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { sendScore } from '../../../api/scoreboard'
import { BOARDS, KINDS, MODES } from './boards'
import { figureFor, remember, useMine, wouldCount } from './mine'

export const EndContext = createContext(null) // the board once a round has ended

/** `result`: what a page says about a round if the board can't read it from the
    rest: { value, level, seconds }, or null when this round does not count; so
    does a value of null, and the window still opens at that level.
    `rests`: the player reads the rules, and no time passes. */
export default function useScoreboard({ slug, title, status, score, difficulty, numbers, result, rests }) {
  const board = BOARDS[slug]
  const { on, figure: chosen } = useMine()
  const [open, setOpen] = useState(false)
  const [round, setRound] = useState(null) // { difficulty, level, value, seconds } of the round that has just ended
  const [answer, setAnswer] = useState(null) // { busy } | { place, number } | { error }

  // How long this round has been played, for the games that have no clock of their
  // own. A new round begins with its score at 0; a game may pass through 'ready' in
  // the middle of one. Where moves are counted it begins with the first.
  const clock = useRef({ ms: 0, since: null, score: 0 }).current
  useEffect(() => {
    if (status !== 'playing' || rests || open) return undefined
    const stop = () => { if (clock.since !== null) clock.ms += performance.now() - clock.since; clock.since = null }
    const seen = () => { if (document.hidden) stop(); else clock.since ??= performance.now() }
    seen()
    document.addEventListener('visibilitychange', seen)
    return () => { document.removeEventListener('visibilitychange', seen); stop() }
  }, [status, rests, open, clock])
  useEffect(() => {
    const at = Number(result ? result.value : score) || 0
    const begins = at === 0 ? status === 'ready' || clock.score > 0 : clock.score === 0 && KINDS[board?.kind]?.then
    if (begins) {
      clock.ms = 0
      if (clock.since !== null) clock.since = performance.now()
    }
    clock.score = at
  }, [score, result?.value, status, clock, board]) // eslint-disable-line react-hooks/exhaustive-deps
  // What has been played up to now, also while the clock still runs.
  const played = useCallback(() => clock.ms + (clock.since === null ? 0 : performance.now() - clock.since), [clock])

  const ended = Boolean(board) && board.ends.includes(status)
  const got = board && result === undefined ? board.read({ score, numbers }) : result
  // Another difficulty can be picked on the end card: what counts is the one played.
  const mode = useRef(difficulty)
  mode.current = difficulty
  const value = ended && got ? got.value : null, of = got?.level ?? '', took = got?.seconds
  useLayoutEffect(() => {
    setAnswer(null)
    if (value === null || !MODES.includes(mode.current)) { setRound(null); return }
    const { modes, kind } = board, picked = modes[0] ? mode.current : ''
    const seconds = kind === 'time' ? Math.round(value / 1000) : Math.min(86400, took ?? Math.ceil(played() / 1000))
    setRound(modes.includes(picked) && (value > 0 || kind === 'moves') ? { difficulty: picked, level: of, value, seconds } : null)
  }, [ended, value, of, took, board, played])

  const entry = useMemo(() => round && { game: slug, ...round }, [slug, round])
  const fits = Boolean(entry) && !answer && wouldCount(board, entry, entry)
  const figure = board ? figureFor(slug, board, chosen) : null

  const put = useCallback(async (sent) => {
    const { data, error, away } = await sendScore(sent)
    if (data) remember(board, sent, data.allTime, data.thisWeek)
    return data ? { figure: sent.figure, number: data.number, week: data.thisWeek, all: data.allTime } : { error, away }
  }, [board])
  const due = useRef(null) // what goes out in a moment, without a press
  const send = useCallback(async () => {
    due.current = null
    if (!entry) return
    const mine = { busy: true }
    setAnswer(mine)
    const said = await put({ ...entry, figure })
    setAnswer((now) => (now === mine ? said : now)) // a new round may have begun
  }, [entry, figure, put])

  // Who has said yes is not asked again. A moment later, because some games set
  // the last points only after the end; who starts again before that is not forgotten.
  useEffect(() => {
    if (!on || !fits) return undefined
    due.current = { ...entry, figure }
    const id = setTimeout(send, 500)
    return () => clearTimeout(id)
  }, [on, fits, send, figure, entry])
  useEffect(() => {
    const late = () => { if (due.current) put(due.current); due.current = null }
    if (!ended) late()
    return () => { if (ended) setTimeout(late, 0) }
  }, [ended, put])

  if (!board) return null
  return {
    slug, title, board, figure, on, open, setOpen, ended, round, answer, setAnswer, offer: fits && on === null, send,
    // What is played right now: the list the window opens with.
    difficulty: board.modes.includes(difficulty) ? difficulty : null,
    own: !MODES.includes(difficulty), // own settings: such a round goes on no board
    level: got?.level ?? board.levels?.[0].key ?? '',
  }
}

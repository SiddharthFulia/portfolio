// Counts one play and its time, for everybody's numbers and for one's own
// (`codex.<slug>.time`, in seconds, stays in this browser). What counts as playing is in
// playClock.js; what is sent is the name of the game, the seconds and a random name for
// the round, once when a round ends, and when the page is left or not to be seen.
import { useEffect, useRef } from 'react'
import { sendPlayed } from '../../../api/likes'
import playClock from './playClock'
import { gameId, stale } from './store'

const TIME = (slug) => `codex.${slug}.time`
const keepTime = (slug, seconds) => { try { localStorage.setItem(TIME(slug), String((Number(localStorage.getItem(TIME(slug))) || 0) + seconds)) } catch { /* private mode */ } }

const BOARD = '.game-stage, .game-touch'
const NO_MOVE = /^(Tab|Escape|Shift|Control|Alt|Meta|CapsLock|F\d+)$/
// A press on the board, or a key while no button beside it has the focus. The end card is no board.
const isMove = (e, board) => {
  const on = e.target.closest?.(board), card = e.target.closest?.('.game-overlay')
  return e.type === 'keydown' ? !NO_MOVE.test(e.key) && !card && (Boolean(on) || e.target === document.body) : Boolean(on) && !card
}

/**
 *   status   'playing', and 'over' or 'won' when a round has ended; everything else rests
 *   rests    rules, settings or another window lie over the game
 *   handsFree  steered without keys and touches, so its start is the first move
 *   server   false: somebody else counts it for everybody (the rooms do), here is only one's own time
 */
export default function usePlayed(slug, { status, rests = false, handsFree = false, server = true, board = BOARD }) {
  const clock = useRef(null)
  const playing = status === 'playing' && !rests, over = status === 'over' || status === 'won'
  const is = useRef(playing)
  is.current = playing

  useEffect(() => {
    const c = playClock({
      keep: (seconds) => keepTime(slug, seconds),
      send: (entry) => { if (server) { sendPlayed({ game: gameId(slug), ...entry }); stale() } },
    })
    clock.current = c
    const move = (e) => c.sign({ move: isMove(e, board) })
    const there = () => c.sign({ move: false })
    const seen = () => { c.run(is.current && !document.hidden); if (document.hidden) c.flush() }
    const how = { capture: true, passive: true }
    window.addEventListener('pointerdown', move, how)
    window.addEventListener('keydown', move, how)
    window.addEventListener('pointermove', there, how)
    window.addEventListener('pagehide', c.flush)
    document.addEventListener('visibilitychange', seen)
    return () => {
      window.removeEventListener('pointerdown', move, how)
      window.removeEventListener('keydown', move, how)
      window.removeEventListener('pointermove', there, how)
      window.removeEventListener('pagehide', c.flush)
      document.removeEventListener('visibilitychange', seen)
      c.end()
    }
  }, [slug, server, board])

  useEffect(() => {
    clock.current.run(playing && !document.hidden)
    if (playing && handsFree) clock.current.sign()
  }, [playing, handsFree, slug])
  useEffect(() => { if (over) clock.current.end() }, [over, slug])
}

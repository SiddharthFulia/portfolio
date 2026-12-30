// One game of Sudoku: the deal, the clock, the best time, and what the hands do.
// It goes on after a reload.
//
//   const { game, chosen, notes, status, paused, record, best, hands } = useSudoku(mode, cfg)
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import playClock from '../../../components/arcade/puzzle/playClock'
import stopwatch from '../../../components/arcade/puzzle/stopwatch'
import makeThinker from '../../../components/arcade/thinker'
import { CELLS, back, deal, finished, forBest, forth, hint, newGame, note, pack, put, solved, unpack } from './engine'
import sounds from './sounds'

const SAVE = 'codex.sudoku.game' // the running game, for the next visit
const bestKey = (mode) => `arcade.sudoku.best.${mode.toLowerCase()}`
const readBest = (mode) => { try { return Number(localStorage.getItem(bestKey(mode))) || 0 } catch { return 0 } }
export const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

// The gap nearest to the middle, where a game begins.
const middle = (board) => board.reduce((top, v, i) => { const far = (i % 9 - 4) ** 2 + (Math.floor(i / 9) - 4) ** 2; return v || far >= top[1] ? top : [i, far] }, [40, 99])[0]
const readKept = (mode) => { try { const kept = JSON.parse(localStorage.getItem(SAVE)); return kept?.mode === mode ? unpack(kept) : null } catch { return null } }

export default function useSudoku(mode, cfg) {
  const [game, setGame] = useState(() => readKept(mode)) // null while a wall is dealt
  const [chosen, setChosen] = useState(() => (game ? middle(game.board) : -1))
  const [notes, setNotes] = useState(false)
  const [status, setStatus] = useState(game ? 'playing' : 'ready') // ready | playing | won
  const [paused, setPaused] = useState(false)
  const [seconds, setSeconds] = useState(game?.seconds ?? 0)
  const [watch] = useState(() => stopwatch((n) => setSeconds((s) => s + n), game?.part))
  const [best, setBest] = useState(() => readBest(mode))
  const [record, setRecord] = useState(null)
  const live = useRef(null), thinker = useRef(null), dealt = useRef(game && cfg)
  live.current = { game, chosen, notes, status, paused, seconds, best, mode, cfg }

  useEffect(() => {
    const t = thinker.current = makeThinker(() => new Worker(new URL('./deal.worker.js', import.meta.url), { type: 'module' }), deal)
    return () => t.close()
  }, [])

  const begin = useCallback(() => {
    const { cfg } = live.current
    watch.reset()
    setGame(null); setChosen(-1); setNotes(false); setStatus('ready'); setPaused(false); setSeconds(0); setRecord(null)
    thinker.current.ask([cfg.clueCount]).then((wall) => {
      const next = newGame(wall, cfg)
      setGame(next); setChosen(middle(next.board)); setStatus('playing')
    })
  }, [watch])
  // Another difficulty, or other numbers in Custom, is another wall.
  useEffect(() => {
    setBest(readBest(mode))
    if (dealt.current === cfg && live.current.game) return
    dealt.current = cfg
    begin()
  }, [mode, cfg, begin])

  useEffect(() => {
    if (status !== 'playing' || paused) return undefined
    return playClock(watch, () => setPaused(true))
  }, [status, paused, watch])

  useEffect(() => {
    const keep = () => {
      const { game, status, seconds, mode } = live.current
      try {
        if (status === 'playing' && game) localStorage.setItem(SAVE, JSON.stringify({ mode, ...pack({ ...game, seconds, part: watch.begun() }) }))
        else if (status === 'won') localStorage.removeItem(SAVE)
      } catch { /* private window */ }
    }
    const later = setTimeout(keep, 300)
    window.addEventListener('pagehide', keep)
    return () => { clearTimeout(later); window.removeEventListener('pagehide', keep); if (live.current.game === game) keep() }
  }, [game, status, watch])

  const hands = useMemo(() => {
    const can = () => { const { game, status, paused } = live.current; return game && status === 'playing' && !paused }
    const change = (next) => {
      const was = live.current.game
      live.current.game = next
      setGame(next)
      const now = finished(next.board, next.solution), old = finished(was.board, was.solution), many = [...now].filter((k) => !old.has(k)).length
      if (!solved(next)) { if (many) sounds.done(many); return }
      const { seconds, best, mode } = live.current, time = Math.max(1, seconds) // 0 means "no best yet"
      setStatus('won')
      sounds.won()
      if (!forBest(next) || (best && time >= best)) return
      setBest(time)
      setRecord({ label: 'New best time', was: best ? clock(best) : null })
      try { localStorage.setItem(bestKey(mode), String(time)) } catch { /* private window */ }
    }
    const erase = () => {
      const { game, chosen } = live.current, next = can() && chosen >= 0 && put(game, chosen, 0)
      if (next) { sounds.out(); change(next) }
    }
    return {
      begin, erase,
      pause: () => setPaused((p) => !p),
      choose: (i) => {
        if (!can() || i < 0 || i >= CELLS || i === live.current.chosen) return
        const { game, chosen } = live.current, left = game.board[chosen]
        if (left && left !== game.solution[chosen]) sounds.crack()
        live.current.chosen = i
        setChosen(i)
      },
      digit: (n) => {
        const { game, chosen, notes } = live.current
        if (!can() || chosen < 0) return
        const next = notes ? note(game, chosen, n) : put(game, chosen, n)
        if (!next) { sounds.no(); return }
        if (notes) sounds.chalk()
        else sounds.set(n)
        change(next)
      },
      notes: () => { if (can()) setNotes((on) => !on) },
      hint: () => {
        const { game, chosen, cfg } = live.current, help = can() && hint(game, chosen, cfg.endless)
        if (!help) return
        live.current.chosen = help.at
        setChosen(help.at)
        sounds.set(help.game.board[help.at]); sounds.hint()
        change(help.game)
      },
      undo: () => { const next = can() && back(live.current.game); if (next) { sounds.out(); change(next) } },
      redo: () => { const next = can() && forth(live.current.game); if (next) { sounds.out(); change(next) } },
    }
  }, [begin])

  return { game, chosen, notes, status, paused, seconds, best, record, hands }
}

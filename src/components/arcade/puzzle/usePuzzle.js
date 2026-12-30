import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { savedDifficulty } from '../savedMode'
import { getSfx } from '../sfx'
import useGameKeys from '../useGameKeys'
import useSound from '../useSound'

// Everything a logic puzzle needs apart from its own rules: difficulty, undo
// and redo, clock, hint count, best result, and a saved game to come back to.
//
//   deal(mode)            -> puzzle  plain JSON, including its solution
//   start(puzzle)         -> marks   what the player has entered, plain JSON
//   solved(puzzle, marks) -> true when the player's marks finish the puzzle
//   rank                  -> 'time' (default) or 'moves': what "best" means
//   sounds                -> what undo, redo, clear and fresh (a new puzzle) sound
//                            like: names of sfx.js, silent without
//
// deal, start and solved must be defined outside the component.
export const MODES = ['Easy', 'Medium', 'Hard']

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* private mode */ } }

export const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function usePuzzle({ slug, deal, start, solved, rank = 'time', modes = MODES, sounds = {} }) {
  const saveKey = `codex.${slug}.game`
  const bestKey = (mode) => `codex.${slug}.best.${mode}`

  // `known`: the same puzzle once more, so its result says nothing on a scoreboard.
  const fresh = (mode, old) => { const puzzle = old ?? deal(mode); return { mode, puzzle, past: [], marks: start(puzzle), next: [], seconds: 0, hints: 0, revealed: false, known: Boolean(old) } }
  const [game, setGame] = useState(() => {
    const mode = savedDifficulty(slug, 'Easy', modes)
    const old = read(saveKey)
    // A save from an older version of the game may no longer fit its rules.
    try { if (old?.mode === mode && !solved(old.puzzle, old.marks)) return { ...old, next: [], stroke: null } } catch { /* deal a new one */ }
    return fresh(mode)
  })
  const [message, setMessage] = useState('')
  const [soundOn, toggleSound] = useSound()
  const sfx = useRef(getSfx()).current

  const { mode, puzzle, marks, past, next, seconds, hints, revealed } = game
  const show = (v) => (v == null ? '—' : rank === 'moves' ? String(v) : clock(v))
  const won = useMemo(() => solved(puzzle, marks), [solved, puzzle, marks])
  const moves = past.length
  const [best, setBest] = useState(() => read(bestKey(mode)))
  const [record, setRecord] = useState(null) // the new best of this puzzle, for the shell

  useEffect(() => { setBest(read(bestKey(mode))) }, [mode]) // eslint-disable-line react-hooks/exhaustive-deps

  // The clock starts with the first move and rests while the tab is hidden.
  const running = moves > 0 && !won
  useEffect(() => {
    if (!running) return undefined
    const id = setInterval(() => { if (!document.hidden) setGame((g) => (solved(g.puzzle, g.marks) ? g : { ...g, seconds: g.seconds + 1 })) }, 1000)
    return () => clearInterval(id)
  }, [running, puzzle, solved])

  // Only the last 60 steps are saved, so a long game stays small. Its moves can
  // then no longer be counted for the scoreboard.
  useEffect(() => { write(saveKey, won || !moves ? null : { ...game, past: past.slice(-60), next: [], known: game.known || (rank === 'moves' && moves > 60) }) }, [saveKey, game, won, moves, past, rank])

  // Results count only when the player solved it without "Show solution".
  const result = rank === 'moves' ? moves : seconds
  const wasWon = useRef(won)
  useEffect(() => {
    if (won && !wasWon.current && !revealed) {
      sfx.win()
      if (best == null || result < best) {
        setBest(result); write(bestKey(mode), result)
        setRecord({ label: rank === 'moves' ? 'Your fewest moves' : 'New best time', was: best == null ? null : show(best) })
      }
    }
    wasWon.current = won
  }, [won]) // eslint-disable-line react-hooks/exhaustive-deps

  // One move. Calls that share a `strokeId` (a drag) become one undo step. The id
  // lives in the state, because React may run the function below more than once.
  const play = useCallback((change, strokeId) => {
    setMessage('')
    setGame((g) => {
      const to = typeof change === 'function' ? change(g.marks) : change
      if (to === g.marks || to == null || solved(g.puzzle, g.marks)) return g
      const same = strokeId != null && g.stroke === strokeId
      return { ...g, marks: to, past: same ? g.past : [...g.past, g.marks], next: [], stroke: strokeId ?? null }
    })
  }, [solved])

  const hear = useRef(null)
  hear.current = (what) => { if (sounds[what]) sfx[sounds[what]]() }

  const undo = useCallback(() => { if (past.length && !won) hear.current('undo'); setMessage(''); setGame((g) => (g.past.length && !solved(g.puzzle, g.marks) ? { ...g, marks: g.past[g.past.length - 1], past: g.past.slice(0, -1), next: [g.marks, ...g.next], stroke: null } : g)) }, [solved, past.length, won])
  const redo = useCallback(() => { if (next.length) hear.current('redo'); setMessage(''); setGame((g) => (g.next.length ? { ...g, marks: g.next[0], past: [...g.past, g.marks], next: g.next.slice(1), stroke: null } : g)) }, [next.length])
  // For the scoreboard: solved alone, and a puzzle that was new.
  const counts = won && !revealed && !hints && !game.known
  const open = (m, p) => { hear.current(p ? 'clear' : 'fresh'); setMessage(''); setRecord(null); setGame(fresh(m, p)) }

  // A hint is a move the game makes for you, plus a line saying why.
  const hint = useCallback((change, why) => { play(change); setGame((g) => ({ ...g, hints: g.hints + 1 })); if (why) setMessage(why) }, [play])
  const reveal = useCallback((answer) => { play(answer); setGame((g) => ({ ...g, revealed: true })) }, [play])

  return {
    mode, puzzle, marks, moves, seconds, hints, best, won, revealed, message, sfx,
    canUndo: moves > 0 && !won, canRedo: next.length > 0,
    play, undo, redo, hint, reveal, say: setMessage,
    newPuzzle: () => open(mode),
    clear: () => open(mode, puzzle),
    result: show(result), bestResult: show(best), rank,
    // Spread into <GameShell>.
    shell: {
      slug, category: 'Puzzle', trackBest: false, newBest: record, ownEndScreen: true,
      score: show(result), scoreLabel: rank === 'moves' ? 'Moves' : 'Time',
      best: show(best), bestLabel: rank === 'moves' ? 'Fewest moves' : 'Best time',
      status: won ? 'won' : 'playing',
      result: !counts ? null : rank === 'moves' ? { value: moves - puzzle.fewest, seconds } : { value: seconds * 1000 },
      onRestart: () => open(mode, puzzle),
      difficulty: mode, difficultyModes: modes,
      onDifficultyChange: (m) => open(m), onModeRestart: () => {},
      soundOn, onSoundToggle: toggleSound,
    },
  }
}

// Z undo, Y redo, H hint, N new puzzle. Other keys go to `more`.
export function usePuzzleKeys(p, { onHint, more } = {}) {
  useGameKeys((key, e) => {
    if (key === 'z') p.undo()
    else if (key === 'y') p.redo()
    else if (key === 'n') p.newPuzzle()
    else if (key === 'h' && !p.won) onHint?.()
    else more?.(key, e)
  })
}

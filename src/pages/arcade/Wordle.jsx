// /codex/wordle: find a word of five letters, on the departure board of an old
// station and the keys of its ticket machine.
//
// engine.js has the rules, Hall.jsx the picture. This file is the game around
// them: what is typed, when a row has turned, streak and hard mode.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import useSound from '../../components/arcade/useSound'
import { Button } from '../../components/ui'
import { COLS, keyMarks, markGuess, pickAnswer, refusal, shareText } from './wordle/engine'
import Hall from './wordle/Hall'
import { Keys, MARK_WORDS, Slip, Ticket } from './wordle/Machine'
import { REVEAL_MS } from './wordle/panel'
import { CONTROLS, CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './wordle/rules'
import sounds from './wordle/sounds'
import './wordle/wordle.css'

const read = (key) => { try { return localStorage.getItem(`arcade.wordle.${key}`) } catch { return null } }
const keep = (key, value) => { try { localStorage.setItem(`arcade.wordle.${key}`, String(value)) } catch { /* private mode */ } }
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const newGame = (everyday) => ({ answer: pickAnswer(everyday), history: [], typed: '', status: 'playing', turning: -1 }) // turning: the row whose flaps are still moving
const face = (letter = '', mark = '') => ({ letter: letter.toUpperCase(), mark })

export default function Wordle() {
  const [mode, setMode] = useState(() => savedDifficulty('wordle'))
  const [custom, setCustom] = useState(() => savedCustom('wordle', CUSTOM_SCHEMA))
  const set = mode === 'Custom' ? custom : DIFFICULTIES[mode] || DIFFICULTIES.Medium
  const tries = Math.max(3, Math.min(10, Math.round(set.attempts || 6)))

  const [game, setGame] = useState(() => newGame(set.everyday))
  const [says, setSays] = useState(null) // why a guess was not taken
  const [paused, setPaused] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const [streak, setStreak] = useState(() => Number(read('streak')) || 0)
  const [best, setBest] = useState(() => Number(read('best-streak')) || 0)
  const [copied, setCopied] = useState(false)
  const board = useRef(null), timers = useRef({}), next = useRef(null)

  // The difficulty decides about hard mode when it changes. Until then the
  // switch on the machine counts, also after a reload.
  const setHardBy = !!set.hardMode
  const [hard, setHard] = useState(() => setHardBy || read('hard') === '1')
  const was = useRef(setHardBy)
  useEffect(() => { if (was.current !== setHardBy) { was.current = setHardBy; setHard(setHardBy) } }, [setHardBy])
  useEffect(() => keep('hard', hard ? 1 : 0), [hard])

  const { answer, history, typed, status, turning } = game, over = status !== 'playing'
  const rows = Math.max(tries, history.length + (over ? 0 : 1)) // the tries can be changed in the middle of a word

  // What the handlers read, so they never act on an older picture of the game.
  const live = useRef(null)
  live.current = { game, paused, hard, common: !!set.strictDict, everyday: set.everyday, tries, streak, best }

  const hands = useMemo(() => {
    const change = (next) => { live.current.game = { ...live.current.game, ...next }; setGame(live.current.game) }
    const endStreak = () => { setStreak(0); keep('streak', 0) }
    const tell = (text) => {
      setSays({ text, no: true, id: Date.now() })
      clearTimeout(timers.current.says)
      timers.current.says = setTimeout(() => setSays(null), 2200)
    }

    // The outcome waits until the last flap has stopped.
    const turned = () => {
      const { game: { history }, tries, streak, best } = live.current, { mark } = history.at(-1)
      if (mark === 'ggggg') {
        change({ turning: -1, status: 'won' })
        sounds.won()
        board.current?.cheer(history.length - 1)
        setStreak(streak + 1)
        keep('streak', streak + 1)
        if (streak + 1 > best) { setBest(streak + 1); keep('best-streak', streak + 1) }
      } else if (history.length >= tries) {
        change({ turning: -1, status: 'over' })
        sounds.lost()
        endStreak()
      } else change({ turning: -1 })
    }

    const enter = () => {
      const { game: { answer, history, typed, turning }, hard, common } = live.current
      if (turning >= 0) return
      const no = refusal(typed, history, { hard, common })
      if (no) { tell(no); sounds.no(); board.current?.rattle(history.length); return }
      setSays(null)
      change({ history: [...history, { guess: typed, mark: markGuess(typed, answer) }], typed: '', turning: history.length })
      clearTimeout(timers.current.turn)
      if (calm()) turned()
      else timers.current.turn = setTimeout(turned, REVEAL_MS)
    }

    return {
      // Typing goes on while a row turns; only Enter waits for it.
      press(key) {
        const { game: { typed, status }, paused } = live.current
        if (status !== 'playing' || paused) return
        if (key === 'enter') { enter(); return }
        if (key === 'back' ? !typed : typed.length >= COLS) return
        sounds.key()
        change({ typed: key === 'back' ? typed.slice(0, -1) : typed + key })
      },
      giveUp() {
        const { status, turning } = live.current.game
        if (status !== 'playing' || turning >= 0) return // the row may be the right word
        change({ status: 'over', typed: '' })
        sounds.lost()
        endStreak()
      },
      again() {
        clearTimeout(timers.current.turn) // a row still turning must not end the new game
        live.current.game = newGame(live.current.everyday)
        setGame(live.current.game)
        setSays(null)
        setCopied(false)
        setPaused(false)
      },
    }
  }, [])
  // Once the ticket is out, Enter goes on with the next word.
  useEffect(() => {
    if (!over) return undefined
    const id = setTimeout(() => next.current?.focus({ preventScroll: true }), 650)
    return () => clearTimeout(id)
  }, [over])
  useEffect(() => { const t = timers.current; return () => Object.values(t).forEach(clearTimeout) }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || document.querySelector('[role="dialog"]')) return
      const key = e.key === 'Enter' ? 'enter' : e.key === 'Backspace' ? 'back' : /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : null
      // At the end Enter belongs to the button that has the focus.
      if (!key || live.current.paused || live.current.game.status !== 'playing') return
      e.preventDefault()
      if (!(e.repeat && key === 'enter')) hands.press(key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hands])

  const show = useMemo(() => ({
    rows: Array.from({ length: rows }, (_, r) => Array.from({ length: COLS }, (_, c) => (history[r] ? face(history[r].guess[c], history[r].mark[c]) : face(r === history.length ? typed[c] : '')))),
    word: Array.from(answer, (ch) => face(over ? ch : '?')),
    lamps: Array.from({ length: rows }, (_, r) => (r < history.length ? (r < history.length - 1 || !over ? 'used' : status === 'won' ? 'won' : 'lost') : r === history.length && !over ? 'now' : 'off')),
  }), [rows, history, typed, answer, over, status])

  const seen = turning >= 0 ? history.slice(0, turning) : history // what the player can already see
  const marks = useMemo(() => keyMarks(seen), [seen.length, answer]) // eslint-disable-line react-hooks/exhaustive-deps
  const tile = (r, c) => {
    const letter = (history[r]?.guess ?? (r === history.length ? typed : ''))[c]
    return letter ? `${letter.toUpperCase()}${seen[r] ? `, ${MARK_WORDS[seen[r].mark[c]]}` : ''}` : 'empty'
  }
  const left = tries - seen.length
  const slip = says ?? (turning >= 0 ? null : { id: seen.length, text: !seen.length ? `Guess the five-letter word in ${tries} tries.` : left > 1 ? `${left} tries left` : 'Last try' })

  const share = useCallback(async () => {
    const text = shareText(history, { won: status === 'won', rows: tries, hard })
    if (navigator.share) try { await navigator.share({ text, title: 'Wordle Result' }); return } catch (e) { if (e.name === 'AbortError') return } // the player closed the share sheet
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      clearTimeout(timers.current.copied)
      timers.current.copied = setTimeout(() => setCopied(false), 1400)
    } catch { /* clipboard blocked */ }
  }, [history, status, tries, hard])

  return (
    <GameShell
      title="Wordle"
      goal="Find the hidden word of five letters."
      category="Puzzle"
      score={streak}
      best={best}
      scoreLabel="Streak"
      bestLabel="Best streak"
      restartKey={false}
      ownEndScreen
      status={over ? status : paused ? 'paused' : 'playing'}
      numbers={[{ label: 'Attempts', value: history.length, of: tries }]}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={hands.again}
      onPause={() => setPaused((p) => !p)}
      controls={CONTROLS}
      rules={RULES}
      difficulty={mode}
      onDifficultyChange={setMode}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
    >
      <Hall rows={rows} show={show} board={board} marks={tile} train={status === 'won' ? 'stops' : over ? 'passes' : ''}>
        {over ? (
          <Ticket won={status === 'won'} title={status === 'won' ? `Got it in ${history.length}` : answer.toUpperCase()} text={status === 'won' ? `${streak} in a row` : 'was the word. Your streak starts again.'}>
            <Button ref={next} variant="bare" className="wd-plate" onClick={hands.again}>New word</Button>
            <Button variant="bare" className="wd-plate" onClick={share}>{copied ? 'Copied' : 'Share result'}</Button>
          </Ticket>
        ) : (
          <>
            <Slip says={slip} />
            <Keys marks={marks} ready={typed.length === COLS} onKey={hands.press} />
            <div className="wd-act">
              <Button variant="bare" className="wd-plate" onClick={() => setHard((v) => !v)} disabled={history.length > 0} aria-pressed={hard} title={history.length > 0 ? 'Only before the first guess' : undefined}>
                <span className="wd-lever" aria-hidden="true" />Hard mode
              </Button>
              <Button variant="bare" className="wd-plate" onClick={hands.giveUp} disabled={turning >= 0}>Give up</Button>
            </div>
          </>
        )}
      </Hall>
    </GameShell>
  )
}

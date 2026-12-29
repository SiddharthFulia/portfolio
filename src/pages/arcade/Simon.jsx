// /arcade/simon — Simon.
//
// Classic memory-sequence game: the machine plays a sequence of colour
// tones, you replay it. Every round the sequence grows by one. Playback
// tempo tightens with each level (down to 220ms per beat by level 12).
//
// Pads:
//   • Easy    — 4 quadrants (classic red / green / blue / yellow)
//   • Hard    — 6 pads (adds violet + cyan) with slightly tighter timing
//
// Each pad has a distinct AudioContext tone (real note frequencies in a
// minor pentatonic so mashing them sounds musical, not painful).
//
// The pads fill the stage around a round hub. Each has two faces, dim and
// lit; only the lit one fades in and out (simon.css). On press the pad
// scales down slightly so tapping *feels* responsive.
//
// Longest sequence persisted to localStorage. Streak counter tracks
// consecutive perfect rounds without a mistake.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import { Button } from '../../components/ui'
import './simon.css'

const BEST_KEY = 'sid-arcade-simon-best'

const RULES = [
  { heading: 'Goal', body: 'Watch the sequence, then replay it. Every round adds one more note. A completed round pays 10 points per note, so long sequences are worth the most.' },
  { heading: 'Controls', body: 'Tap or click the pad that matches each colour/tone in the sequence. On desktop, the pointer registers on down (no click delay). There is no time limit, but one wrong pad ends the run.' },
  { heading: 'Musical', body: 'Each pad plays a distinct triangle-wave tone from a minor pentatonic scale — mashing them accidentally will still sound musical. AudioContext resumes on first tap (browser autoplay-policy compliant).' },
  { heading: 'Tempo', body: 'Level 1 plays each note for about 590 ms (half as long again on Easy, 30% shorter on Hard). Every level is a little faster, down to 180 ms at level 14. The gap between notes is 40% of the note length.' },
  { heading: 'Modes', body: 'The classic mode uses 4 pads (red / green / blue / yellow). Hard mode adds violet and cyan for a 6-pad layout — sequences become much harder to memorise as the ear has to track more colours.' },
  { heading: 'Streak', body: 'Streak = consecutive perfect rounds without a mistake. It resets to 0 on game over and is shown in the HUD alongside sequence length.' },
  { heading: 'Difficulty', body: 'Easy = 4 pads, sequences begin at length 1, slow playback. Hard = 6 pads, sequences begin at length 3, faster playback. Custom exposes sequence start length, playback speed, and pad count.' },
]

const DIFFICULTIES = {
  Easy:   { startLen: 1, playbackMult: 1.5, padCount: 4 },
  Medium: { startLen: 1, playbackMult: 1.0, padCount: 4 },
  Hard:   { startLen: 3, playbackMult: 0.7, padCount: 6 },
}

const CUSTOM_SCHEMA = {
  startLen:       { label: 'Start length',    min: 1,   max: 6,   step: 1,  default: 1 },
  playbackMult:   { label: 'Note length ×',   min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
  padCount:       { label: 'Pad count',       min: 4,   max: 6,   step: 2,  default: 4 },
}

// Notes tuned to a pentatonic scale — mashing feels musical.
const PADS_4 = [
  { id: 'g', freq: 220.00, hex: '#22c55e', glow: '#86efac' },
  { id: 'r', freq: 261.63, hex: '#ef4444', glow: '#fca5a5' },
  { id: 'y', freq: 329.63, hex: '#eab308', glow: '#fde68a' },
  { id: 'b', freq: 392.00, hex: '#3b82f6', glow: '#93c5fd' },
]

const PADS_6 = [
  { id: 'g', freq: 196.00, hex: '#22c55e', glow: '#86efac' },
  { id: 'r', freq: 220.00, hex: '#ef4444', glow: '#fca5a5' },
  { id: 'y', freq: 261.63, hex: '#eab308', glow: '#fde68a' },
  { id: 'b', freq: 293.66, hex: '#3b82f6', glow: '#93c5fd' },
  { id: 'v', freq: 329.63, hex: '#a855f7', glow: '#d8b4fe' },
  { id: 'c', freq: 392.00, hex: '#06b6d4', glow: '#67e8f9' },
]

// Sequence playback tempo curve. Level 1 plays each note for 588 ms, level
// 14 and up for 180 ms. Gap = 40% of the play length.
const tempoFor = (level, mult = 1) => {
  const dur = Math.max(180, (620 - level * 32) * mult)
  return { dur, gap: Math.round(dur * 0.4) }
}

export default function Simon() {
  const sfx = useMemo(() => getSfx(), [])
  const [soundOn, setSoundOn] = useState(true)
  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const [difficulty, setDifficulty] = useState(() => savedDifficulty('simon'))
  const [customValues, setCustomValues] = useState(() => savedCustom('simon', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  const [mode, setMode] = useState(() => (cfg.padCount >= 6 ? 'hard' : 'easy'))  // easy | hard (legacy pad switch)
  useEffect(() => { cfgRef.current = cfg; setMode(cfg.padCount >= 6 ? 'hard' : 'easy') }, [cfg])
  const pads = mode === 'easy' ? PADS_4 : PADS_6
  const [level, setLevel] = useState(1)
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) || 0))
  const [streak, setStreak] = useState(0)
  const [status, setStatus] = useState('ready')   // ready | playing | over
  const [phase, setPhase] = useState('idle')      // idle | showing | input
  const [activePad, setActivePad] = useState(null)
  const [pressPad, setPressPad] = useState(null)
  const [wrongPad, setWrongPad] = useState(null)
  const seq = useRef([])
  const inputIdx = useRef(0)
  const runId = useRef(0) // bumped by start / leave; timers of an older run do nothing

  // AudioContext oscillator — sustained tone with envelope.
  const audioCtx = useRef(null)
  const ensureAC = () => {
    if (typeof window === 'undefined') return null
    if (!audioCtx.current) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (AC) audioCtx.current = new AC()
    }
    if (audioCtx.current?.state === 'suspended') { try { audioCtx.current.resume() } catch {} }
    return audioCtx.current
  }
  const playTone = useCallback((freq, dur = 0.35, gain = 0.08) => {
    if (!soundOn) return
    const ctx = ensureAC(); if (!ctx) return
    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, t0)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(g).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
  }, [soundOn])

  const flash = (padId, ms) => new Promise((res) => {
    setActivePad(padId)
    setTimeout(() => { setActivePad(null); res() }, ms)
  })

  const playSequence = useCallback(async (arr, level) => {
    const run = runId.current
    setPhase('showing')
    const { dur, gap } = tempoFor(level, cfgRef.current.playbackMult)
    await new Promise((r) => setTimeout(r, 500))
    for (let i = 0; i < arr.length; i++) {
      if (run !== runId.current) return
      const p = pads.find((x) => x.id === arr[i])
      if (!p) continue
      playTone(p.freq, dur / 1000)
      await flash(p.id, dur)
      await new Promise((r) => setTimeout(r, gap))
    }
    if (run !== runId.current) return
    setPhase('input')
    inputIdx.current = 0
  }, [pads, playTone])

  const addToSequence = useCallback(() => {
    const nextId = pads[Math.floor(Math.random() * pads.length)].id
    seq.current = [...seq.current, nextId]
  }, [pads])

  const startRound = useCallback((level) => {
    addToSequence()
    playSequence(seq.current, level)
  }, [addToSequence, playSequence])

  const start = () => {
    const run = ++runId.current
    seq.current = []
    inputIdx.current = 0
    setPhase('showing')
    setLevel(1); setScore(0); setStreak(0)
    setStatus('playing')
    setTimeout(() => {
      if (run !== runId.current) return
      const initialLen = Math.max(1, cfgRef.current.startLen)
      for (let i = 0; i < initialLen; i++) addToSequence()
      playSequence([...seq.current], 1)
    }, 200)
  }

  const gameOver = (padId) => {
    setWrongPad(padId)
    setStatus('over')
    setPhase('idle')
    setStreak(0)
    sfx.death()
    setBest((b) => {
      const nb = Math.max(b, seq.current.length - 1)
      localStorage.setItem(BEST_KEY, String(nb))
      return nb
    })
    setTimeout(() => setWrongPad(null), 1200)
  }

  const backToReady = () => {
    runId.current += 1
    seq.current = []
    setLevel(1); setScore(0); setStreak(0)
    setPhase('idle'); setActivePad(null)
    setStatus('ready')
  }

  const onPadTap = (padId) => {
    if (phase !== 'input' || status !== 'playing') return
    const p = pads.find((x) => x.id === padId)
    if (!p) return
    setPressPad(padId)
    setActivePad(padId)
    playTone(p.freq, 0.22, 0.09)
    setTimeout(() => { setActivePad(null); setPressPad(null) }, 180)

    const expected = seq.current[inputIdx.current]
    if (padId !== expected) { gameOver(padId); return }
    inputIdx.current += 1
    if (inputIdx.current >= seq.current.length) {
      setLevel((l) => l + 1)
      setScore((s) => s + seq.current.length * 10)
      setStreak((k) => k + 1)
      sfx.chirp()
      setPhase('showing')
      const run = runId.current
      setTimeout(() => { if (run === runId.current) startRound(level + 1) }, 500)
    }
  }

  useEffect(() => () => { runId.current += 1 }, [])

  const extraStats = (
    <>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Streak</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-orange-300">{streak}</span>
      </div>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Sequence</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-cyan-300">{seq.current.length}</span>
      </div>
    </>
  )

  // Pads can only change between two games.
  const modeSwitch = (
    <div className="flex gap-2" role="group" aria-label="Pads">
      {['easy', 'hard'].map((m) => (
        <Button key={m} variant={mode === m ? 'tonal' : 'secondary'} aria-pressed={mode === m} className="!min-h-[44px] !px-5" onClick={() => setMode(m)}>
          {m === 'easy' ? '4 pads' : '6 pads'}
        </Button>
      ))}
    </div>
  )

  const overlay = status === 'ready' ? (
    <GameOverlay won title="Simon says" text="Watch the pads, then repeat them. Every round adds one." action="Start" onAction={start}>{modeSwitch}</GameOverlay>
  ) : status === 'over' && !wrongPad ? ( // first the wrong pad lights up
    <GameOverlay title="Wrong pad" stats={[['Sequence', seq.current.length], ['Longest ever', Math.max(best, seq.current.length - 1)]]} action="Try again" onAction={start}>{modeSwitch}</GameOverlay>
  ) : null

  return (
    <GameShell
      title="Simon"
      category="Reflex"
      score={score}
      ownEndScreen
      level={level}
      status={phase === 'showing' ? 'playing' : status === 'ready' ? 'ready' : status}
      extraStats={extraStats}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      onRestart={start}
      onModeRestart={backToReady}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[{ key: 'Tap', label: 'Press pad' }]}
      overlay={overlay}
    >
      <div data-board className="simon" data-pads={pads.length} data-phase={phase}>
        {pads.map((p) => (
          <Button
            key={p.id}
            variant="bare"
            onPointerDown={(e) => { e.preventDefault(); onPadTap(p.id) }}
            aria-label={`pad ${p.id}`}
            className="simon-pad"
            style={{ '--pad': p.hex, '--lit': p.glow }}
            data-lit={activePad === p.id || undefined}
            data-pressed={pressPad === p.id || undefined}
            data-wrong={wrongPad === p.id || undefined}
          />
        ))}
        <div className="simon-hub" role="status">
          <span>{phase === 'showing' ? 'Watch' : phase === 'input' ? 'Your turn' : 'Simon'}</span>
        </div>
      </div>
    </GameShell>
  )
}

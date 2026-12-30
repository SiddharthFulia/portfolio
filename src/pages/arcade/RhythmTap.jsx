// /arcade/rhythm-tap — Rhythm Tap.
//
// 4-lane rhythm game (D F J K on keyboard, or four big buttons on touch).
// Notes fall from the top and must be tapped when they cross the hit
// line near the bottom.
//
// Timing windows (± ms from perfect hit):
//   • perfect  : 40ms  → 300 pts + combo builds
//   • great    : 80ms  → 200 pts + combo builds
//   • good     : 140ms → 100 pts, combo builds
//   • miss     : outside window → 0 pts, combo resets
//
// Three built-in tracks:
//   • Neon Pulse   — 100 BPM, mostly on-beat quarter notes with occasional
//                    double-taps. Easy warmup.
//   • Rush Hour    — 132 BPM, syncopated eighths, some short chords (two
//                    lanes at once). Medium.
//   • Storm Front  — 156 BPM, dense pattern with fast alt-lane triplets.
//                    Hard.
//
// Music is synthesised via AudioContext — a kick + snare pattern on the
// downbeats and a melody note per note-event. No external audio assets.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import Stars from '../../components/arcade/Stars'
import { Button } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import './rhythm-tap.css'

const BEST_KEY = 'sid-arcade-rhythm-best'

const RULES = [
  { heading: 'Goal', body: 'Tap each falling note when it crosses the hit line at the bottom of the lane. Score is per-note based on how close you were to the perfect moment.' },
  { heading: 'Controls', body: 'Keyboard: D F J K L for the lanes, left to right (3, 4 or 5 of them depending on difficulty).\nTouch: the big lane buttons at the bottom. Down-press registers immediately (no click delay). Chord notes require tapping two lanes at the same instant.' },
  { heading: 'Timing windows', body: 'Easy / Medium / Hard:\nPerfect (±46 / 40 / 23 ms) → 300 pts.\nGreat (±91 / 80 / 46 ms) → 200 pts.\nGood (±160 / 140 / 80 ms) → 100 pts.\nEach of them builds the combo. A miss pays nothing and resets it to 0.' },
  { heading: 'Tracks', body: 'Neon Pulse — 100 BPM, mostly on-beat quarter notes. Easy warmup.\nRush Hour — 132 BPM, syncopated eighths, occasional chords. Medium.\nStorm Front — 156 BPM, dense sixteenths and fast lane changes. Hard.\nThese are the Medium tempos. Easy plays them at 80%, Hard at 130%.' },
  { heading: 'Music', body: 'Every track is synthesised in real time via AudioContext — no external audio files. A kick + snare drum pattern on the downbeat plus a per-note melody tone tuned to the pentatonic scale.' },
  { heading: 'Combo bonus', body: 'Every 10 hits in a row on Easy (20 on Medium, 30 on Hard) raises the score multiplier, up to ×4. A single miss drops it back to ×1.' },
  { heading: 'Difficulty', body: 'Easy = slow BPM, 3 lanes, wide ±160 ms hit window, multiplier rises every 10 hits. Hard = fast BPM, 5 lanes, tight ±80 ms window, multiplier rises every 30 hits. Custom exposes BPM multiplier, lane count, hit tolerance, and combo bonus threshold.' },
]

const DIFFICULTIES = {
  Easy:   { bpmMult: 0.8, laneCount: 3, hitTolerance: 160, comboBonus: 10 },
  Medium: { bpmMult: 1.0, laneCount: 4, hitTolerance: 140, comboBonus: 20 },
  Hard:   { bpmMult: 1.3, laneCount: 5, hitTolerance: 80,  comboBonus: 30 },
}

const CUSTOM_SCHEMA = {
  bpmMult:      { label: 'BPM multiplier',   min: 0.5, max: 2.0, step: 0.05, default: 1.0 },
  laneCount:    { label: 'Lane count',       min: 3,   max: 5,   step: 1,   default: 4 },
  hitTolerance: { label: 'Hit tolerance (ms)', min: 40, max: 200, step: 10, default: 140 },
  comboBonus:   { label: 'Combo bonus threshold', min: 5, max: 50, step: 5, default: 20 },
}

const LANE_KEYS = ['d', 'f', 'j', 'k', 'l']
const LANE_LABELS = ['D', 'F', 'J', 'K', 'L']
const LANE_HUES = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7']
const LANE_GLOWS = ['#fda4af', '#fde68a', '#86efac', '#93c5fd', '#d8b4fe']
const NOTE_TRAVEL_MS = 1400   // ms from spawn (top) to hit line (bottom)

// Judgement windows in ms
const WIN_PERFECT = 40
const WIN_GREAT   = 80
const WIN_GOOD    = 140
const MISS_MARGIN = 40    // this far past the GOOD window = miss auto-registered

// Track builder — creates a note list from a beat pattern.
// Pattern strings use one char per subdivision:
//   .        rest
//   0/1/2/3  hit on lane N
//   AB       chord: hit lanes A and B simultaneously (any two digits joined)
// Each string is interpreted at `subdiv` ms per step.
const PENTATONIC = [0, 3, 5, 7, 10, 12, 15, 12, 10, 7, 5, 3] // semitones above the root
const buildTrack = (rows, subdiv, melodyRoot = 220) => {
  const notes = []
  let t = 2000  // 2s intro
  const patternChars = rows.join('').split('')
  patternChars.forEach((ch, i) => {
    if (ch === '.') { t += subdiv; return } // rests take time too
    if (/[0-3]/.test(ch)) {
      notes.push({ lane: Number(ch), t, melody: melodyRoot * Math.pow(2, PENTATONIC[i % 12] / 12) })
    } else if (ch === '*') {
      // Chord — random two lanes on the same beat
      const a = Math.floor(Math.random() * 4)
      let b = Math.floor(Math.random() * 4); if (b === a) b = (a + 1) % 4
      notes.push({ lane: a, t, melody: melodyRoot })
      notes.push({ lane: b, t, melody: melodyRoot * 1.5 })
    }
    t += subdiv
  })
  return { notes, duration: t + 2000 }
}

// Three hand-crafted tracks.
const TRACKS = [
  {
    id: 'neon',
    name: 'Neon Pulse',
    bpm: 100,
    difficulty: 1,
    ...buildTrack([
      '0.1.2.3.', '0.2.1.3.',
      '01.23.01', '..2.3.1.',
      '3.2.1.0.', '.0.1.2.3',
      '0.1.2.3.', '..*...*.',
    ], 150, 196),
  },
  {
    id: 'rush',
    name: 'Rush Hour',
    bpm: 132,
    difficulty: 2,
    ...buildTrack([
      '0.2.1.3.', '01.23.01',
      '0123.201', '.10.32.1',
      '2.0.1.3.', '*..*..*.',
      '0.1.2.3.', '3210.123',
      '01.10.23', '.0.1.2.3',
    ], 60000 / 132 / 4, 261),
  },
  {
    id: 'storm',
    name: 'Storm Front',
    bpm: 156,
    difficulty: 3,
    ...buildTrack([
      '01230123', '32103210',
      '01.02.03', '*.*.*.*.',
      '0.1.2.3.', '01230123',
      '30201202', '*.1.*.3.',
      '01023012', '32.10.32',
      '01230123', '*..*..*.',
    ], 60000 / 156 / 4, 330),
  },
]

// The tracks are written for 4 lanes at their own tempo. This fits one to the
// chosen lane count and BPM multiplier.
const INTRO_MS = 2000
const fitTrack = (track, { bpmMult, laneCount }) => {
  // The drums start with the track, so the first note waits for a whole number
  // of drum bars and every note lands on the beat.
  const bpm = Math.round(track.bpm * bpmMult)
  const bar = 120000 / bpm
  const intro = bar * Math.ceil(1700 / bar)
  const at = (t) => intro + ((t - INTRO_MS) * track.bpm) / bpm
  const taken = new Set()
  const notes = []
  track.notes.forEach((n, i) => {
    let lane = laneCount === 5 && i % 5 === 4 ? 4 : n.lane % laneCount
    if (taken.has(`${n.t}:${lane}`)) lane = (lane + 1) % laneCount // keep chords on two lanes
    taken.add(`${n.t}:${lane}`)
    notes.push({ ...n, lane, t: at(n.t) })
  })
  return { ...track, bpm, notes, duration: at(track.duration) }
}

// A note object at runtime: { id, lane, t, hit, judge, melody }
export default function RhythmTap() {
  const sfx = useMemo(() => getSfx(), [])
  const [soundOn, setSoundOn] = useState(true)
  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const [trackIdx, setTrackIdx] = useState(0)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('rhythm-tap'))
  const [customValues, setCustomValues] = useState(() => savedCustom('rhythm-tap', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])
  const LANES = cfg.laneCount
  const track = useMemo(
    () => fitTrack(TRACKS[trackIdx], { bpmMult: cfg.bpmMult, laneCount: cfg.laneCount }),
    [trackIdx, cfg.bpmMult, cfg.laneCount]
  )
  const [status, setStatus] = useState('ready')  // ready | playing | paused | over
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) || 0))
  const [combo, setCombo] = useState(0)
  const [maxCombo, setMaxCombo] = useState(0)
  const [judgeCounts, setJudgeCounts] = useState({ perfect: 0, great: 0, good: 0, miss: 0 })
  const [lastJudge, setLastJudge] = useState(null)  // { kind, at, lane }

  // Live notes on the field
  const [notes, setNotes] = useState([])
  const notesRef = useRef([])
  useEffect(() => { notesRef.current = notes }, [notes])

  const startAt = useRef(0)  // performance.now() when track began
  const pausedAt = useRef(0)
  const rafRef = useRef(0)
  const [, setTick] = useState(0)  // triggers re-render each frame
  const laneFlashUntil = useRef([0, 0, 0, 0, 0])

  // AudioContext for melody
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
  const playMelody = (freq) => {
    if (!soundOn) return
    const ctx = ensureAC(); if (!ctx) return
    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(freq, t0)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14)
    osc.connect(g).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + 0.16)
  }

  // Background beat — kick/snare on beat count. Runs on interval based on BPM.
  const beatTimer = useRef(null)
  useEffect(() => {
    if (status !== 'playing') { if (beatTimer.current) clearInterval(beatTimer.current); return }
    const stepMs = 60_000 / track.bpm / 2 // eighth note
    // The first tick comes one step from now. Carries on after a pause.
    let beat = (Math.round((performance.now() - startAt.current) / stepMs) + 1) % 8
    beatTimer.current = setInterval(() => {
      const ctx = ensureAC(); if (!ctx || !soundOn) { beat = (beat + 1) % 8; return }
      const t0 = ctx.currentTime
      if (beat % 4 === 0) {
        // kick
        const osc = ctx.createOscillator(); const g = ctx.createGain()
        osc.type = 'sine'; osc.frequency.setValueAtTime(120, t0); osc.frequency.exponentialRampToValueAtTime(40, t0 + 0.15)
        g.gain.setValueAtTime(0.12, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2)
        osc.connect(g).connect(ctx.destination); osc.start(t0); osc.stop(t0 + 0.22)
      } else if (beat % 4 === 2) {
        // snare (noise burst)
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.15), ctx.sampleRate)
        const d = buf.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
        const src = ctx.createBufferSource(); src.buffer = buf
        const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800
        const g = ctx.createGain(); g.gain.setValueAtTime(0.06, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14)
        src.connect(f).connect(g).connect(ctx.destination); src.start(t0); src.stop(t0 + 0.16)
      }
      beat = (beat + 1) % 8
    }, stepMs)
    return () => clearInterval(beatTimer.current)
  }, [status, track, soundOn])

  const start = () => {
    setScore(0); setCombo(0); setMaxCombo(0)
    setJudgeCounts({ perfect: 0, great: 0, good: 0, miss: 0 })
    setLastJudge(null)
    startAt.current = performance.now()
    // Seed live notes as a copy of the track's note list (with unique ids)
    const seeded = track.notes.map((n, i) => ({ ...n, id: i, hit: false, judged: false }))
    setNotes(seeded)
    setStatus('playing')
  }

  const restart = () => start()

  const togglePause = () => {
    if (status === 'playing') { pausedAt.current = performance.now(); setStatus('paused'); return }
    // Resume from the last half-beat, so the drums and the notes stay together.
    const step = 60000 / track.bpm / 2
    const played = pausedAt.current - startAt.current
    startAt.current = performance.now() - Math.floor(played / step) * step
    setStatus('playing')
  }

  // Main render loop — advances tick, evaluates auto-misses for notes
  // that fell past the hit line, and ends the track when done.
  useEffect(() => {
    if (status !== 'playing') return
    const loop = () => {
      setTick((t) => t + 1)
      const now = performance.now() - startAt.current
      // Auto-miss for un-hit notes past their window
      setNotes((prev) => {
        let mutated = false
        const next = prev.map((n) => {
          if (n.judged) return n
          if (now - n.t > cfgRef.current.hitTolerance + MISS_MARGIN) {
            mutated = true
            setJudgeCounts((jc) => ({ ...jc, miss: jc.miss + 1 }))
            setCombo(0)
            setLastJudge({ kind: 'miss', at: performance.now(), lane: n.lane })
            return { ...n, judged: true }
          }
          return n
        })
        return mutated ? next : prev
      })
      // End condition
      if (now > track.duration) {
        setStatus('over')
        setBest((b) => {
          const nb = Math.max(b, score)
          localStorage.setItem(BEST_KEY, String(nb))
          return nb
        })
        return
      }
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [status, track, score])

  // Tap resolver — called when a lane fires. Finds the closest un-judged
  // note in that lane. Compares delta-ms to window thresholds.
  const tapLane = useCallback((lane) => {
    if (status !== 'playing') return
    const now = performance.now() - startAt.current
    laneFlashUntil.current[lane] = performance.now() + 140
    const live = notesRef.current
    let bestNote = null
    let bestDelta = Infinity
    for (const n of live) {
      if (n.judged || n.lane !== lane) continue
      const delta = Math.abs(now - n.t)
      if (delta < bestDelta) { bestDelta = delta; bestNote = n }
    }
    // The hit tolerance is the GOOD window; the tighter ones scale with it.
    const tol = cfgRef.current.hitTolerance
    const k = tol / WIN_GOOD
    if (!bestNote || bestDelta > tol + MISS_MARGIN) {
      // Ghost tap — small penalty (no combo break, no score change)
      sfx.beep({ freq: 220, type: 'sine', dur: 0.04, gain: 0.03 })
      return
    }
    let judge, pts
    if      (bestDelta <= WIN_PERFECT * k) { judge = 'perfect'; pts = 300 }
    else if (bestDelta <= WIN_GREAT * k) { judge = 'great';   pts = 200 }
    else if (bestDelta <= tol) { judge = 'good';    pts = 100 }
    else                                { judge = 'miss';    pts = 0 }
    setNotes((prev) => prev.map((n) => n.id === bestNote.id ? { ...n, judged: true, hit: judge !== 'miss', judgeKind: judge } : n))
    setJudgeCounts((jc) => ({ ...jc, [judge]: jc[judge] + 1 }))
    if (judge === 'miss') { setCombo(0); sfx.hit() }
    else {
      setCombo((c) => { const nc = c + 1; setMaxCombo((mm) => Math.max(mm, nc)); return nc })
      setScore((s) => s + pts * Math.min(4, 1 + Math.floor(combo / cfgRef.current.comboBonus)))
      playMelody(bestNote.melody || 330)
    }
    setLastJudge({ kind: judge, at: performance.now(), lane })
  }, [status, combo, sfx, soundOn])

  // Keyboard input
  useEffect(() => {
    if (status !== 'playing') return
    const down = (e) => {
      const k = e.key.toLowerCase()
      const idx = LANE_KEYS.slice(0, LANES).indexOf(k)
      if (idx >= 0) { e.preventDefault(); tapLane(idx) }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [status, tapLane, LANES])

  const accuracy = (() => {
    const j = judgeCounts
    const total = j.perfect + j.great + j.good + j.miss
    if (!total) return 100
    // Weighted accuracy: perfect=100, great=75, good=40, miss=0
    return Math.round((j.perfect * 100 + j.great * 75 + j.good * 40) / total)
  })()

  const extraStats = (
    <>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Combo</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-orange-300">×{combo}</span>
      </div>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Acc</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-emerald-300">{accuracy}%</span>
      </div>
    </>
  )

  const overlay = status === 'ready' ? (
    <GameOverlay won title="Feel the beat" text={`Hit each note as it crosses the line. ${LANES} lanes: tap them or press ${LANE_LABELS.slice(0, LANES).join(' ')}.`} action={`Play ${track.name}`} onAction={start}>
      <CategoryRail
        small label="Track" cell={180} className="rt-tracks"
        value={trackIdx} onChange={setTrackIdx}
        options={TRACKS.map((t, i) => ({
          key: i,
          wide: i === TRACKS.length - 1,
          label: (
            <span className="block py-2">
              <span className="block font-bold text-ink-1">{t.name}</span>
              <span className="flex items-center justify-center gap-x-2 text-ink-2">{Math.round(t.bpm * cfg.bpmMult)} BPM, {t.notes.length} notes <Stars value={t.difficulty} /></span>
            </span>
          ),
        }))}
      />
    </GameOverlay>
  ) : status === 'over' ? (
    <GameOverlay
      won title="Track complete"
      text={`Perfect ${judgeCounts.perfect}, great ${judgeCounts.great}, good ${judgeCounts.good}, missed ${judgeCounts.miss}`}
      stats={[['Score', score.toLocaleString()], ['Best', best.toLocaleString()], ['Longest combo', `×${maxCombo}`], ['Accuracy', `${accuracy}%`]]}
      action="Pick another track" onAction={() => setStatus('ready')}
    />
  ) : null

  // Where the notes are met, in % of the stage from the top. The lane buttons
  // take what is below it.
  const HIT_AT = 85
  const playT = status === 'playing' ? performance.now() - startAt.current
    : status === 'paused' ? pausedAt.current - startAt.current : 0

  // The middle of a note, in % from the top.
  // At (n.t - NOTE_TRAVEL_MS) it spawns at top (0%),
  // at n.t it is on the line.
  const yPctForNote = (n) => {
    const timeToHit = n.t - playT
    const progress = 1 - (timeToHit / NOTE_TRAVEL_MS)
    return progress * HIT_AT
  }

  const judgeLabel = { perfect: 'Perfect', great: 'Great', good: 'Good', miss: 'Miss' }
  const judged = lastJudge && performance.now() - lastJudge.at < 500 ? lastJudge : null
  const lanes = Array.from({ length: LANES }, (_, i) => i)
  const colours = (i) => ({ '--lane': LANE_HUES[i], '--lit': LANE_GLOWS[i] })
  const pressed = (i) => laneFlashUntil.current[i] > performance.now() || undefined

  return (
    <GameShell
      title="Rhythm Tap"
      category="Reflex"
      score={score}
      best={best}
      levelLabel="Song level"
      level={`${track.difficulty}/${TRACKS.length}`}
      status={status === 'over' ? 'won' : status}
      extraStats={extraStats}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      onPause={status === 'playing' || status === 'paused' ? togglePause : undefined}
      onRestart={restart}
      onModeRestart={() => { setScore(0); setCombo(0); setStatus('ready') }}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: LANE_LABELS.slice(0, LANES).join(' '), label: 'Lane taps' },
        { key: 'Tap',     label: 'A lane when its note arrives' },
        { key: 'Space',   label: 'Pause' },
      ]}
      overlay={overlay}
    >
      <div data-board className="rt" style={{ '--lanes': LANES, '--hit': `${HIT_AT}cqh` }}>
        {lanes.map((i) => <div key={i} className="rt-lane" style={{ ...colours(i), left: `${(i * 100) / LANES}%` }} data-on={pressed(i)}><span className="rt-slot" /></div>)}

        {notes.map((n) => {
          if (n.judged) return null
          const y = yPctForNote(n)
          if (y < -8 || y > 105) return null
          return (
            <div key={n.id} className="rt-note" style={{ ...colours(n.lane), transform: `translate(${n.lane * 100}%, calc(${y.toFixed(2)}cqh - 50%))` }}><span /></div>
          )
        })}

        <p className="rt-track">{track.name}, {track.bpm} BPM</p>

        {judged && judged.kind !== 'miss' && <div key={`b${judged.at}`} className="rt-burst" style={{ ...colours(judged.lane), left: `${((judged.lane + 0.5) * 100) / LANES}%` }} />}
        {judged && (
          <div key={judged.at} className="rt-judge" data-kind={judged.kind}>
            {judgeLabel[judged.kind]}
            {combo > 3 && judged.kind !== 'miss' && <span>×{combo}</span>}
          </div>
        )}

        <div className="rt-keys">
          {lanes.map((i) => (
            <Button
              key={i}
              variant="bare"
              onPointerDown={(e) => { e.preventDefault(); tapLane(i) }}
              style={colours(i)}
              data-on={pressed(i)}
              aria-label={`lane ${i + 1}`}
            >
              <kbd>{LANE_LABELS[i]}</kbd>
            </Button>
          ))}
        </div>
      </div>
    </GameShell>
  )
}

// /arcade/whack — Whack-a-Mole.
//
// A DOM-grid game (no canvas) so mole art can be inline SVG with cute
// two-frame pop-up animation. Difficulty is tuned via two knobs the
// engine bumps per level: mean pop interval (ms between spawns) and
// mole visible duration. The 3x3 grid at easy widens to 5x5 on hard.
//
// Feel targets:
//   • Instant tap response — mole registers on pointerdown, no click delay
//   • Scale-bounce + particle burst on hit
//   • Distinct "pop up" (scale+translate rise) vs "hide" (fade+sink) animation
//   • Combo counter for consecutive hits; misses (empty tap) break combo
//   • Golden mole variant every ~15 spawns → high-value bonus
//   • Screen shake on golden hit (respects reduced motion)
//   • Distinct SFX per event (miss / hit / golden / whiff on empty tap)
//
// Best score persisted to localStorage under 'sid-arcade-whack-best'.

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { pick } from '../../components/arcade/scenery'
import { getSfx } from '../../components/arcade/sfx'
import './whack.css'

const BEST_KEY = 'sid-arcade-whack-best'

const RULES = [
  { heading: 'Goal', body: 'Tap moles the instant they pop up. A round lasts 60 seconds, 90 on Easy and 45 on Hard, and the points you have at the end are your score.' },
  { heading: 'Controls', body: 'Tap or click each mole. Empty taps count as a whiff — they break your combo. On mobile every mole is a full-sized touch target with `touch-action: manipulation` for zero click delay.' },
  { heading: 'Scoring', body: 'Regular mole hit = 100, golden mole hit = 300 (rare), plus 20 for every hit already in your combo.\nTapping an empty hole resets the combo to 0. A mole that gets away costs you nothing.' },
  { heading: 'Difficulty ramp', body: 'Level ticks up every 8 seconds, up to 9. Each level shortens the spawn interval and the visible window. From level 6 onward the grid grows from 3×3 to 5×5.' },
  { heading: 'Feel', body: 'Every hit spawns a flash and shows the points it paid. Golden hits add a subtle screen shake (skipped if prefers-reduced-motion). Empty-tap "whiffs" have their own dry SFX so you know what went wrong.' },
  { heading: 'Difficulty', body: 'Easy = long pop-ups (2 s), slow spawns (1.2 s), 20% golden rate, 90-second timer. Hard = 400 ms pop-ups, spawns every 350 ms, 3% golden rate, 45 s timer. Custom exposes pop duration, spawn frequency, golden rate, and game duration.' },
]

const DIFFICULTIES = {
  Easy:   { popDuration: 2000, popFreq: 1200, goldenRate: 0.20, gameLen: 90 },
  Medium: { popDuration: 1300, popFreq: 900,  goldenRate: 0.07, gameLen: 60 },
  Hard:   { popDuration: 400,  popFreq: 350,  goldenRate: 0.03, gameLen: 45 },
}

const CUSTOM_SCHEMA = {
  popDuration: { label: 'Pop duration (ms)', min: 300, max: 2500, step: 50, default: 1300 },
  popFreq:     { label: 'Pop frequency (ms)', min: 250, max: 1500, step: 25, default: 900 },
  goldenRate:  { label: 'Golden mole rate',  min: 0.0, max: 0.4, step: 0.02, default: 0.07 },
  gameLen:     { label: 'Game length (s)',   min: 20,  max: 180, step: 5,   default: 60 },
}

// Level knobs — each level pushes spawns faster + shortens visible time.
// Values are clamped so hard mode is punishing but not RNG-hostile.
// baseFreq / basePop come from the active difficulty preset.
const levelTuning = (lvl, baseFreq = 900, basePop = 1300) => {
  const spawnEvery = Math.max(200, baseFreq - (lvl - 1) * 65)
  const visibleMs  = Math.max(300, basePop - (lvl - 1) * 90)
  const cellCount  = lvl >= 6 ? 25 : 9
  return { spawnEvery, visibleMs, cellCount }
}

// The colours of the fur, light to dark, and of the inner ear.
const COATS = { plain: ['#b98254', '#8a5630', '#5c3519', '#e8b99a'], golden: ['#ffe58a', '#f7b52c', '#c67a0a', '#fff3c4'] }

// A burrow and who lives in it. The mole is cut off at the front edge of the
// hole, so it comes up from below; it goes back down the same way when it was
// hit or got away, which is why its last looks are remembered.
const Burrow = memo(function Burrow({ i, mole }) {
  const last = useRef(null)
  if (mole) last.current = mole
  const { golden, hit } = last.current ?? {}
  const [light, fur, dark, ear] = COATS[golden ? 'golden' : 'plain']
  return (
    <svg viewBox="0 0 120 120" className="wh-spot" aria-hidden="true">
      <defs>
        <clipPath id={`wh-in-${i}`}><path d="M-10 -40H130V96H104A44 13 0 0 1 16 96H-10Z" /></clipPath>
        <radialGradient id={`wh-fur-${i}`} cx="0.42" cy="0.25" r="0.85"><stop stopColor={light} /><stop offset="0.5" stopColor={fur} /><stop offset="1" stopColor={dark} /></radialGradient>
      </defs>
      <ellipse cx="60" cy="103" rx="58" ry="17" fill="#2f7a35" opacity="0.55" />
      <ellipse cx="60" cy="98" rx="54" ry="18" fill="#7a4a26" />
      <ellipse cx="60" cy="96" rx="51" ry="16" fill="#9c6536" />
      <ellipse cx="60" cy="96" rx="44" ry="13" fill="#1d0f07" />
      <g clipPath={`url(#wh-in-${i})`}>
        <g className="wh-mole" data-up={(mole && !hit) || undefined} data-hit={(mole && hit) || undefined}>
          {[33, 87].map((x) => <g key={x}><circle cx={x} cy="42" r="9" fill={dark} /><circle cx={x} cy="42" r="5" fill={ear} /></g>)}
          <path d="M26 118V66C26 42 42 28 60 28S94 42 94 66V118Z" fill={`url(#wh-fur-${i})`} />
          <ellipse cx="60" cy="100" rx="23" ry="26" fill={ear} opacity="0.75" />
          {hit ? (
            <g stroke="#1b0f08" strokeWidth="3.2" strokeLinecap="round">
              {[46, 74].map((x) => <path key={x} d={`M${x - 5} 48L${x + 5} 58M${x + 5} 48L${x - 5} 58`} />)}
            </g>
          ) : [46, 74].map((x) => <g key={x}><circle cx={x} cy="53" r="7" fill="#fff" /><circle cx={x + (x < 60 ? 1.4 : -1.4)} cy="54" r="4" fill="#1b0f08" /><circle cx={x} cy="51.6" r="1.5" fill="#fff" /></g>)}
          <ellipse cx="60" cy="70" rx="17" ry="12" fill={ear} />
          <path d="M53 75.5h6.4v8a3 3 0 0 1-6.4 0ZM60.6 75.5H67v8a3 3 0 0 1-6.4 0Z" fill="#fff" />
          <ellipse cx="60" cy="64" rx="7.5" ry="5.5" fill="#e8607a" />
          <ellipse cx="58" cy="62.4" rx="2.4" ry="1.4" fill="#fff" opacity="0.7" />
          <path d="M40 71L22 67M40 75L23 77M80 71L98 67M80 75L97 77" stroke="#3a2110" strokeWidth="1.3" strokeLinecap="round" />
          {golden && <path d="M40 31L36 8L49 19L60 3L71 19L84 8L80 31Q60 25 40 31Z" fill="#ffd84a" stroke="#b86e06" strokeWidth="2" strokeLinejoin="round" />}
          {[30, 90].map((x) => <ellipse key={x} cx={x} cy="93" rx="10" ry="7" fill={ear} stroke={dark} strokeWidth="1.5" />)}
        </g>
      </g>
      <path d="M8 104q4-9 7-1q2-11 6 0q3-8 6 2M94 105q3-9 6-1q3-10 6 0q3-7 6 1" fill="none" stroke="#3f9440" strokeWidth="3.4" strokeLinecap="round" />
      {mole?.hit && (
        <>
          <g className="wh-flash" fill={golden ? '#fff3b0' : '#ffe066'}>
            {Array.from({ length: 8 }, (_, k) => <path key={k} d="M60 52L56 14L60 2L64 14Z" transform={`rotate(${k * 45} 60 52)`} />)}
          </g>
          <text className="wh-points" x="60" y="24" textAnchor="middle">+{mole.pts}</text>
        </>
      )}
    </svg>
  )
})

// Mown stripes, tufts and flowers. It never changes.
const FLOWERS = ['#ffffff', '#ffe066', '#ff9ec4', '#c9b6ff']
const Meadow = memo(function Meadow() {
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className="wh-meadow" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${i * 260 - 60} 800L${i * 200 + 120} 0h100L${i * 260 + 70} 800Z`} fill="#fff" opacity="0.06" />)}
      <path d={Array.from({ length: 150 }, (_, i) => `M${(pick(i) * 1200).toFixed(0)} ${(pick(i + 400) * 800).toFixed(0)}q2-11 5 0q3-14 6 0q3-9 5 0`).join('')} fill="none" stroke="#2f7f3a" strokeWidth="2.6" strokeLinecap="round" opacity="0.5" />
      {Array.from({ length: 46 }, (_, i) => {
        const x = pick(i + 900) * 1200, y = pick(i + 700) * 800
        return <g key={i} fill={FLOWERS[i % 4]}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x + Math.cos(a / 57.3) * 4.4} cy={y + Math.sin(a / 57.3) * 4.4} r="3.2" />)}<circle cx={x} cy={y} r="2.6" fill={i % 4 === 1 ? '#c2750c' : '#ffc933'} /></g>
      })}
    </svg>
  )
})

export default function Whack() {
  const sfx = useMemo(() => getSfx(), [])
  const [soundOn, setSoundOn] = useState(true)
  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) || 0))
  const [level, setLevel] = useState(1)
  const [combo, setCombo] = useState(0)
  const [maxCombo, setMaxCombo] = useState(0)
  const [hits, setHits] = useState(0)
  const [misses, setMisses] = useState(0)
  const [status, setStatus] = useState('ready')   // ready | playing | paused | over
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('whack'))
  const [customValues, setCustomValues] = useState(() => savedCustom('whack', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])
  const GAME_LENGTH = cfg.gameLen * 1000
  const [timeLeft, setTimeLeft] = useState(cfg.gameLen * 1000)
  const { cellCount } = levelTuning(level, cfgRef.current?.popFreq ?? 900, cfgRef.current?.popDuration ?? 1300)
  const gridSize = cellCount === 25 ? 5 : 3

  // active[i] describes the mole occupying cell i, or null.
  //   { id, golden, spawnAt, expireAt, hit, hitAt }
  const [active, setActive] = useState(() => Array(25).fill(null))
  const spawnCounter = useRef(0)
  const spawnTimer = useRef(null)
  const tickTimer = useRef(null)
  const startedAt = useRef(0)
  const pausedAccum = useRef(0)
  const pausedAt = useRef(0)
  const [shake, setShake] = useState(0)
  const reduced = useRef(false)

  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  const clearTimers = () => {
    if (spawnTimer.current) clearTimeout(spawnTimer.current)
    if (tickTimer.current)  clearInterval(tickTimer.current)
    spawnTimer.current = null
    tickTimer.current  = null
  }

  const scheduleSpawn = useCallback(() => {
    if (status !== 'playing') return
    const { spawnEvery } = levelTuning(level, cfgRef.current?.popFreq ?? 900, cfgRef.current?.popDuration ?? 1300)
    // Jitter the interval so it doesn't feel metronomic.
    const jittered = spawnEvery * (0.6 + Math.random() * 0.7)
    spawnTimer.current = setTimeout(() => {
      setActive((prev) => {
        // Only spawn into an empty slot within the current grid range.
        const empty = []
        for (let i = 0; i < cellCount; i++) if (!prev[i]) empty.push(i)
        if (!empty.length) return prev
        const idx = empty[Math.floor(Math.random() * empty.length)]
        spawnCounter.current += 1
        const golden = Math.random() < (cfgRef.current?.goldenRate ?? 0.07)
        const { visibleMs } = levelTuning(level, cfgRef.current?.popFreq ?? 900, cfgRef.current?.popDuration ?? 1300)
        const now = performance.now()
        const next = [...prev]
        next[idx] = {
          id: spawnCounter.current,
          golden,
          spawnAt: now,
          expireAt: now + visibleMs * (golden ? 0.65 : 1),
          hit: false,
          hitAt: 0,
        }
        return next
      })
      scheduleSpawn()
    }, jittered)
  }, [status, level, cellCount])

  // Tick — retires expired moles, ends the round.
  useEffect(() => {
    if (status !== 'playing') return
    tickTimer.current = setInterval(() => {
      const now = performance.now()
      const remaining = GAME_LENGTH - (now - startedAt.current - pausedAccum.current)
      setTimeLeft(Math.max(0, remaining))
      if (remaining <= 0) {
        setStatus('over')
        clearTimers()
        setBest((b) => {
          const nb = Math.max(b, score)
          localStorage.setItem(BEST_KEY, String(nb))
          return nb
        })
        sfx.win()
        return
      }
      setActive((prev) => {
        let changed = false
        const next = prev.map((m) => {
          if (!m) return m
          if (m.hit && now - m.hitAt > 260) { changed = true; return null }
          if (!m.hit && now > m.expireAt)   { changed = true; return null }
          return m
        })
        return changed ? next : prev
      })
    }, 60)
    return () => { if (tickTimer.current) clearInterval(tickTimer.current) }
  }, [status, score, sfx])

  // Level escalation
  useEffect(() => {
    if (status !== 'playing') return
    const secs = (GAME_LENGTH - timeLeft) / 1000
    const nextLvl = Math.min(9, 1 + Math.floor(secs / 8))
    if (nextLvl !== level) setLevel(nextLvl)
  }, [timeLeft, level, status])

  useEffect(() => {
    if (status === 'playing') scheduleSpawn()
    // Only the spawner restarts with a new level. Clearing the clock here too
    // stopped the time until the next hit.
    return () => clearTimeout(spawnTimer.current)
  }, [status, scheduleSpawn])

  const start = () => {
    setScore(0); setCombo(0); setMaxCombo(0); setHits(0); setMisses(0)
    setLevel(1); setTimeLeft(GAME_LENGTH)
    setActive(Array(25).fill(null))
    startedAt.current = performance.now()
    pausedAccum.current = 0
    setStatus('playing')
  }

  const togglePause = () => {
    if (status === 'playing') { pausedAt.current = performance.now(); setStatus('paused'); clearTimers() }
    else if (status === 'paused') {
      pausedAccum.current += performance.now() - pausedAt.current
      setStatus('playing')
    }
  }

  const restart = () => { clearTimers(); start() }

  const backToReady = () => {
    clearTimers()
    setScore(0); setCombo(0); setHits(0); setMisses(0); setLevel(1); setTimeLeft(GAME_LENGTH)
    setActive(Array(25).fill(null))
    setStatus('ready')
  }

  const onCellDown = (i, e) => {
    e.preventDefault()
    if (status !== 'playing') return
    const m = active[i]
    if (!m || m.hit) {
      // Empty whiff — break combo.
      setMisses((x) => x + 1)
      setCombo(0)
      sfx.beep({ freq: 180, type: 'sine', dur: 0.06, gain: 0.03 })
      return
    }
    const pts = (m.golden ? 300 : 100) + combo * 20
    setScore((s) => s + pts)
    setHits((h) => h + 1)
    setCombo(combo + 1)
    setMaxCombo((mm) => Math.max(mm, combo + 1))
    if (m.golden) {
      sfx.coin()
      if (!reduced.current) setShake(1)
    } else {
      sfx.pop()
    }
    setActive((prev) => prev.map((x, j) => (j === i ? { ...m, hit: true, pts, hitAt: performance.now() } : x)))
  }

  useEffect(() => {
    if (!shake) return
    const t = setTimeout(() => setShake(0), 220)
    return () => clearTimeout(t)
  }, [shake])

  const accuracy = hits + misses ? Math.round((hits / (hits + misses)) * 100) : 100

  const extraStats = (
    <>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Combo</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-orange-300">×{combo}</span>
      </div>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Time</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-cyan-300">{(timeLeft / 1000).toFixed(1)}s</span>
      </div>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Acc</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-emerald-300">{accuracy}%</span>
      </div>
    </>
  )

  const overlay = status === 'ready' ? (
    <GameOverlay won title="Whack them all" text="Hit the moles as they pop up. Golden ones pay triple, a miss ends your combo." action={`Start (${cfg.gameLen} s)`} onAction={start} />
  ) : status === 'over' ? (
    <GameOverlay title="Time is up" stats={[['Score', score.toLocaleString()], ['Best', best.toLocaleString()], ['Longest combo', `×${maxCombo}`], ['Accuracy', `${accuracy}%`]]} action="Play again" onAction={restart} />
  ) : null

  const shakeStyle = shake && !reduced.current
    ? { transform: `translate3d(${(Math.random()-0.5)*8}px,${(Math.random()-0.5)*8}px,0)` }
    : undefined

  return (
    <GameShell
      title="Whack-a-Mole"
      category="Reflex"
      score={score}
      best={best}
      level={level}
      status={status === 'ready' ? 'ready' : status === 'over' ? 'over' : status}
      extraStats={extraStats}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      onPause={togglePause}
      onRestart={restart}
      onModeRestart={backToReady}
      pauseKey="P"
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[{ key: 'Tap', label: 'Whack mole' }, { key: 'P', label: 'Pause' }]}
      overlay={overlay}
    >
      <div className="wh-field" style={shakeStyle}>
        <Meadow />
        <div className="wh-grid" style={{ '--n': gridSize }}>
          {Array.from({ length: cellCount }, (_, i) => (
            <button key={i} type="button" className="wh-cell" onPointerDown={(e) => onCellDown(i, e)} aria-label={`hole ${i + 1}`}>
              <Burrow i={i} mole={active[i]} />
            </button>
          ))}
        </div>
      </div>
    </GameShell>
  )
}

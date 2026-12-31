// useStepEngine — universal play/pause/step animation driver.
//
// Sibling agents drive their visualisers off a `frames` array. This
// hook owns the "which frame is on-screen right now" state, plus
// play/pause/step semantics + a speed multiplier.
//
// Usage:
//   const frames = useMemo(() => planKnapsack(items, cap), [items, cap])
//   const { i, playing, play, pause, step, reset, speed, setSpeed }
//     = useStepEngine({ frameCount: frames.length, onFrame: setIdx })
//   const current = frames[i]
//
// Returned methods:
//   play()      — start (idempotent)
//   pause()     — stop advancing
//   step(dir=+1)— jump one frame in dir (also usable as onStep from StepControls)
//   reset()     — back to frame 0
//   goTo(n)     — jump to frame n, which may be one added in the same update
//   setSpeed(n) — 0.25 .. 4
//   atEnd       — true on the last frame
//   controls    — everything <StepControls> needs: <StepControls {...engine.controls} />
//
// Notes:
//   * On play, tick period = 500ms / speed. speed=1 → one frame every
//     500ms; speed=4 → 125ms; speed=0.25 → 2s.
//   * Auto-pauses when we reach the last frame.
//   * `onFrame` fires on every mutation of i, useful when the caller
//     wants to mirror the index into some other state (rarely needed).
//   * `frames`: pass the list itself and a new one plays by itself, so an
//     operation or a changed input shows its effect without a press on Play.
//   * A page plays once when it opens. `demo` is the operation to open with,
//     for pages that start with nothing to play.
//   * With reduced motion nothing plays by itself.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { still } from '../redesign/motion'

// How long each step stays: long enough to read its sentence, as on the problem pages, but a
// long list is through after a minute and a half. Lists that run side by side keep the same
// step: `beside` is the length of the longest.
const WHOLE = 90000
function paceOf(frames, beside) {
  if (beside || !frames?.some((f) => f?.msg)) { const one = Math.max(450, Math.min(beside ? 2600 : 1700, WHOLE / (beside || frames?.length || 1))); return () => one }
  const waits = frames.map((f) => 600 + 28 * (f?.msg?.length ?? 0)), less = Math.min(1, WHOLE / waits.reduce((a, b) => a + b, 0))
  return (i) => Math.max(450, waits[i] * less)
}

export default function useStepEngine({ frames, frameCount = frames?.length ?? 0, beside, demo, onFrame, initialSpeed = 1 } = {}) {
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(initialSpeed)
  const iRef = useRef(0)
  const rafRef = useRef(0)
  const lastTickRef = useRef(0)

  useEffect(() => { iRef.current = i; onFrame?.(i) }, [i, onFrame])

  // Clamp on frame count change.
  useEffect(() => {
    if (frameCount === 0) { setI(0); iRef.current = 0; return }
    if (iRef.current >= frameCount) { setI(frameCount - 1); iRef.current = frameCount - 1 }
  }, [frameCount])

  const pace = useMemo(() => paceOf(frames, beside), [frames, beside])
  // Play loop — rAF-based so it stays in sync with the display and pauses
  // when the tab is backgrounded.
  useEffect(() => {
    if (!playing) return
    if (frameCount === 0) { setPlaying(false); return }
    lastTickRef.current = performance.now()
    const tick = (now) => {
      if (now - lastTickRef.current >= pace(iRef.current) / Math.max(0.1, speed)) {
        lastTickRef.current = now
        const next = iRef.current + 1
        if (next >= frameCount) {
          setI(frameCount - 1)
          setPlaying(false)
          return
        }
        setI(next)
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [playing, speed, frameCount, pace])

  const latest = useRef({})
  const untouched = useRef(true)
  const soon = useRef(0) // a new list that is about to play
  const taken = useCallback(() => { untouched.current = false; clearTimeout(soon.current) }, [])
  const wanted = useRef(false) // Play was pressed before there were steps
  const began = useRef(-1e9) // when it last started by itself
  const play  = useCallback(() => {
    taken()
    if (frameCount < 2 && latest.current.demo) { wanted.current = true; latest.current.demo(); return }
    if (frameCount === 0) return
    if (iRef.current >= frameCount - 1) { setI(0); iRef.current = 0 }
    setPlaying(true)
  }, [frameCount, taken])
  const pause = useCallback(() => { taken(); setPlaying(false) }, [taken])
  const step  = useCallback((dir = 1) => {
    taken()
    setPlaying(false)
    setI((v) => {
      const nxt = Math.max(0, Math.min(frameCount - 1, v + dir))
      return nxt
    })
  }, [frameCount, taken])
  const reset = useCallback(() => { setPlaying(false); setI(0); iRef.current = 0 }, [])
  const goTo  = useCallback((n) => {
    const nxt = Math.max(0, n)
    taken()
    setPlaying(false); setI(nxt); iRef.current = nxt
  }, [taken])

  latest.current = { play, demo, count: frameCount }
  // On opening: the demo, or what is there. Whoever touches the page first wins.
  useEffect(() => {
    if (still()) return undefined
    const touched = () => { untouched.current = false }
    window.addEventListener('pointerdown', touched, { once: true })
    window.addEventListener('keydown', touched, { once: true })
    const t = setTimeout(() => {
      if (!untouched.current) return
      const { demo, count, play } = latest.current
      if (demo) demo()
      else if (count > 1) { play(); began.current = performance.now() }
    }, 900)
    return () => {
      clearTimeout(t)
      window.removeEventListener('pointerdown', touched)
      window.removeEventListener('keydown', touched)
    }
  }, [])
  // A new list of frames plays from its start. The short wait keeps a slider
  // that is still moving from starting it over and over.
  const seen = useRef(frames)
  useEffect(() => {
    if (seen.current === frames) return undefined
    const added = iRef.current >= (seen.current?.length ?? Infinity) // goTo went to a step that has just been added
    seen.current = frames
    const go = wanted.current || !still()
    wanted.current = false
    if (!go || added || latest.current.count < 2) return undefined
    soon.current = setTimeout(() => { setI(0); iRef.current = 0; setPlaying(true); began.current = performance.now() }, 220)
    return () => clearTimeout(soon.current)
  }, [frames])

  const atEnd = i >= frameCount - 1
  const says = useMemo(() => frames?.map((f) => f?.msg), [frames])
  // Spread these on <StepControls>. Buttons with nothing to step through are off.
  const controls = {
    // who aims at Play while it starts by itself does not want to stop it
    playing, onPlay: play, onPause: () => { if (performance.now() - began.current > 500) pause() }, onStep: step, onReset: () => { taken(); reset() }, speed, onSpeed: setSpeed,
    canPlay: frameCount > 1 || Boolean(demo), canStepBack: i > 0, canStepNext: !atEnd,
    step: i, steps: frameCount, onSeek: goTo, says,
  }
  return { i, playing, atEnd, play, pause, step, reset, goTo, speed, setSpeed, controls }
}

// StepControls props that drive several engines side by side. Play leaves
// an engine that has finished alone, and restarts them once all have.
export function linkEngines(...engines) {
  return {
    playing: engines.some(e => e.playing),
    onPlay: () => {
      const open = engines.filter(e => !e.atEnd)
      ;(open.length ? open : engines).forEach(e => e.play())
    },
    onPause: () => engines.forEach(e => e.controls.onPause()),
    onStep:  (dir) => engines.forEach(e => e.step(dir)),
    onReset: () => engines.forEach(e => e.controls.onReset()),
    speed: engines[0].speed,
    onSpeed: (v) => engines.forEach(e => e.setSpeed(v)),
    canPlay: engines.some(e => e.controls.canPlay),
    canStepBack: engines.some(e => e.controls.canStepBack),
    canStepNext: engines.some(e => e.controls.canStepNext),
    step: Math.max(...engines.map(e => e.i)),
    steps: Math.max(...engines.map(e => e.controls.steps)),
    onSeek: (n) => engines.forEach(e => e.goTo(Math.min(n, e.controls.steps - 1))),
  }
}

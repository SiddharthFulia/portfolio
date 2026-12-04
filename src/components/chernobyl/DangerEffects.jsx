// DangerEffects — alarm layer for the control room.
//
//   ChernobylFx    — one-time keyframes (<style>), all gated behind
//                    prefers-reduced-motion media queries
//   DangerOverlay  — red vignette around the viewport while the sim is
//                    past a danger threshold (token rose, pointer-safe)
//   AlarmLamp      — blinking annunciator lamp + label
//   useGeiger      — OFF-by-default Geiger-counter clicks, WebAudio-
//                    synthesised at runtime (no media files), rate driven
//                    by reactor power
import { useEffect, useRef } from 'react'

export function ChernobylFx() {
  return (
    <style>{`
      @media (prefers-reduced-motion: no-preference) {
        @keyframes chx-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.2; } }
        @keyframes chx-vignette { 0%, 100% { opacity: 0.7; } 50% { opacity: 1; } }
        @keyframes chx-shake {
          0% { transform: translate(0, 0); }
          25% { transform: translate(1.4px, -1px); }
          50% { transform: translate(-1px, 1.2px); }
          75% { transform: translate(1px, 1.4px); }
          100% { transform: translate(0, 0); }
        }
        .chx-lamp-on { animation: chx-blink 1s steps(2, end) infinite; }
        .chx-vignette { animation: chx-vignette 1.6s ease-in-out infinite; }
        .chx-shake { animation: chx-shake 0.28s linear infinite; }
      }
    `}</style>
  )
}

export function DangerOverlay({ level = 0 }) {
  if (!level) return null
  return (
    <div
      aria-hidden
      className='chx-vignette pointer-events-none fixed inset-0 z-[70]'
      style={{
        boxShadow: level >= 2
          ? 'inset 0 0 180px 30px color-mix(in srgb, var(--rose) 50%, transparent)'
          : 'inset 0 0 140px 10px color-mix(in srgb, var(--rose) 28%, transparent)',
      }}
    />
  )
}

export function AlarmLamp({ level = 0 }) {
  const on = level > 0
  return (
    <span className='inline-flex items-center gap-2' role='status' aria-live='polite'>
      <span
        aria-hidden
        className={`inline-block w-3 h-3 rounded-full border border-line-strong ${on ? 'chx-lamp-on' : ''}`}
        style={{
          background: on ? 'var(--rose)' : 'var(--surface-2)',
          boxShadow: on ? '0 0 12px color-mix(in srgb, var(--rose) 80%, transparent)' : 'none',
        }}
      />
      <span className={`text-[10px] font-mono tracking-[0.18em] uppercase ${on ? 'text-rose-brand' : 'text-ink-3'}`}>
        {level >= 2 ? 'Alarm · critical' : on ? 'Alarm' : 'Nominal'}
      </span>
    </span>
  )
}

// Geiger clicks: Poisson-spaced square-wave ticks, rate ∝ intensity (0..1).
// Synthesised live — no audio assets are created or shipped.
export function useGeiger(enabled, intensity) {
  const intRef = useRef(intensity)
  intRef.current = Math.max(0, Math.min(1, intensity || 0))

  useEffect(() => {
    if (!enabled) return undefined
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return undefined
    const ctx = new AC()
    const master = ctx.createGain()
    master.gain.value = 0.4
    master.connect(ctx.destination)
    let alive = true
    let timer = 0

    const click = () => {
      try {
        const t = ctx.currentTime
        const osc = ctx.createOscillator()
        osc.type = 'square'
        osc.frequency.value = 1700 + Math.random() * 1100
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.5, t)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012)
        osc.connect(g)
        g.connect(master)
        osc.start(t)
        osc.stop(t + 0.016)
      } catch { /* context torn down mid-click */ }
    }

    const loop = () => {
      if (!alive) return
      click()
      const rate = 2.5 + 55 * intRef.current // clicks per second
      const gap = Math.max(7, (-Math.log(1 - Math.random()) / rate) * 1000)
      timer = setTimeout(loop, gap)
    }
    loop()

    return () => {
      alive = false
      clearTimeout(timer)
      try { master.disconnect() } catch { /* already closed */ }
      ctx.close().catch(() => {})
    }
  }, [enabled])
}

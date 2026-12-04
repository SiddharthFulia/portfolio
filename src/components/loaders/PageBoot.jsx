// PageBoot — full-screen Suspense fallback used by App.jsx while lazy
// pages are code-split-fetched. A ThinkingOrb in the `working` state with
// a rotating quip below it so a slow boot still feels intentional.
//
// DELAYED-FALLBACK: for the first 300ms it renders only a blank bg-bg
// shim (no orb, no quip). Warm-cache navigations resolve the chunk well
// inside that window, so fast loads never flash a loader; only genuinely
// slow boots (cold cache, slow network) surface the boot UI.
//
// `working` = generic busy — the right orb for "landing something" before
// we know which page we're actually mounting.

import { useEffect, useState } from 'react'
import { ThinkingOrb } from 'thinking-orbs'

const QUIPS = [
  'Compiling the universe…',
  'Aligning the qubits…',
  'Booting reactor…',
  'Warming the pixels…',
  'Threading the light…',
  'Sampling |ψ|²…',
  'Rendering the manifold…',
  'Untangling the graph…',
]

export default function PageBoot({ variant, delay = 300 }) {
  const [i, setI] = useState(() => Math.floor(Math.random() * QUIPS.length))
  const [show, setShow] = useState(delay <= 0)
  useEffect(() => {
    if (delay <= 0) return
    const t = setTimeout(() => setShow(true), delay)
    return () => clearTimeout(t)
  }, [delay])
  useEffect(() => {
    if (!show) return
    const t = setInterval(() => setI(v => (v + 1) % QUIPS.length), 2200)
    return () => clearInterval(t)
  }, [show])
  // `variant` is accepted for backwards compat with any callers but is
  // no longer used — the orb picks its own state per boot semantics.
  void variant
  // Blank page-coloured shim while we wait out the delay — keeps the
  // layout stable (footer doesn't jump up) without flashing a loader.
  if (!show) return <div className='min-h-screen w-full bg-bg' aria-hidden />
  return (
    <div className='min-h-screen w-full flex items-center justify-center bg-bg'>
      <div className='flex flex-col items-center gap-4'>
        <ThinkingOrb state='working' size={64} theme='auto' />
        <div className='eyebrow'>
          {QUIPS[i]}
        </div>
      </div>
    </div>
  )
}

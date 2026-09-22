// PageBoot — full-screen Suspense fallback used by App.jsx while lazy
// pages are code-split-fetched. A ThinkingOrb in the `working` state with
// a rotating quip below it so a slow boot still feels intentional.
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

export default function PageBoot({ variant }) {
  const [i, setI] = useState(() => Math.floor(Math.random() * QUIPS.length))
  useEffect(() => {
    const t = setInterval(() => setI(v => (v + 1) % QUIPS.length), 2200)
    return () => clearInterval(t)
  }, [])
  // `variant` is accepted for backwards compat with any callers but is
  // no longer used — the orb picks its own state per boot semantics.
  void variant
  return (
    <div className='min-h-screen w-full flex items-center justify-center bg-surface-base'>
      <div className='flex flex-col items-center gap-4'>
        <ThinkingOrb state='working' size={64} theme='auto' />
        <div className='eyebrow-mono text-fg-muted tracking-widest'>
          {QUIPS[i]}
        </div>
      </div>
    </div>
  )
}

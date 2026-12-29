// ThinkOrb — thin wrapper around thinking-orbs' <ThinkingOrb />.
//
// The nine states each carry semantic meaning about what the agent is doing
// — searching (retrieval), solving (reasoning), composing (drafting),
// listening (voice), connecting (handshakes), weaving (merging), shaping
// (transforming), breathing (idle) and working (generic busy). Pick the
// one whose verb matches your loading location.
//
// Sizes are 64 (chat-avatar scale) and 20 (inline-text scale). Not a scale
// factor — each is a separately-tuned design.
//
// Theme resolves via `auto`: the orbs read the `data-theme` attribute or
// prefers-color-scheme. The portfolio's dark bg (#0a0a0e) resolves to
// light ink automatically.
//
// One shared clock across all instances — a row stays in phase. Cheap:
// plain 2D canvas, DPR capped at 2, pauses when offscreen (via
// IntersectionObserver) or when the tab is hidden.

import { ThinkingOrb } from 'thinking-orbs'

/**
 * Loader with a labeled thinking orb.
 *
 * @param {object} p
 * @param {'working'|'searching'|'solving'|'listening'|'connecting'|'weaving'|'composing'|'breathing'|'shaping'} p.state
 * @param {64|20} [p.size=64]
 * @param {string} [p.label]           optional text under the orb
 */
export default function ThinkOrb({ state = 'working', size = 64, label }) {
  return (
    <div className='flex flex-col items-center justify-center text-center'>
      <ThinkingOrb state={state} size={size} theme='auto' />
      {label && (
        <div className='font-bold text-ink-2 text-[11px] tracking-wide mt-2 leading-tight max-w-[18rem]'>
          {label}
        </div>
      )}
    </div>
  )
}

/**
 * Inline (size=20) variant — for use next to text inside buttons, table
 * rows, status pills etc.
 */
export function InlineThinkOrb({ state = 'working' }) {
  return (
    <span className='inline-flex items-center gap-1.5 align-middle'>
      <ThinkingOrb state={state} size={20} theme='auto' />
    </span>
  )
}

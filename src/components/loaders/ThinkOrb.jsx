// InlineThinkOrb — thin wrapper around thinking-orbs' <ThinkingOrb />.
//
// The nine states each carry semantic meaning about what the agent is doing
// — searching (retrieval), solving (reasoning), composing (drafting),
// listening (voice), connecting (handshakes), weaving (merging), shaping
// (transforming), breathing (idle) and working (generic busy). Pick the
// one whose verb matches your loading location.
//
// The size is 20 (inline-text scale): a separately-tuned design, not a scale
// factor.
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
 * For use next to text inside buttons, table rows, status pills etc.
 *
 * @param {object} p
 * @param {'working'|'searching'|'solving'|'listening'|'connecting'|'weaving'|'composing'|'breathing'|'shaping'} p.state
 */
export function InlineThinkOrb({ state = 'working' }) {
  return (
    <span className='inline-flex items-center gap-1.5 align-middle'>
      <ThinkingOrb state={state} size={20} theme='auto' />
    </span>
  )
}

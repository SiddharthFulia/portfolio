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
 * @param {string} [p.sublabel]        smaller helper text under the label
 * @param {number} [p.speed]           multiplier on the preset's baked speed
 * @param {'auto'|'dark'|'light'} [p.theme='auto']
 * @param {boolean} [p.inline=false]   render orb + label as a row instead of a column
 * @param {string} [p.className]
 * @param {string} [p['aria-label']]   accessible label override
 */
export default function ThinkOrb({
  state = 'working',
  size = 64,
  label,
  sublabel,
  speed,
  theme = 'auto',
  inline = false,
  className = '',
  'aria-label': ariaLabel,
}) {
  const orb = (
    <ThinkingOrb
      state={state}
      size={size}
      theme={theme}
      {...(speed != null ? { speed } : {})}
      {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
    />
  )

  if (inline) {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        {orb}
        {label && (
          <span className='font-bold text-fg-muted text-xs leading-none'>
            {label}
          </span>
        )}
      </span>
    )
  }

  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      {orb}
      {label && (
        <div className='font-bold text-fg-muted text-[11px] tracking-wide mt-2 leading-tight max-w-[18rem]'>
          {label}
        </div>
      )}
      {sublabel && (
        <div className='text-[10px] text-fg-muted/70 mt-1 leading-tight max-w-[18rem]'>
          {sublabel}
        </div>
      )}
    </div>
  )
}

/**
 * Inline (size=20) variant — for use next to text inside buttons, table
 * rows, status pills etc.
 */
export function InlineThinkOrb({
  state = 'working',
  label,
  speed,
  theme = 'auto',
  className = '',
  'aria-label': ariaLabel,
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 align-middle ${className}`}>
      <ThinkingOrb
        state={state}
        size={20}
        theme={theme}
        {...(speed != null ? { speed } : {})}
        {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
      />
      {label && (
        <span className='font-bold text-fg-muted text-xs leading-none'>
          {label}
        </span>
      )}
    </span>
  )
}

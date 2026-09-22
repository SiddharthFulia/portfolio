// LuxeLoader — branded per-page loader, refactored to render a
// `thinking-orbs` ThinkingOrb instead of the old hand-rolled SVGs.
//
// The public API is unchanged — the same `variant`, `size`, `label` and
// `className` props every call site passes. Under the hood each variant
// picks the ThinkingOrb `state` whose semantics match:
//
//   physics · solving   (reasoning / computing)
//   reactor · working   (generic busy — warming)
//   orbital · searching (sampling / retrieval)
//   road    · working   (planning a route)
//   qr      · shaping   (transforming into QR)
//   tattoo  · solving   (analysing style)
//   cosmos  · searching (fetching from remote APIs)
//   city    · connecting (graph/edges lighting up)
//   osint   · searching (radar sweep = retrieval)
//   generic · working   (default busy)
//
// Sizes map to the two tuned orb designs — `sm` → 20 (inline text scale),
// `md`/`lg`/`xl` → 64 (avatar scale). The orb pauses when offscreen and
// respects `prefers-reduced-motion` on its own, so we no longer need the
// ShimmerBar fallback here.

import { ThinkingOrb } from 'thinking-orbs'

// variant → orb state
const STATE_FOR_VARIANT = {
  physics: 'solving',
  reactor: 'working',
  orbital: 'searching',
  road:    'working',
  qr:      'shaping',
  tattoo:  'solving',
  cosmos:  'searching',
  city:    'connecting',
  osint:   'searching',
  generic: 'working',
}

// sm renders the 20-px inline design; everything else renders the 64-px
// avatar design. The old sizes were pixel-driven (40/80/140/320) but the
// orb has only two tuned presets — bumping large loaders to 64 keeps them
// visually anchored without over-scaling and losing the tuning.
const ORB_SIZE_FOR_SIZE = {
  sm: 20,
  md: 64,
  lg: 64,
  xl: 64,
}

export default function LuxeLoader({
  variant = 'generic',
  size    = 'md',
  label   = '',
  className = '',
}) {
  const state   = STATE_FOR_VARIANT[variant] || 'working'
  const orbSize = ORB_SIZE_FOR_SIZE[size]   || 64
  const isHero  = size === 'xl'
  const isSmall = size === 'sm'

  const body = (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      <ThinkingOrb state={state} size={orbSize} theme='auto' />
      {label && (
        <div className={`${isSmall ? 'text-[10px]' : 'text-[11px]'} text-fg-muted mt-2 leading-tight max-w-[16rem]`}>
          {label}
        </div>
      )}
    </div>
  )

  if (isHero) {
    return (
      <div className='min-h-screen w-full flex items-center justify-center bg-surface-base'>
        {body}
      </div>
    )
  }
  return body
}

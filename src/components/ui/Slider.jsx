// <Slider> — site-wide slider component (antd-based).
//
// Wraps antd's <Slider> so every page uses the same chrome, and an
// `accent` prop picks the project's familiar colour family without
// re-implementing the CSS each time.
//
// Usage:
//   import Slider from '../components/ui/Slider'
//   <Slider min={0} max={100} value={n} onChange={setN} />
//   <Slider accent="violet" min={1} max={10} value={x} onChange={setX} />
//   <Slider range value={[a, b]} onChange={setRange} accent="amber" />
//
// Why a wrapper:
//   - antd's default track / handle / mark colours are the antd blue —
//     out of place against the dark amber/violet/rose palette. We
//     override via inline styles instead of !important CSS so the
//     overrides don't bleed into other antd components.
//   - Consistent dot + handle sizing across the site (12px handle,
//     2px-thick track).
//   - Pulls in the same `tooltip` formatter behaviour everywhere so
//     drag-readouts feel uniform.
//
// All other antd Slider props pass through (range, dots, marks, step,
// included, tooltip, vertical, reverse, disabled, …).

import { Slider as AntSlider } from 'antd'

// `amber` (the default) and `gray` resolve from theme tokens so they adapt
// to light mode; the other hue families are theme-invariant brand tints.
const ACCENTS = {
  amber:    { color: 'rgb(var(--accent-c))', glow: 'rgb(var(--accent-c) / 0.35)' },
  rose:     { color: 'var(--rose)', glow: 'color-mix(in srgb, var(--rose) 35%, transparent)' },
  fuchsia:  { color: 'var(--fuchsia)', glow: 'color-mix(in srgb, var(--fuchsia) 35%, transparent)' },
  violet:   { color: '#a78bfa', glow: 'rgba(167, 139, 250, 0.35)' },
  cyan:     { color: '#22d3ee', glow: 'rgba(34, 211, 238, 0.35)' },
  emerald:  { color: '#34d399', glow: 'rgba(52, 211, 153, 0.35)' },
  gray:     { color: 'rgb(var(--ink-3-c))', glow: 'rgb(var(--ink-3-c) / 0.35)' },
}

export default function Slider({
  accent = 'amber',
  styles: callerStyles,                   // allow per-instance override
  className = '',
  'aria-label': label,
  ...rest
}) {
  const a = ACCENTS[accent] || ACCENTS.amber
  // antd 5+ exposes a `styles` API for per-part styling. Track =
  // the filled portion; handle = the draggable knob. Rail (unfilled
  // portion) stays the antd default since it works on dark surfaces.
  const styles = {
    track:  { background: a.color, ...callerStyles?.track },
    tracks: { background: a.color, ...callerStyles?.tracks },   // for `range`
    handle: {
      borderColor: a.color,
      borderRadius: '50%',   // the glow is on the square around the round knob
      boxShadow:   `0 0 0 4px ${a.glow}`,
      ...callerStyles?.handle,
    },
    rail:   { background: 'rgb(var(--line-c) / 0.15)', ...callerStyles?.rail },
  }
  return (
    <AntSlider
      styles={styles}
      className={className}
      ariaLabelForHandle={label}   // antd wants the name of the knob under this prop
      {...rest}
    />
  )
}

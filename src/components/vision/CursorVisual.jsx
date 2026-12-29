// The pointers of the Cursor mode. `state` is 'idle' | 'click' so each style
// can react to the pinch.
export const CURSORS = [
  { id: 'bullseye',  label: 'Bullseye',  accent: 'var(--accent)' },
  { id: 'dot',       label: 'Dot',       accent: 'var(--cat-eng)' },
  { id: 'ring',      label: 'Ring',      accent: 'var(--cat-sim)' },
  { id: 'crosshair', label: 'Crosshair', accent: 'var(--cat-game)' },
  { id: 'star',      label: 'Star',      accent: 'var(--cat-ai)' },
  { id: 'sparkle',   label: 'Sparkle',   accent: 'var(--cat-tool)' },
  { id: 'laser',     label: 'Laser',     accent: 'var(--rose)' },
]

export default function CursorVisual({ id, accent, state }) {
  const clicking = state === 'click'
  const common = `transition-transform duration-100 ${clicking ? 'scale-150' : ''}`
  if (id === 'bullseye') {
    return (
      <svg viewBox="0 0 24 24" className={`w-7 h-7 ${common}`}>
        <circle cx="12" cy="12" r="10" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.55" />
        <circle cx="12" cy="12" r="6"  fill="none" stroke={accent} strokeWidth="1.5" />
        <circle cx="12" cy="12" r="2.5" fill={clicking ? 'var(--accent-ink)' : accent} />
      </svg>
    )
  }
  if (id === 'dot') {
    return <div className={`w-5 h-5 rounded-full ${common}`}
      style={{ background: accent, boxShadow: `0 0 12px ${accent}` }} />
  }
  if (id === 'ring') {
    return <div className={`w-7 h-7 rounded-full border-[3px] ${common}`}
      style={{ borderColor: accent, background: clicking ? `color-mix(in srgb, ${accent} 33%, transparent)` : 'transparent' }} />
  }
  if (id === 'crosshair') {
    return (
      <svg viewBox="0 0 24 24" className={`w-8 h-8 ${common}`}>
        <line x1="12" y1="2" x2="12" y2="22" stroke={accent} strokeWidth="1.5" />
        <line x1="2" y1="12" x2="22" y2="12" stroke={accent} strokeWidth="1.5" />
        <circle cx="12" cy="12" r="3" fill="none" stroke={accent} strokeWidth="1.5" />
        {clicking && <circle cx="12" cy="12" r="1.5" fill={accent} />}
      </svg>
    )
  }
  if (id === 'star') {
    return (
      <svg viewBox="0 0 24 24" className={`w-7 h-7 drop-shadow-[0_0_6px_currentColor] ${common}`}
        style={{ color: accent }}>
        <path d="M12 2 L14 9 L22 10 L16 14 L18 22 L12 18 L6 22 L8 14 L2 10 L10 9 Z"
          fill={accent} stroke="rgba(0,0,0,0.4)" strokeWidth="0.5" />
      </svg>
    )
  }
  if (id === 'sparkle') {
    return (
      <svg viewBox="0 0 24 24" className={`w-8 h-8 ${common}`}>
        <path d="M12 3 L13 11 L21 12 L13 13 L12 21 L11 13 L3 12 L11 11 Z"
          fill={accent} />
        {clicking && <circle cx="12" cy="12" r="3" fill="var(--accent-ink)" opacity="0.7" />}
      </svg>
    )
  }
  // laser
  return (
    <div className={`relative w-5 h-5 ${common}`}>
      <div className="absolute inset-0 rounded-full"
        style={{ background: accent, boxShadow: `0 0 18px 6px ${accent}, 0 0 4px 1px var(--glass-hi) inset` }} />
      {clicking && <div className="absolute -inset-2 rounded-full border-2 animate-ping"
        style={{ borderColor: accent }} />}
    </div>
  )
}

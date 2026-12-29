// A drawn face that does what the reading says: it tilts, blinks, opens its
// mouth and smiles. `mirror` turns it round to match the selfie view; `turn`
// (-1 to 1) looks to a side, `nod` (0 to 1) looks down.
const OPEN_EYE = 0.32   // how tall an open eye measures against its width

export default function FaceTwin({ face, mirror = false, turn = 0, nod = 0, solid = false, className = '', ...rest }) {
  const f = face?.features || {}
  const mood = typeof face?.mood === 'string' ? face.mood : face?.mood?.label
  const eye = (v) => Math.min(1.15, Math.max(0.08, (v ?? OPEN_EYE) / OPEN_EYE))
  const open = Math.min(1, Math.max(0, f.mouthOpen ?? 0))
  const lift = f.smiling || mood === 'happy' ? 9 : mood === 'sad' || mood === 'angry' ? -7 : 1.5
  const brow = mood === 'surprised' ? -5 : mood === 'angry' ? 4 : 0
  const y = 100, drop = 4 + open * 30

  return (
    <svg viewBox="0 0 144 160" className={className} role="img" aria-label={mood ? `A drawn face looking ${mood}` : 'A drawn face'} {...rest}>
      <g transform={mirror ? 'matrix(-1 0 0 1 144 0)' : undefined}>
        <g className="sight-face" style={{ transform: `rotate(${face?.faceAngle || 0}deg)` }}>
          <path d="M72 12c33 0 50 24 50 56 0 14-3 26-8 37-7 16-22 41-42 41s-35-25-42-41c-5-11-8-23-8-37 0-32 17-56 50-56Z"
            fill={`color-mix(in srgb, var(--cat-ai) 12%, ${solid ? 'rgb(var(--surface-1-c))' : 'transparent'})`} stroke="var(--accent)" strokeWidth="2.5" />
          <g className="sight-face" style={{ transform: `translate(${turn * 20}px, ${nod * 16}px)` }}>
          <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" style={{ transform: `translateY(${brow}px)` }} className="sight-eye">
            <path d={mood === 'angry' ? 'M38 53l20 6' : 'M38 56c5-5 14-6 20-2'} />
            <path d={mood === 'angry' ? 'M106 53l-20 6' : 'M106 56c-5-5-14-6-20-2'} />
          </g>
          {[[48, f.leftEyeOpen], [96, f.rightEyeOpen]].map(([x, v]) => (
            <g key={x} className="sight-eye" style={{ transform: `scaleY(${eye(v)})` }}>
              <ellipse cx={x} cy="71" rx="11" ry="7.5" fill="rgb(var(--surface-1-c))" stroke="currentColor" strokeWidth="2.5" />
              <circle cx={x + turn * 5} cy={71 + nod * 3} r="4.2" fill="currentColor" />
            </g>
          ))}
          <path d="M72 74v16c-3 1-5 1-7-1" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M52 ${y + 8 - lift}Q72 ${y + 8 + lift} 92 ${y + 8 - lift}Q72 ${y + 8 + lift + drop} 52 ${y + 8 - lift}Z`}
            fill="color-mix(in srgb, var(--rose) 70%, transparent)" stroke="var(--rose)" strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        </g>
      </g>
    </svg>
  )
}

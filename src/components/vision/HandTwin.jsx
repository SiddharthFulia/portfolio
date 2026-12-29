// A drawn hand that does what the reading says: every finger stands up or
// folds, and thumb and index meet in a pinch. Small, it is the picture of a
// gesture; large, it copies the hand in front of the camera.
//
//   <HandTwin fingers={{ index: true, middle: true }} className="h-10 w-10" />
export const FINGER_HUES = {
  thumb: 'var(--cat-ai)', index: 'var(--cat-eng)', middle: 'var(--cat-sim)', ring: 'var(--cat-tool)', pinky: 'var(--cat-game)',
}
export const FINGERS = Object.keys(FINGER_HUES)
export const GESTURE_HANDS = {
  fist: {},
  peace: { index: true, middle: true },
  point: { index: true },
  open: { thumb: true, index: true, middle: true, ring: true, pinky: true },
}

const BONES = [['index', 38, 50], ['middle', 54, 58], ['ring', 70, 52], ['pinky', 86, 40]]

export default function HandTwin({ fingers = {}, pinch = false, mirror = false, plain = false, label, className = '' }) {
  const hue = (f) => (plain ? 'currentColor' : FINGER_HUES[f])
  const tint = (f, up) => ({ fill: `color-mix(in srgb, ${hue(f)} ${up ? 30 : 10}%, rgb(var(--surface-1-c)))`, stroke: hue(f), strokeOpacity: up ? 1 : 0.55 })
  return (
    <svg viewBox="0 0 120 150" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g transform={mirror ? 'matrix(-1 0 0 1 120 0)' : undefined} strokeWidth="3">
        {BONES.map(([f, x, len]) => {
          const bent = pinch && f === 'index'
          const up = !!fingers[f]
          return (
            <rect key={f} x={x - 7} y={82 - len} width="14" height={len + 14} rx="7" className="sight-finger" vectorEffect="non-scaling-stroke"
              style={{ ...tint(f, up || bent), transform: bent ? 'rotate(-20deg) scaleY(0.72)' : up ? 'none' : 'scaleY(0.38)' }} />
          )
        })}
        <path d="M30 86c0-8 5-12 13-12h38c8 0 13 4 13 12v26c0 17-13 28-32 28s-32-11-32-28Z"
          fill={`color-mix(in srgb, ${plain ? 'currentColor' : 'var(--cat-game)'} 12%, rgb(var(--surface-1-c)))`} stroke={plain ? 'currentColor' : 'var(--cat-game)'} />
        <rect x="24" y="62" width="15" height="52" rx="7.5" className="sight-finger" vectorEffect="non-scaling-stroke"
          style={{ ...tint('thumb', fingers.thumb || pinch), transform: pinch ? 'rotate(-4deg)' : fingers.thumb ? 'rotate(-38deg)' : 'rotate(42deg) scaleY(0.72)' }} />
      </g>
    </svg>
  )
}

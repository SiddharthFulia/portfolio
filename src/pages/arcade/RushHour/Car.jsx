import { memo } from 'react'

// One vehicle seen from above, drawn facing right: body, glass, roof, lights.
function Shape({ L, colour, truck }) {
  return (
    <>
      <rect x="9" y="22" width={L - 14} height="68" rx="20" fill="#000" opacity="0.38" />
      {[24, L - 50].flatMap((x) => [12, 80].map((y) => <rect key={`${x} ${y}`} x={x} y={y} width="26" height="8" rx="3" fill="#0b0c10" />))}
      <rect x="6" y="15" width={L - 12} height="70" rx={truck ? 13 : 23} fill={colour} />
      {truck ? (
        <>
          <rect x="6" y="15" width={L - 86} height="70" rx="9" fill="#fff" opacity="0.16" />
          {[0.25, 0.5, 0.75].map((k) => <line key={k} x1={6 + (L - 86) * k} x2={6 + (L - 86) * k} y1="21" y2="79" stroke="#000" strokeOpacity="0.14" strokeWidth="3" />)}
          <rect x={L - 77} y="19" width="5" height="62" fill="#000" opacity="0.3" />
          <path d={`M${L - 42} 25q14 25 0 50h-12v-50z`} fill="#131a24" />
          <path d={`M${L - 42} 25q14 25 0 50h-4q12-25 0-50z`} fill="#fff" opacity="0.22" />
        </>
      ) : (
        <>
          <path d="M42 26q-14 24 0 48h14v-48z" fill="#131a24" />
          <path d={`M${L - 62} 25q17 25 0 50h-14v-50z`} fill="#131a24" />
          <path d={`M${L - 62} 25q17 25 0 50h-4q14-25 0-50z`} fill="#fff" opacity="0.22" />
          <rect x="60" y="22" width={L - 140} height="5" rx="2.5" fill="#131a24" />
          <rect x="60" y="73" width={L - 140} height="5" rx="2.5" fill="#131a24" />
          <rect x="54" y="30" width={L - 128} height="40" rx="9" fill="#fff" opacity="0.2" />
        </>
      )}
      <rect x="10" y="17" width={L - 20} height="8" rx="4" fill="#fff" opacity="0.2" />
      {[23, 67].map((y) => (
        <g key={y}>
          <rect x={L - 15} y={y} width="8" height="10" rx="4" fill="#fff3cf" />
          <rect x="7" y={y} width="6" height="10" rx="3" fill="#a31d33" />
        </g>
      ))}
    </>
  )
}

const Car = memo(function Car({ across, len, colour, back }) {
  const L = len * 100
  const turn = [!across && `translate(0 ${L}) rotate(-90)`, back && `translate(${L} 100) rotate(180)`].filter(Boolean).join(' ')
  return <svg viewBox={across ? `0 0 ${L} 100` : `0 0 100 ${L}`} className="car-art" aria-hidden="true"><g transform={turn || undefined}><Shape L={L} colour={colour} truck={len === 3} /></g></svg>
})
export default Car

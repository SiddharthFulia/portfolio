// A country on its stage: the border drawn as one line of light in the colours
// of its flag, the land around it dark, the flag itself in the corner that is
// free. While there is no outline the flag stands in the middle, larger.
import { memo, useEffect, useId, useMemo, useState } from 'react'
import { x, y } from '../science/WorldMap'
import { flatPath, outline } from './shapes'
import { flagColours, flagGlow } from './flagColours'

const W = 600; const H = 560
const DRAWN = 8 // the pieces that are drawn one by one; smaller islands just appear
// The light of the line, from the outside in: width and strength.
const LIGHT = [[18, 0.045], [12, 0.07], [7, 0.14], [3.6, 0.34], [1.5, 1]]

/** The name of the country under the mouse, next to it. Fingers have the chips. */
export function NameTag({ name, className = '', children, ...rest }) {
  const follow = (e) => {
    if (e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--at', `translate(${Math.min(e.clientX - box.left + 16, box.width - 180)}px, ${Math.max(8, e.clientY - box.top - 40)}px)`)
  }
  return (
    <div className={`name-tagged relative ${className}`} onPointerOver={follow} onPointerMove={follow} {...rest}>
      {children}
      {name && <span aria-hidden className="name-tag">{name}</span>}
    </div>
  )
}

function Outline({ view, country, byCode, lit, onLit, onPick }) {
  const id = useId()
  const [bx, by, bw, bh] = view.box
  const wide = country.code === 'NPL' ? bw * 1.7 : bw // the right half of its flag is empty
  const around = (code) => {
    const there = byCode.get(code)
    return (
      <path
        key={code} d={view.land[code]} className={`land-near ${lit === code ? 'is-lit' : country.borders.includes(code) ? 'is-next' : ''} ${there ? 'cursor-pointer' : ''}`}
        onPointerEnter={(e) => there && e.pointerType === 'mouse' && onLit(code)} onPointerLeave={() => onLit(null)} onClick={() => there && onPick(there)}
      />
    )
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The outline of ${country.name} in the colours of its flag`} className="absolute inset-0 h-full w-full overflow-visible">
      <defs>
        <pattern id={`${id}f`} patternUnits="userSpaceOnUse" x={bx} y={by} width={wide} height={bh}><image href={flagColours(country.short)} width={wide} height={bh} preserveAspectRatio="none" /></pattern>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1={bx} y1={by} x2={bx + bw * 0.6} y2={by + bh}><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#02060d" stopOpacity="0.5" /></linearGradient>
      </defs>
      {Object.keys(view.land).filter((code) => !view.inner.includes(code)).map(around)}
      <g key={country.code} className={`pointer-events-none ${view.far ? 'land-far' : ''}`} style={{ '--glow': flagGlow(country.short) }}>
        <path d={view.whole} fill="#07101d" />
        <path d={view.whole} fill={`url(#${id}f)`} stroke={`url(#${id}f)`} className="land-fill" />
        <path d={view.whole} fill={`url(#${id}s)`} className="land-fill" />
        {LIGHT.map(([size, strong]) => (
          <g key={size} className="land-line" opacity={strong} style={{ '--wide': `${size}px` }}>
            {view.lines.slice(0, DRAWN).map((d, i) => <path key={i} d={d} pathLength="1" />)}
            {view.lines.length > DRAWN && <path d={view.lines.slice(DRAWN).join('')} className="land-rest" />}
          </g>
        ))}
        <path d={view.lines[0]} pathLength="1" className="land-line land-pen" />
      </g>
      {view.inner.map(around)}
    </svg>
  )
}

/** onFlag: the flag is here, or is not coming. window: it is the picture of a
 *  dialog, whose close button takes the top right corner on a narrow screen. */
export function CountryStage({ country, shapes, byCode, lit, onLit, onPick, onFlag, window: inWindow = false, className = '' }) {
  const [up, setUp] = useState(false)
  const view = useMemo(() => (shapes ? outline(shapes, country.code, W, H) : null), [shapes, country.code])
  const [right, down] = view?.corners[0] || [0, 0]
  const [narrowRight, narrowDown] = (inWindow && view?.corners.find(([r, d]) => r < 0 || d > 0)) || [right, down]
  // The country under the mouse goes without a word when another stage, or none, takes this place.
  useEffect(() => () => onLit(null), [onLit])
  const fade = 'transition-opacity duration-300 motion-reduce:transition-none'
  return (
    <NameTag name={lit && byCode.get(lit)?.name} className={`flag-sea overflow-hidden ${className}`}>
      {view && <Outline view={view} country={country} byCode={byCode} lit={lit} onLit={onLit} onPick={onPick} />}
      <span className="flag-card" data-alone={view ? undefined : ''} style={{ '--right': right, '--down': down, '--narrow-right': narrowRight, '--narrow-down': narrowDown }}>
        <img src={flagColours(country.short)} alt="" className={`absolute inset-0 h-full w-full rounded-md ${fade} delay-150 ${up ? 'opacity-0' : ''}`} />
        <img src={country.flag} alt={`The flag of ${country.name}`} width={640} height={427} onLoad={() => { setUp(true); onFlag?.() }} onError={onFlag} className={`great-flag relative h-auto max-h-full w-auto max-w-full rounded-md ${fade} ${up ? '' : 'opacity-0'}`} />
      </span>
    </NameTag>
  )
}

/** All countries on the flat map, unseen until the mouse is over one. */
export const Lands = memo(function Lands({ shapes, onLit }) {
  // Lesotho goes on top of the South Africa around it.
  const paths = useMemo(() => Object.entries(shapes || {}).sort(([, a], [, b]) => b[0].length - a[0].length).map(([code, rings]) => [code, flatPath(rings, x, y)]), [shapes])
  return (
    <g fill="transparent" onPointerOver={(e) => e.pointerType === 'mouse' && onLit(e.target.dataset.code || null)} onPointerLeave={() => onLit(null)}>
      {paths.map(([code, d]) => <path key={code} d={d} data-code={code} />)}
    </g>
  )
})

/** One of them, lit. */
export const Land = ({ shapes, code, ...look }) => {
  const d = useMemo(() => (shapes?.[code] ? flatPath(shapes[code], x, y) : null), [shapes, code])
  return d && <path d={d} className="pointer-events-none" strokeLinejoin="round" vectorEffect="non-scaling-stroke" {...look} />
}

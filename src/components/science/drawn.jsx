// What stands in for a picture that did not come, on the science pages. Each
// fills its box and shows what the picture would be of; none pretends to be it.
import { memo, useId } from 'react'

const seedOf = (text) => [...String(text)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
const dice = (seed) => { let s = (seed % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
const fill = { preserveAspectRatio: 'xMidYMid slice', className: 'block h-full w-full' }

/** Space, one of four: a nebula, a planet with a ring, a spiral or a moon. large: softer, for a whole stage. */
export const DrawnSpace = memo(function DrawnSpace({ name = '', large = false }) {
  const id = useId()
  const soft = large ? `url(#${id})` : undefined
  const seed = seedOf(name)
  const next = dice(seed)
  const hue = [262, 198, 322, 18, 226, 172][seed % 6]
  const kind = (seed >>> 4) % 4
  const stars = Array.from({ length: 46 }, () => [next() * 400, next() * 300, 0.5 + next() * 1.3, 0.35 + next() * 0.6])
  const turn = (seed >>> 2) % 70 - 35
  return (
    <svg viewBox="0 0 400 300" {...fill} style={{ background: `radial-gradient(70% 90% at ${30 + (seed % 40)}% ${30 + (seed % 30)}%, hsl(${hue} 60% 22%), hsl(${hue + 30} 50% 9%) 55%, #04050b)` }}>
      {large && <filter id={id} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>}
      <g fill="#fff">{stars.map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} opacity={o} />)}</g>
      {kind === 0 && <g filter={soft}>{[[190, 150, 120, 46, 0.2], [226, 140, 84, 34, 0.3], [170, 166, 64, 24, 0.36], [210, 150, 34, 15, 0.7]].map(([x, y, rx, ry, o], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={`hsl(${hue + i * 28} 85% ${58 + i * 9}%)`} opacity={o} transform={`rotate(${turn + i * 24} ${x} ${y})`} />)}</g>}
      {kind === 1 && (
        <g transform={`rotate(${turn / 2} 200 150)`}>
          <circle cx="200" cy="150" r="62" fill={`hsl(${hue} 48% 58%)`} />
          <path d="M140 134q60 14 120 0M138 156q62 14 124 0M146 178q54 12 108 0" fill="none" stroke={`hsl(${hue} 60% 78%)`} strokeWidth="6" opacity=".4" />
          <path d="M200 88a62 62 0 0 1 0 124c30-20 34-104 0-124z" fill="#04050b" opacity=".5" />
          <path d="M142 172C96 176 72 172 74 162c2-9 34-18 70-22M256 128c46-4 70 0 68 10-3 14-66 34-150 38" fill="none" stroke={`hsl(${hue + 24} 70% 82%)`} strokeWidth="7" strokeLinecap="round" opacity=".85" />
        </g>
      )}
      {kind === 2 && (
        <g transform={`rotate(${turn} 200 150) translate(200 150) scale(1 .5)`} fill="none" strokeLinecap="round">
          <g filter={soft}>
            {[0, 180].map((a) => <path key={a} d="M0 0C30-34 86-20 84 24S20 104-46 82-128-10-92-62" stroke={`hsl(${hue} 80% 74%)`} strokeWidth={large ? 22 : 15} opacity={large ? 0.5 : 0.34} transform={`rotate(${a})`} />)}
            {[0, 180].map((a) => <path key={a} d="M0 0C24-26 66-16 66 18S16 80-34 64" stroke={`hsl(${hue + 20} 90% 86%)`} strokeWidth={large ? 12 : 7} opacity=".6" transform={`rotate(${a})`} />)}
          </g>
          <circle r="30" fill={`hsl(${hue + 40} 90% 88%)`} opacity=".45" /><circle r="16" fill="#fffaf0" />
        </g>
      )}
      {kind === 3 && (
        <g>
          <circle cx="200" cy="150" r="78" fill="#c9c6c0" />
          {[[176, 118, 15], [224, 140, 10], [190, 176, 20], [232, 186, 9], [156, 156, 8], [212, 104, 7]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#8f8b85" opacity=".6" />)}
          <path d="M214 74a78 78 0 0 1 0 152c34-40 34-112 0-152z" fill="#04050b" opacity=".72" />
        </g>
      )}
    </svg>
  )
})

/** The ground of Mars as a rover would see it. */
export const DrawnMars = memo(function DrawnMars({ name = '' }) {
  const seed = seedOf(name)
  const next = dice(seed)
  const hill = (y, high) => { let d = `M0 300V${y}`; for (let x = 0; x < 400; x += 80) d += `q40 ${(next() - 0.55) * high} 80 ${(next() - 0.5) * high * 0.5}`; return `${d}V300z` }
  const rocks = Array.from({ length: 13 }, (_, i) => [next() * 400, 206 + i * 7, 3 + i * 1.1 + next() * 6])
  return (
    <svg viewBox="0 0 400 300" {...fill} style={{ background: 'linear-gradient(#a9795a, #dcb08a 46%, #e9c9a2)' }}>
      <circle cx={70 + next() * 260} cy={50 + next() * 40} r="9" fill="#fff6e6" /><path d={hill(150, 70)} fill="#b77a55" /><path d={hill(176, 46)} fill="#9c5c3c" /><path d={hill(204, 34)} fill="#7f452b" />
      {rocks.map(([x, y, r], i) => <g key={i}><ellipse cx={x + r * 0.5} cy={y + r * 0.55} rx={r * 1.3} ry={r * 0.32} opacity=".3" /><path d={`M${x - r} ${y + r * 0.5}l${r * 0.3} ${-r * 0.8} ${r * 0.8} ${-r * 0.3} ${r * 0.9} ${r * 0.6} ${r * 0.2} ${r * 0.5}z`} fill="#5b2f1e" /><path d={`M${x - r * 0.7} ${y - r * 0.3}l${r * 0.8} ${-r * 0.3} ${r * 0.4} ${r * 0.5} ${-r} ${r * 0.1}z`} fill="#a9684a" /></g>)}
      <g fill="none" stroke="#5b2f1e" strokeWidth="7" strokeDasharray="4 5" opacity=".5"><path d="M150 300q34-52 96-86" /><path d="M206 300q22-46 62-84" /></g>
    </svg>
  )
})

/** An invention on blue paper, with what it is for. */
export const DrawnPlan = memo(function DrawnPlan({ name = '', words }) {
  const seed = seedOf(name)
  const kind = seed % 3
  return (
    <span className="relative block h-full w-full overflow-hidden bg-[#12386b]">
      <svg viewBox="0 0 300 200" {...fill} fill="none" stroke="#bfe0ff" strokeWidth="1.6">
        <path d={Array.from({ length: 14 }, (_, i) => `M${i * 24 - 6} 0V200`).join('') + Array.from({ length: 9 }, (_, i) => `M0 ${i * 24 + 4}H300`).join('')} stroke="#fff" strokeWidth=".6" opacity=".16" />
        {kind === 0 && <g><circle cx="150" cy="84" r="46" strokeDasharray="13 9" strokeWidth="12" /><circle cx="150" cy="84" r="40" /><circle cx="150" cy="84" r="15" /><path d="M150 14v140M80 84h140" strokeDasharray="10 4 2 4" opacity=".7" /></g>}
        {kind === 1 && <g><path d="M66 58h96l34 14h34v24h-34l-34 14H66z" /><path d="M88 58v52M112 58v52M136 58v52" /><path d="M52 84h196" strokeDasharray="10 4 2 4" opacity=".7" /><path d="M66 130h164M66 125v10M230 125v10" /></g>}
        {kind === 2 && <g><path d="M150 26 206 54v62l-56 28-56-28V54z" /><path d="M94 54l56 28 56-28M150 82v62" /><circle cx="122" cy="101" r="12" /><path d="M178 90l14-7v24l-14 7z" /><path d="M222 54v62M217 54h10M217 116h10" /></g>}
      </svg>
      {words && <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-[#0a2347] to-transparent px-4 pb-3.5 pt-8 text-left text-[1.0625rem] font-semibold leading-snug text-white">{words}</span>}
    </span>
  )
})

const degrees = (n, [plus, minus]) => (n % 180 === 0 ? `${Math.abs(n)}°` : `${Math.abs(n)}° ${n > 0 ? plus : minus}`)
const lngOf = (n) => ((((n + 180) % 360) + 360) % 360) - 180

/** A chart of a place: our own still map of the Earth under a line every five degrees, with its numbers. */
export function DrawnGround({ at: [lng, lat], span = 30 }) {
  const left = lng + 180 - span / 2
  const top = 90 - lat - span / 2
  const from = (n) => Array.from({ length: Math.floor((n + span) / 5) - Math.ceil(n / 5) + 1 }, (_, i) => (Math.ceil(n / 5) + i) * 5)
  const xs = from(left)
  const ys = from(top)
  const small = span * 0.03
  return (
    <svg viewBox={`${left} ${top} ${span} ${span}`} {...fill} style={{ background: '#0b2036' }}>
      {[0, left < 0 ? -360 : 360].map((x) => <image key={x} href="/media/earth/day-2048.webp" x={x} y="0" width="360" height="180" />)}
      <rect x={left} y={top} width={span} height={span} fill="#2f74b5" opacity=".2" />
      <path d={xs.map((x) => `M${x} ${top}v${span}`).join('') + ys.map((y) => `M${left} ${y}h${span}`).join('')} fill="none" stroke="#cfe6ff" strokeWidth="1" opacity=".3" vectorEffect="non-scaling-stroke" />
      <g fill="#e6f2ff" fontSize={small} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {xs.filter((x) => x < left + span * 0.82).map((x) => <text key={`x${x}`} x={x + small * 0.4} y={90 - lat - span * 0.26}>{degrees(lngOf(x - 180), 'EW')}</text>)}
        {ys.filter((y) => Math.abs(y - 90 + lat) < span * 0.29).map((y) => <text key={`y${y}`} x={left + span * 0.03} y={y - small * 0.4}>{degrees(90 - y, 'NS')}</text>)}
      </g>
    </svg>
  )
}

/** The Earth as a ball, with a longitude in the middle. As large as in NASA's photos. */
export const DrawnEarth = ({ lng = 0 }) => (
  <span className="absolute inset-[7.5%] block rounded-full" style={{ boxShadow: '0 0 40px rgb(110 180 255 / 0.25)', background: `radial-gradient(circle closest-side, rgb(190 220 255 / 0.12), rgb(0 8 24 / 0.1) 62%, rgb(0 4 16 / 0.82) 100%), url(/media/earth/day-1024.webp) ${(((lng + 180) / 360) * 2 - 0.5) * 100}% 50% / 200% 100% repeat-x` }} />
)

/** The three live pictures of space weather, each with its Sun or Earth where the real one has it. */
export function DrawnSun({ feed }) {
  const id = useId()
  const loops = 'M24 46q4-11 11-3M30 60q7-12 14 0M58 33q6-12 13 1M62 62q7-13 15-2M45 28q4-8 9 0M42 71q6-10 13 0'
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full">
      <defs>
        <radialGradient id={`${id}d`}>{feed === 'flares' ? <><stop offset="0" stopColor="#ffdf86" /><stop offset=".7" stopColor="#dc9726" /><stop offset="1" stopColor="#8d5206" /></> : <><stop offset="0" stopColor="#1d4f86" /><stop offset="1" stopColor="#071a33" /></>}</radialGradient>
        <radialGradient id={`${id}g`}>{feed === 'cmes' ? <><stop offset=".3" stopColor="#ffb469" /><stop offset=".55" stopColor="#d8531a" /><stop offset="1" stopColor="#5e1505" /></> : <><stop offset=".76" stopColor="#e8a233" stopOpacity=".6" /><stop offset="1" stopColor="#e8a233" stopOpacity="0" /></>}</radialGradient>
        <filter id={`${id}n`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="3" seed="4" /><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .12  0 0 0 0 0  2.4 0 0 0 -.95" /><feComposite in2="SourceGraphic" operator="in" /></filter>
        <filter id={`${id}b`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" /></filter>
      </defs>
      {feed === 'cmes' ? (
        <g>
          <circle cx="50" cy="50" r="71" fill={`url(#${id}g)`} />
          <g fill="#ffe0b0" opacity=".34" filter={`url(#${id}b)`}><path d="M50 50 2 30l-2 14zM50 50l50-26v16zM50 50l44 34-8 10zM50 50 14 92l-8-8zM50 50 54 0h-9z" /></g>
          <circle cx="50" cy="50" r="17" fill="#5a1604" /><circle cx="50" cy="50" r="7.500" fill="none" stroke="#fff" strokeWidth=".7" />
        </g>
      ) : feed === 'storms' ? (
        <g>
          <circle cx="50" cy="50" r="40" fill={`url(#${id}d)`} />
          <g fill="none" stroke="#9cc8f5" strokeWidth=".3" opacity=".4"><circle cx="50" cy="50" r="10" /><circle cx="50" cy="50" r="20" /><circle cx="50" cy="50" r="30" /><path d="M10 50h80M50 10v80M21.700 21.700l56.600 56.600M78.300 21.700 21.700 78.300" /></g>
          <g filter={`url(#${id}b)`} fill="none"><ellipse cx="51" cy="54" rx="19" ry="17" stroke="#35e07f" strokeWidth="6" opacity=".55" /><path d="M35 62q15 16 32 0" stroke="#c9ff6b" strokeWidth="3.500" opacity=".8" /></g>
        </g>
      ) : (
        <g>
          <circle cx="50" cy="50" r="50" fill={`url(#${id}g)`} /><circle cx="50" cy="50" r="39.660" fill={`url(#${id}d)`} />
          <circle cx="50" cy="50" r="39.660" fill="#000" filter={`url(#${id}n)`} />
          <path d={loops} fill="none" stroke="#fff3c4" strokeWidth="1.400" strokeLinecap="round" opacity=".9" filter={`url(#${id}b)`} /><path d={loops} fill="none" stroke="#fffbe8" strokeWidth=".4" strokeLinecap="round" opacity=".55" />
        </g>
      )}
    </svg>
  )
}

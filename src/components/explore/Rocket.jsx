// Rocket: a launch as a drawing, for when there is no photo of it. The shape
// follows the vehicle and the sky the company, so a long list does not repeat
// one picture.
//
//   <Rocket launch={launch} />         fills its box, the whole scene
//   <Rocket launch={launch} close />   closer, for a small box
//
// Measures in units of the drawing: long, wide (the core), head (the nose
// cover), sides (boosters: how many, how long, how wide).
import { memo } from 'react'

const SMALL = { long: 158, wide: 13, head: 15 }
const FALCON = { long: 196, wide: 15, head: 21, band: 0.3, legs: true }
const ORANGE = '#cf7a3c'
const digit = (name, at) => Number(name.match(at)?.[1] || 0)

const VEHICLES = [
  [/starship|super heavy/, { long: 212, wide: 34, head: 34, metal: true, flaps: true, band: 0.42, flames: 5 }],
  [/falcon heavy/, { ...FALCON, sides: [2, 128, 15] }],
  [/falcon/, FALCON],
  [/new glenn/, { long: 214, wide: 23, head: 23, band: 0.36, fins: true, flames: 3 }],
  [/neutron/, { long: 148, wide: 36, head: 22, taper: true, fins: true, flames: 3 }],
  [/terran r|nova|rfa|hyperbola-3|nebula|long march 1(2|0a)/, { long: 192, wide: 19, head: 22, band: 0.32, flames: 3 }],
  [/vulcan/, (n) => ({ long: 194, wide: 21, head: 22, band: 0.34, paint: '#c23a2e', sides: [digit(n, /vc(\d)/) || 2, 66, 9] })],
  [/atlas/, (n) => ({ long: 186, wide: 16, head: 20, band: 0.36, paint: '#b9793f', sides: [digit(n, /\d(\d)$/) || digit(n, /(\d)$/), 62, 8] })],
  [/ariane/, (n) => ({ long: 184, wide: 21, head: 22, sides: [/64/.test(n) ? 4 : 2, 74, 13] })],
  [/sls|space launch system/, { long: 212, wide: 25, head: 15, paint: ORANGE, band: 0.3, sides: [2, 142, 13], tip: true, flames: 3 }],
  [/lvm|mk iii/, { long: 166, wide: 18, head: 25, sides: [2, 104, 15] }],
  [/gslv/, { long: 172, wide: 15, head: 18, sides: [4, 74, 9] }],
  [/pslv/, { long: 162, wide: 14, head: 17, band: 0.45, sides: [6, 54, 6] }],
  [/^h3|h-ii/, (n) => ({ long: 194, wide: 22, head: 22, paint: ORANGE, band: 0.38, sides: [digit(n, /-\d(\d)/), 62, 11] })],
  [/soyuz/, { long: 168, wide: 13, head: 17, sides: [4, 86, 14], cones: true }],
  [/long march (5|10)/, (n) => ({ long: 196, wide: 22, head: 23, sides: [/10/.test(n) ? 2 : 4, 104, /10/.test(n) ? 21 : 14] })],
  [/gravity/, { long: 160, wide: 20, head: 22, sides: [4, 100, 17] }],
  [/vega|minotaur|epsilon|sslv|vikram|kairos/, { long: 156, wide: 19, head: 19, band: 0.55 }],
  [/callisto|themis|gaganyaan|demonstrator/, { long: 104, wide: 18, head: 18, legs: true }],
]
const shapeOf = (name) => {
  const n = name.toLowerCase()
  const found = VEHICLES.find(([is]) => is.test(n))?.[1]
  return (typeof found === 'function' ? found(n) : found) || SMALL
}

const HUES = [[/spacex/i, 212], [/rocket lab/i, 352], [/united launch/i, 32], [/ariane|european|avio/i, 192], [/blue origin/i, 226], [/firefly/i, 48], [/isar/i, 266], [/indian/i, 24], [/mitsubishi|japan/i, 338], [/national aeronautics/i, 14], [/china/i, 4], [/russia|roscosmos/i, 252], [/relativity/i, 164]]
const seedOf = (text) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
const hueOf = (company) => HUES.find(([is]) => is.test(company))?.[1] ?? seedOf(company) % 360

const STARS = [[34, 40], [82, 18], [128, 66], [60, 104], [176, 26], [238, 48], [292, 20], [338, 72], [376, 34], [318, 124], [22, 150], [372, 158], [104, 142], [270, 92]]

/** A closed shape that ends in a point like a nose cone. The base is at y. */
const nose = (r, y, high) => `M${-r} ${y}C${-r} ${y - high * 0.62} ${-r * 0.42} ${y - high * 0.9} 0 ${y - high}C${r * 0.42} ${y - high * 0.9} ${r} ${y - high * 0.62} ${r} ${y}Z`

function Booster({ at, long, wide, cone, paint, hue }) {
  const r = wide / 2
  return (
    <g transform={`translate(${at})`}>
      <path d={`M${-r * 0.7} 0h${r * 1.4}l${r * 0.3} 6h${-r * 2}z`} fill="#3a4050" />
      <path d={cone ? `M${-r} 0L${-r * 0.3} ${-long}h${r * 0.6}L${r} 0Z` : `M${-r} 0V${-long + wide}h${wide}V0Z`} fill={paint} />
      {!cone && <path d={nose(r, -long + wide, wide * 1.5)} fill={paint} />}
      <path d={`M${r * 0.25} 0V${-long + wide * 0.4}L${r} ${-long + wide}V0Z`} fill="#0b1020" opacity=".28" />
      {!cone && <path d={`M${-r} ${-long * 0.5}h${wide}v4h${-wide}z`} fill={`hsl(${hue} 70% 50%)`} />}
    </g>
  )
}

function Vehicle({ shape, hue }) {
  const { long, wide, head, band = 0.38, paint = '#eef1f6', sides: [n = 0, sideLong = 0, sideWide = 0] = [], cones, metal, flaps, fins, legs, taper, tip } = shape
  const r = wide / 2
  const h = head / 2
  const skin = metal ? '#c3cad6' : paint
  const cover = metal ? '#c3cad6' : '#f6f7fa'
  const headHigh = flaps ? 46 : tip ? 20 : Math.max(30, head * 2.1) // the nose cover, from its shoulder up
  const split = -long * (1 - band)
  const shoulder = -long + headHigh
  const neck = taper ? 0 : shoulder + Math.abs(h - r) * 1.6 // where the core starts to widen or narrow to the cover
  const beside = r + sideWide / 2
  const side = { long: sideLong, wide: sideWide, cone: cones, paint: cones ? '#d9dee8' : '#e4e8f0', hue }
  return (
    <g>
      {n >= 6 && [-1, 1].map((s) => <Booster key={s} at={s * (beside + sideWide * 0.7)} {...side} long={sideLong * 0.94} />)}
      {n >= 2 && [-1, 1].map((s) => <Booster key={s} at={s * beside} {...side} />)}
      {fins && [-1, 1].map((s) => <path key={s} d={`M${s * r} -30L${s * (r + 15)} -4v6L${s * r} 0Z`} fill="#7d8798" />)}
      <path d={`M${-r * 0.8} 0h${r * 1.6}l${r * 0.16} 6h${-r * 1.92}z`} fill="#2e3443" />
      <path d={taper ? `M${-r} 0L${-h} ${shoulder}h${head}L${r} 0Z` : `M${-r} 0V${split}h${wide}V0Z`} fill={skin} />
      {!taper && <path d={`M${-r} ${split}V${neck}L${-h} ${shoulder}h${head}L${r} ${neck}V${split}Z`} fill={cover} />}
      <path d={nose(h, shoulder + 0.5, headHigh)} fill={cover} />
      {!taper && <path d={`M${-r} ${split}h${wide}v${metal ? 3 : 11}h${-wide}z`} fill="#252b39" />}
      <path d={`M${-r} ${-long * 0.2}h${wide}v5h${-wide}z`} fill={`hsl(${hue} 72% 50%)`} />
      {flaps && [[split - 2, 11, 32], [shoulder - 4, 8, 22]].map(([y, w, high]) => [-1, 1].map((s) => <path key={`${y}${s}`} d={`M${s * (r - 1)} ${y}h${s * w}v${-high * 0.55}L${s * (r - 1)} ${y - high}Z`} fill="#8a93a5" />))}
      {legs && [-1, 1].map((s) => <path key={s} d={`M${s * r} -34l${s * 4} 30l${-s * 4} 4z`} fill="#252b39" />)}
      {/* the side away from the sun */}
      <path d={`M${r * 0.3} 0V${shoulder}L${h * 0.3} ${shoulder}C${h * 0.3} ${shoulder - headHigh * 0.6} ${h * 0.2} ${-long + headHigh * 0.1} 0 ${-long + 0.5}C${h * 0.42} ${-long + headHigh * 0.1} ${h} ${shoulder - headHigh * 0.62} ${h} ${shoulder}L${r} ${neck}V0Z`} fill="#0b1020" opacity=".3" />
      {n >= 4 && [-1, 1].map((s) => <Booster key={s} at={s * r * 0.42} {...side} long={sideLong * 0.86} wide={sideWide * 0.92} />)}
    </g>
  )
}

function Rocket({ launch, close = false }) {
  const name = launch.rocket?.configuration?.name || launch.name || ''
  const shape = shapeOf(name)
  const hue = hueOf(launch.launch_service_provider?.name || '')
  const seed = seedOf(String(launch.id || launch.name))
  const turn = 20 + (seed % 17)
  const mirror = seed & 32 ? -1 : 1
  const fire = shape.wide + (shape.sides ? shape.sides[2] * 1.6 : 0) + 6
  const long = 96 + (seed % 5) * 8
  // Small rockets are drawn a little larger than they are, or a row shows a line.
  const size = (close ? 1.3 : 1.02) * (shape.long < 170 ? 1.12 : 1)
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" style={{ background: `radial-gradient(90% 80% at ${mirror > 0 ? 26 : 74}% 104%, hsl(${hue} 78% 46%) 0%, hsl(${hue} 62% 24%) 42%, transparent 100%), linear-gradient(#04060d, hsl(${hue} 46% 13%))` }}>
      <g fill="#fff">{STARS.map(([x, y], i) => <circle key={i} cx={(x + seed % 60) % 400} cy={y} r={i % 3 ? 1 : 1.7} opacity={i % 2 ? 0.5 : 0.85} />)}</g>
      <ellipse cx={mirror > 0 ? 80 : 320} cy="352" rx="330" ry="86" fill={`hsl(${hue} 60% 9%)`} />
      <g transform={`translate(${200 - mirror * Math.sin((turn * Math.PI) / 180) * shape.long * size * 0.42} ${150 + shape.long * size * 0.42}) scale(${mirror * size} ${size}) rotate(${turn})`}>
        <path d={`M${-fire * 0.62} 4C${-fire} ${long * 0.6} ${-fire * 0.5} ${long * 1.3} 0 ${long * 2}C${fire * 0.5} ${long * 1.3} ${fire} ${long * 0.6} ${fire * 0.62} 4Z`} fill={`hsl(${hue} 90% 66%)`} opacity=".35" />
        <path d={`M${-fire * 0.46} 4C${-fire * 0.7} ${long * 0.4} ${-fire * 0.3} ${long * 0.8} 0 ${long * 1.25}C${fire * 0.3} ${long * 0.8} ${fire * 0.7} ${long * 0.4} ${fire * 0.46} 4Z`} fill="#ffb347" opacity=".85" />
        <path d={`M${-fire * 0.28} 4C${-fire * 0.4} ${long * 0.24} ${-fire * 0.16} ${long * 0.44} 0 ${long * 0.7}C${fire * 0.16} ${long * 0.44} ${fire * 0.4} ${long * 0.24} ${fire * 0.28} 4Z`} fill="#fff6dc" />
        <Vehicle shape={shape} hue={hue} />
      </g>
    </svg>
  )
}

export default memo(Rocket)

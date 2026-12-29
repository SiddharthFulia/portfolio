// The room on the first screen of /ai/3d/room: a drawing in three dimensions
// (isometric, one unit is about 40 cm) where every piece of the catalogue has
// its place. A piece that is chosen drops in, and a lamp lights the room.
// It is a sketch, not what the 5090 will send back.
import { memo } from 'react'

const S = 30, C = Math.cos(Math.PI / 6), OX = 400, OY = 178
const at = (x, y, z = 0) => [OX + (x - y) * C * S, OY + (x + y) * 0.5 * S - z * S]
const pts = (...list) => list.map((p) => at(...p).map((n) => n.toFixed(1)).join(',')).join(' ')

/** A box with its three visible sides, lit from the window on the right. */
function Box({ x, y, z = 0, w, d, h, c }) {
  const [top, right, left] = c
  return (
    <>
      <polygon points={pts([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h])} fill={right} />
      <polygon points={pts([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h])} fill={left} />
      <polygon points={pts([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h])} fill={top} />
    </>
  )
}

function Shade({ p, r = 26, rise = 24, colour = '#ffdca3' }) {
  const [x, y] = p
  return (
    <>
      <path d={`M${x - r * 0.72},${y - rise} L${x + r * 0.72},${y - rise} L${x + r},${y} Q${x},${y + r * 0.42} ${x - r},${y} Z`} fill={colour} />
      <ellipse cx={x} cy={y - rise} rx={r * 0.72} ry={r * 0.24} fill="#fff1d6" />
    </>
  )
}

function Leaf({ x, y, a, l = 34, c }) {
  return <path d={`M0,0 C${l * 0.16},${-l * 0.42} ${l * 0.42},${-l * 0.86} 0,${-l} C${-l * 0.42},${-l * 0.86} ${-l * 0.16},${-l * 0.42} 0,0 Z`} fill={c} transform={`translate(${x} ${y}) rotate(${a})`} />
}

const SOFA = ['#8f86ad', '#6d6489', '#584f74']
const SOFA_SEAT = ['#a39ac1', '#7a7198', '#645b82']
const OAK = ['#d9a868', '#b98748', '#99692f']
const WALNUT = ['#8a5b3c', '#6b4229', '#53321e']

/* Where each piece stands. `foot` is the middle of its shadow on the floor,
   `view` the part of the drawing it fills. */
const PIECES = {
  'art-mono': {
    view: [146, 59, 205, 154],
    draw: () => [[3.3, 1.7], [5.3, 1.5], [7.1, 1.3]].map(([y, d], i) => (
      <g key={y}>
        <polygon points={pts([0, y, 3.5], [0, y + d, 3.5], [0, y + d, 5.2], [0, y, 5.2])} fill="#efece6" />
        <polygon points={pts([0, y + 0.16, 3.66], [0, y + d - 0.16, 3.66], [0, y + d - 0.16, 5.04], [0, y + 0.16, 5.04])} fill="#fbfaf7" />
        <polygon points={i === 1
          ? pts([0, y + 0.3, 3.8], [0, y + d - 0.3, 3.8], [0, y + d - 0.7, 4.7])
          : pts([0, y + 0.36, 3.9], [0, y + d * 0.6, 3.9], [0, y + d * 0.6, 4.7], [0, y + 0.36, 4.5])} fill="#26242e" />
      </g>
    )),
  },
  'plant-fid': {
    view: [243, 4, 315, 236],
    foot: [1.15, 1.15, 34],
    draw: () => {
      const [x, y] = at(1.15, 1.15)
      return (
        <>
          <path d={`M${x},${y - 30} C${x - 5},${y - 70} ${x + 6},${y - 96} ${x},${y - 146}`} stroke="#6d4a2f" strokeWidth="5" fill="none" strokeLinecap="round" />
          {[[0, -72, -62, 40], [2, -84, 58, 42], [-1, -100, -40, 44], [2, -112, 74, 38], [1, -124, 26, 46], [0, -134, -24, 48], [0, -142, 6, 46], [-2, -92, -88, 34], [3, -100, 100, 32]].map(([dx, dy, a, l], i) => (
            <Leaf key={i} x={x + dx} y={y + dy} a={a} l={l} c={['#3f9d64', '#2f8152', '#56b97a'][i % 3]} />
          ))}
          <path d={`M${x - 23},${y - 38} L${x + 23},${y - 38} L${x + 17},${y + 4} Q${x},${y + 12} ${x - 17},${y + 4} Z`} fill="#e7e1d6" />
          <ellipse cx={x} cy={y - 38} rx="23" ry="8" fill="#4a3527" />
        </>
      )
    },
  },
  'shelf-oak': {
    view: [408, 94, 326, 245],
    foot: [7.1, 0.6, 58],
    draw: () => (
      <>
        <Box x={6} y={0.1} w={0.14} d={0.9} h={5.2} c={OAK} />
        {[0.4, 1.6, 2.8, 4].map((z, i) => (
          <g key={z}>
            <Box x={6.14} y={0.1} z={z} w={2.02} d={0.9} h={0.12} c={OAK} />
            {(i === 0 ? [[0.1, 0.5, '#c2574b'], [0.42, 0.62, '#e7c16b'], [0.74, 0.5, '#5f7ec2'], [1.05, 0.7, '#dcd6cb']]
              : i === 1 ? [[0.9, 0.62, '#5b9a86'], [1.22, 0.74, '#efe7da'], [1.52, 0.56, '#b9566b']]
                : i === 2 ? [[0.12, 0.7, '#7a6bb0'], [0.44, 0.56, '#e0a45a']] : []).map(([dx, h, colour]) => (
              <Box key={dx} x={6.14 + dx} y={0.3} z={z + 0.12} w={0.26} d={0.6} h={h} c={[colour, colour, shade(colour)]} />
            ))}
          </g>
        ))}
        <Box x={7.1} y={0.35} z={2.92} w={0.6} d={0.5} h={0.5} c={['#d8c7ff', '#a48be0', '#8468c4']} />
        <Box x={8.16} y={0.1} w={0.14} d={0.9} h={5.2} c={OAK} />
      </>
    ),
  },
  'lamp-tri': {
    view: [478, 178, 238, 179],
    foot: [9.1, 1.5, 34],
    light: [9.1, 1.5, 3.9],
    draw: () => {
      const [x, y] = at(9.1, 1.5), top = at(9.1, 1.5, 3.4)
      return (
        <>
          {[[-22, 3], [21, 5], [3, -10]].map(([dx, dy]) => <path key={dx} d={`M${top[0]},${top[1] + 4} L${x + dx},${y + dy}`} stroke="#c9b79c" strokeWidth="4" strokeLinecap="round" />)}
          <Shade p={at(9.1, 1.5, 3.35)} r={31} rise={36} colour="#ffe3b5" />
        </>
      )
    },
  },
  'side-walnut': {
    view: [303, 163, 132, 99],
    foot: [1.35, 2.55, 30],
    draw: () => {
      const [x, y] = at(1.35, 2.55), t = at(1.35, 2.55, 1.35)
      return (
        <>
          <path d={`M${x},${y} L${t[0]},${t[1]}`} stroke={WALNUT[1]} strokeWidth="6" />
          <ellipse cx={x} cy={y} rx="16" ry="7" fill={WALNUT[2]} />
          <path d={`M${t[0] - 28},${t[1]} v6 a28,14 0 0 0 56,0 v-6 Z`} fill={WALNUT[1]} />
          <ellipse cx={t[0]} cy={t[1]} rx="28" ry="14" fill={WALNUT[0]} />
          <path d={`M${t[0] - 7},${t[1] - 13} h14 l-2,13 q-5,3 -10,0 Z`} fill="#f2ede4" />
        </>
      )
    },
  },
  'lamp-arc': {
    view: [92, 102, 344, 258],
    foot: [1, 9.2, 34],
    light: [4.1, 6.4, 4],
    draw: () => {
      const [x, y] = at(1, 9.2), end = at(4.1, 6.4, 4.45)
      return (
        <>
          <ellipse cx={x} cy={y - 3} rx="24" ry="11" fill="#e8e3da" />
          <path d={`M${x},${y - 4} C${x - 6},${y - 190} ${x + 26},${y - 262} ${end[0] - 24},${end[1] - 34} Q${end[0] - 4},${end[1] - 38} ${end[0]},${end[1] - 18}`} fill="none" stroke="#d6a850" strokeWidth="5" strokeLinecap="round" />
          <path d={`M${end[0] - 26},${end[1]} a26,24 0 0 1 52,0 Z`} fill="#e2b65c" />
          <ellipse cx={end[0]} cy={end[1]} rx="26" ry="8" fill="#fff3d4" />
        </>
      )
    },
  },
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16)
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * 0.72)).join(' ')})`
}

function Piece({ id, on }) {
  const { draw, foot } = PIECES[id]
  const f = foot && at(foot[0], foot[1])
  return (
    <g data-in={on || undefined} className="room-piece">
      {f && <ellipse className="room-foot" cx={f[0]} cy={f[1] + 2} rx={foot[2]} ry={foot[2] * 0.44} />}
      <g className="room-body">{draw()}</g>
    </g>
  )
}

/** One piece by itself, for the catalogue. */
export const PieceArt = memo(function PieceArt({ id }) {
  return <svg aria-hidden viewBox={PIECES[id].view.join(' ')} preserveAspectRatio="xMidYMid meet"><g>{PIECES[id].draw()}</g></svg>
})

function RoomSketch({ picked, names }) {
  const lit = ['lamp-arc', 'lamp-tri'].filter((id) => picked.has(id))
  const inside = Object.keys(PIECES).filter((id) => picked.has(id)).map((id) => names[id])
  return (
    <svg viewBox="110 0 580 500" preserveAspectRatio="xMidYMid meet" className="sight-fill room" data-lamps={lit.length}
      role="img" aria-label={`A drawn living room with a sofa${inside.length ? ` and ${inside.join(', ')}` : ''}`}>
      <defs>
        <linearGradient id="room-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#27305e" /><stop offset=".62" stopColor="#7a5a8c" /><stop offset="1" stopColor="#e58a6a" /></linearGradient>
        <radialGradient id="room-glow"><stop offset="0" stopColor="#ffdf9e" stopOpacity=".95" /><stop offset=".35" stopColor="#ffb65a" stopOpacity=".42" /><stop offset="1" stopColor="#ff9a3c" stopOpacity="0" /></radialGradient>
        <radialGradient id="room-back" cx=".5" cy=".45" r=".7"><stop offset="0" stopColor="#23213a" /><stop offset="1" stopColor="#0b0b14" /></radialGradient>
      </defs>
      <rect width="800" height="500" fill="url(#room-back)" />

      {/* walls and floor */}
      <polygon points={pts([0, 0, 0], [0, 10.4, 0], [0, 10.4, 6.2], [0, 0, 6.2])} fill="#4a4370" />
      <polygon points={pts([0, 0, 0], [10.4, 0, 0], [10.4, 0, 6.2], [0, 0, 6.2])} fill="#5a5185" />
      <polygon points={pts([0, 0, 0], [10.4, 0, 0], [10.4, 10.4, 0], [0, 10.4, 0])} fill="#6f5a68" />
      {Array.from({ length: 12 }, (_, i) => <polyline key={i} points={pts([0, (i + 1) * 0.8, 0], [10.4, (i + 1) * 0.8, 0])} stroke="#5c4958" strokeWidth="1.4" />)}
      <polygon points={pts([0, 10.4, 0], [10.4, 10.4, 0], [10.4, 10.4, -0.35], [0, 10.4, -0.35])} fill="#3b2f3c" />
      <polygon points={pts([10.4, 0, 0], [10.4, 10.4, 0], [10.4, 10.4, -0.35], [10.4, 0, -0.35])} fill="#4b3c4b" />
      <polygon points={pts([0, 0, 0], [0, 10.4, 0], [0, 10.4, 0.28], [0, 0, 0.28])} fill="#6a628f" />
      <polygon points={pts([0, 0, 0], [10.4, 0, 0], [10.4, 0, 0.28], [0, 0, 0.28])} fill="#7a71a2" />

      {/* window, and the evening it lets in */}
      <polygon points={pts([2.4, 0, 1.7], [5.2, 0, 1.7], [5.2, 0, 5.1], [2.4, 0, 5.1])} fill="#d9d2e6" />
      <polygon points={pts([2.6, 0, 1.9], [5, 0, 1.9], [5, 0, 4.9], [2.6, 0, 4.9])} fill="url(#room-sky)" />
      <polyline points={pts([3.8, 0, 1.9], [3.8, 0, 4.9])} stroke="#d9d2e6" strokeWidth="4" />
      <polyline points={pts([2.6, 0, 3.5], [5, 0, 3.5])} stroke="#d9d2e6" strokeWidth="4" />
      <polygon points={pts([2.9, 0.9, 0], [5.3, 0.9, 0], [7, 4.2, 0], [4.6, 4.2, 0])} fill="#ff9d78" opacity=".2" />

      <Piece id="art-mono" on={picked.has('art-mono')} />

      {/* rug */}
      <polygon points={pts([2.6, 3.4, 0.02], [7.6, 3.4, 0.02], [7.6, 9, 0.02], [2.6, 9, 0.02])} fill="#c9bcd6" />
      <polygon points={pts([2.95, 3.75, 0.02], [7.25, 3.75, 0.02], [7.25, 8.65, 0.02], [2.95, 8.65, 0.02])} fill="none" stroke="#8d7da6" strokeWidth="3" />

      <Piece id="shelf-oak" on={picked.has('shelf-oak')} />
      <Piece id="lamp-tri" on={picked.has('lamp-tri')} />
      <Piece id="plant-fid" on={picked.has('plant-fid')} />
      <Piece id="side-walnut" on={picked.has('side-walnut')} />

      {/* sofa */}
      <Box x={0.25} y={3.5} w={0.9} d={5} h={2.5} c={SOFA} />
      <Box x={1.15} y={3.5} w={1.9} d={0.55} h={1.55} c={SOFA} />
      <Box x={1.15} y={4.05} z={0} w={1.8} d={1.95} h={1.05} c={SOFA_SEAT} />
      <Box x={1.15} y={6} z={0} w={1.8} d={1.95} h={1.05} c={SOFA_SEAT} />
      <Box x={1.15} y={7.95} w={1.9} d={0.55} h={1.55} c={SOFA} />
      <Box x={1.2} y={4.3} z={1.05} w={0.4} d={1.2} h={1.05} c={['#f0a35e', '#d9853f', '#b96a2b']} />

      {/* low table */}
      {[[4.4, 5], [4.4, 7.3], [5.9, 5], [5.9, 7.3]].map(([x, y]) => <Box key={`${x}${y}`} x={x} y={y} w={0.14} d={0.14} h={0.8} c={WALNUT} />)}
      <Box x={4.25} y={4.85} z={0.8} w={1.95} d={2.75} h={0.16} c={['#e8dfd2', '#c8bba9', '#a99b88']} />
      <Box x={4.8} y={5.5} z={0.96} w={0.8} d={0.6} h={0.12} c={['#4f6fb3', '#3f5a94', '#334a7b']} />

      <Piece id="lamp-arc" on={picked.has('lamp-arc')} />

      {/* the light of the lamps lies over everything */}
      <rect width="800" height="500" className="room-dusk" />
      {['lamp-tri', 'lamp-arc'].map((id) => {
        const [x, y] = at(...PIECES[id].light)
        return <circle key={id} cx={x} cy={y} r={id === 'lamp-arc' ? 235 : 200} fill="url(#room-glow)" className="room-light" data-in={picked.has(id) || undefined} />
      })}
    </svg>
  )
}

export default memo(RoomSketch)

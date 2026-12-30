// What does not move: the room in the evening, the table, the frame of the
// board. Drawn in the units of the board, 100 to a hole, the first hole at
// 0 to 100. The room reaches far beyond the board and is cut off by the stage.
import { memo } from 'react'

export const VIEW = { x: -30, y: -112, w: 760, h: 742 }
const holes = Array.from({ length: 42 }, (_, i) => [(i % 7) * 100 + 50, Math.floor(i / 7) * 100 + 50])
const box = `${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`
const frame = (r) => `M-4-26H704a26 26 0 0 1 26 26V604a26 26 0 0 1-26 26H-4a26 26 0 0 1-26-26V0a26 26 0 0 1 26-26z${holes.map(([x, y]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`).join('')}`
const solid = frame(39.5)

// The boards of the table run away from the player, towards one point behind the wall.
const seam = (k, y) => 350 + k * 118 * ((y - 210) / 290)

export const Room = memo(function Room() {
  return (
    <svg className="cf-room" viewBox={box} aria-hidden="true">
      <defs>
        <linearGradient id="cf-wall" x1="0" y1="0" x2="1" y2="0.25"><stop offset="0" stopColor="#34797a" /><stop offset="0.5" stopColor="#225560" /><stop offset="1" stopColor="#15343f" /></linearGradient>
        <linearGradient id="cf-panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.1" /><stop offset="1" stopColor="#000" stopOpacity="0.42" /></linearGradient>
        <radialGradient id="cf-glow" gradientUnits="userSpaceOnUse" cx="-150" cy="70" r="860"><stop offset="0" stopColor="#ffe3a6" stopOpacity="0.8" /><stop offset="0.14" stopColor="#ffe2a4" stopOpacity="0.38" /><stop offset="0.45" stopColor="#e9f0b8" stopOpacity="0.12" /><stop offset="1" stopColor="#e9f0b8" stopOpacity="0" /></radialGradient>
        <linearGradient id="cf-wood" gradientUnits="userSpaceOnUse" x1="-500" y1="0" x2="1200" y2="0"><stop offset="0" stopColor="#c07c41" /><stop offset="0.4" stopColor="#a4632f" /><stop offset="1" stopColor="#5a2f16" /></linearGradient>
        <linearGradient id="cf-near" gradientUnits="userSpaceOnUse" x1="0" y1="500" x2="0" y2="960"><stop offset="0" stopColor="#1c0b03" stopOpacity="0.62" /><stop offset="0.35" stopColor="#1c0b03" stopOpacity="0.12" /><stop offset="1" stopColor="#1c0b03" stopOpacity="0.35" /></linearGradient>
        <radialGradient id="cf-pool" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(-140 610) scale(620 150)"><stop offset="0" stopColor="#ffd59a" stopOpacity="0.62" /><stop offset="0.5" stopColor="#ffb866" stopOpacity="0.2" /><stop offset="1" stopColor="#ffb866" stopOpacity="0" /></radialGradient>
        <linearGradient id="cf-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a2452" /><stop offset="0.55" stopColor="#5b4a86" /><stop offset="0.85" stopColor="#d47a62" /><stop offset="1" stopColor="#f3b06e" /></linearGradient>
        <linearGradient id="cf-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8b5a18" /><stop offset="0.35" stopColor="#f1bb58" /><stop offset="0.6" stopColor="#b87a26" /><stop offset="1" stopColor="#5d3a0e" /></linearGradient>
        <linearGradient id="cf-mirror" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d74ff" stopOpacity="0.5" /><stop offset="1" stopColor="#3d74ff" stopOpacity="0" /></linearGradient>
        <filter id="cf-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16" /></filter>
        <filter id="cf-softer" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="9" /></filter>
      </defs>

      <rect x="-1500" y="-1300" width="3700" height="1800" fill="url(#cf-wall)" />
      <rect x="-1500" y="286" width="3700" height="214" fill="url(#cf-panel)" />
      <path d="M-1500 280H2200" stroke="#000" strokeOpacity="0.35" strokeWidth="14" />
      <path d="M-1500 274H2200" stroke="#a9dcd6" strokeOpacity="0.3" strokeWidth="5" />
      <path d={Array.from({ length: 62 }, (_, i) => `M${-1470 + i * 60} 292V500`).join('')} stroke="#000" strokeOpacity="0.22" strokeWidth="4" />
      <path d={Array.from({ length: 62 }, (_, i) => `M${-1466 + i * 60} 292V500`).join('')} stroke="#a9dcd6" strokeOpacity="0.09" strokeWidth="3" />

      <g transform="translate(782 -78)">
        <rect x="-13" y="-13" width="190" height="318" rx="6" fill="#071820" opacity="0.5" transform="translate(12 14)" />
        <rect x="-13" y="-13" width="190" height="318" rx="6" fill="#d8c5a2" />
        <rect width="164" height="284" fill="url(#cf-dusk)" />
        <g fill="#fff6dd"><circle cx="30" cy="38" r="2.2" /><circle cx="62" cy="86" r="1.6" /><circle cx="142" cy="30" r="2" /><circle cx="112" cy="70" r="1.5" /></g>
        <path d="M112 34a17 17 0 1 0 19 23 14 14 0 0 1-19-23z" fill="#fff0c9" />
        <path d="M0 214q34-28 66-14t62-12q22-6 36 6v90H0z" fill="#4a3767" />
        <path d="M0 246h14v-22l16-13 16 13v22h20v-34h28v34h14v-18l14-12 14 12v18h10v-26h18v64H0z" fill="#231d3d" />
        <g fill="#ffcf7d"><rect x="22" y="228" width="7" height="9" /><rect x="32" y="228" width="7" height="9" /><rect x="72" y="220" width="7" height="9" /><rect x="82" y="234" width="7" height="9" /><rect x="118" y="232" width="7" height="8" /><rect x="152" y="230" width="7" height="9" /></g>
        <path d="M82 0v284M0 128h164" stroke="#d8c5a2" strokeWidth="9" />
        <path d="M86.5 0v284M0 132.5h164" stroke="#8d7850" strokeWidth="1.5" />
        <path d="M0 0h164v284H0z" fill="none" stroke="#5e4c33" strokeWidth="4" />
        <rect x="-24" y="296" width="212" height="18" rx="4" fill="#e6d6b6" />
        <rect x="-24" y="311" width="212" height="8" rx="4" fill="#6d5a3e" />
      </g>

      <rect x="-1500" y="-1300" width="3700" height="1800" fill="url(#cf-glow)" />
      {/* The shadow of the board on the wall, with a spot of light from every hole */}
      <path d={solid} fillRule="evenodd" fill="#04141c" opacity="0.5" transform="translate(66 30)" filter="url(#cf-softer)" />

      <rect x="-1500" y="500" width="3700" height="1300" fill="url(#cf-wood)" />
      <path d={Array.from({ length: 41 }, (_, i) => i - 20).map((k) => `M${seam(k, 500)} 500L${seam(k, 1500)} 1500`).join('')} stroke="#2a1105" strokeOpacity="0.5" strokeWidth="3" />
      <path d={Array.from({ length: 82 }, (_, i) => (i - 41) / 2 + 0.23).map((k) => `M${seam(k, 500)} 500Q${seam(k + 0.09, 700)} 700 ${seam(k, 1000)} 1000`).join('')} fill="none" stroke="#2a1105" strokeOpacity="0.13" strokeWidth="4" />
      <rect x="-1500" y="500" width="3700" height="1300" fill="url(#cf-near)" />
      <rect x="-1500" y="500" width="3700" height="500" fill="url(#cf-pool)" />
      <path d="M-1500 502H2200" stroke="#ffdca8" strokeOpacity="0.4" strokeWidth="4" />

      <path d="M-20 520H716L870 668q-80 34-200 34H-50z" fill="#120602" opacity="0.62" filter="url(#cf-soft)" />
      <rect x="-20" y="700" width="740" height="150" fill="url(#cf-mirror)" filter="url(#cf-softer)" />
      <g fill="#0e0401" opacity="0.75" filter="url(#cf-softer)"><ellipse cx="8" cy="697" rx="74" ry="9" /><ellipse cx="712" cy="697" rx="82" ry="9" /></g>

      <g className="cf-lamp">
        <path d="M-150-1300V-34" stroke="#0c1a1f" strokeWidth="5" />
        <ellipse cx="-150" cy="66" rx="150" ry="70" fill="#ffd28c" opacity="0.4" filter="url(#cf-soft)" />
        <path d="M-166-52h32l6 22c44 12 66 44 70 88h-184c4-44 26-76 70-88z" fill="url(#cf-shade)" />
        <ellipse cx="-150" cy="58" rx="92" ry="13" fill="#fff0c4" />
        <ellipse cx="-150" cy="55" rx="92" ry="11" fill="none" stroke="#6b430f" strokeWidth="3" />
      </g>
    </svg>
  )
})

export const Back = memo(function Back() {
  return <svg className="cf-back" viewBox={box} aria-hidden="true"><rect x="-22" y="-18" width="744" height="640" rx="20" fill="#081433" fillOpacity="0.74" /></svg>
})

export const Front = memo(function Front() {
  return (
    <svg className="cf-front" viewBox={box} aria-hidden="true">
      <defs>
        <linearGradient id="cf-face" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stopColor="#4f8bff" /><stop offset="0.4" stopColor="#2c62e6" /><stop offset="1" stopColor="#1940ad" /></linearGradient>
        <radialGradient id="cf-shine" gradientUnits="userSpaceOnUse" cx="40" cy="20" r="520"><stop offset="0" stopColor="#fff" stopOpacity="0.2" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id="cf-wallside" x1="0.15" y1="0.1" x2="0.85" y2="0.9"><stop offset="0" stopColor="#0b1f66" /><stop offset="0.5" stopColor="#2450c4" /><stop offset="1" stopColor="#a9c8ff" /></linearGradient>
        <radialGradient id="cf-deep" cx="0.6" cy="0.62" r="0.62"><stop offset="0.72" stopColor="#020717" stopOpacity="0" /><stop offset="1" stopColor="#020717" stopOpacity="0.72" /></radialGradient>
        <linearGradient id="cf-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e3edff" stopOpacity="0.95" /><stop offset="0.45" stopColor="#8db4ff" stopOpacity="0.55" /><stop offset="0.7" stopColor="#0f2c86" stopOpacity="0.5" /><stop offset="1" stopColor="#0a1f63" stopOpacity="0.9" /></linearGradient>
        <linearGradient id="cf-leg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#4a80f5" /><stop offset="0.5" stopColor="#2453cd" /><stop offset="1" stopColor="#142f86" /></linearGradient>
        <g id="cf-hole">
          <circle r="39.5" fill="url(#cf-deep)" />
          <circle r="41.4" fill="none" stroke="url(#cf-wallside)" strokeWidth="4.4" />
          <path d="M-31 32a44.5 44.5 0 0 0 62 0" fill="none" stroke="#dce8ff" strokeOpacity="0.5" strokeWidth="1.6" />
        </g>
      </defs>
      <path d="M-24 616h42v58h24q10 0 10 10v10h-114v-10q0-10 10-10h28zM682 616h42v58h28q10 0 10 10v10H648v-10q0-10 10-10h24z" fill="url(#cf-leg)" />
      <path d="M-62 690H52M648 690H762" stroke="#0c2168" strokeWidth="7" />
      <path d="M-58 677H46M654 677H758" stroke="#a9c8ff" strokeOpacity="0.7" strokeWidth="2.5" />
      <path d={solid} fillRule="evenodd" fill="#0d277c" transform="translate(3.5 5)" />
      <path d={solid} fillRule="evenodd" fill="url(#cf-face)" />
      <path d={solid} fillRule="evenodd" fill="url(#cf-shine)" />
      <rect x="-28.5" y="-24.5" width="757" height="653" rx="24.5" fill="none" stroke="url(#cf-edge)" strokeWidth="3" />
      {holes.map(([x, y]) => <use key={`${x}-${y}`} href="#cf-hole" x={x} y={y} />)}
      <rect x="26" y="-21" width="648" height="27" rx="13.5" fill="#12307f" />
      <g className="cf-names">{[0, 1, 2, 3, 4, 5, 6].map((c) => <text key={c} x={c * 100 + 50} y="1">{c + 1}</text>)}</g>
      <rect x="26" y="603" width="648" height="15" rx="7.5" fill="#0a1d5c" />
    </svg>
  )
})

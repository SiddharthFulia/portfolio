// The moment a player beats an own record: a laurel with a star, drawn here,
// that unfolds once. GameShell works out whether there is a record and hands it
// down, so every game shows the same mark. The look is in game-shell.css.

import { createContext, useContext } from 'react'

export const NewBestContext = createContext(null) // { label, was } or null

const rad = (d) => (d * Math.PI) / 180
const at = (deg, r) => [Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r]

// The left branch, from its foot up: pairs of leaves along a circle.
const LEAVES = Array.from({ length: 7 }, (_, i) => {
  const deg = 108 + i * 22
  const [x, y] = at(deg, 38)
  const size = 1 - i * 0.045
  return [
    { x, y, turn: deg + 90 - 34, size },
    { x, y, turn: deg + 90 + 38, size: size * 0.82 },
  ]
}).flat()

// Amber at the foot, rose in the middle, fuchsia at the tip.
const TINTS = LEAVES.map((_, i) => {
  const up = (i >> 1) / 6
  return up < 0.5 ? `color-mix(in srgb, var(--rose) ${Math.round(up * 200)}%, var(--accent))` : `color-mix(in srgb, var(--fuchsia) ${Math.round(up * 200 - 100)}%, var(--rose))`
})

const TIPS = Array.from({ length: 5 }, (_, i) => [at(-90 + i * 72, 19), at(-54 + i * 72, 8.6)])
const SPARKS = Array.from({ length: 12 }, (_, i) => at(-90 + i * 30, i % 2 ? 58 : 70))

function Laurel() {
  const branch = (
    <>
      <path d={`M${at(94, 38).join(' ')}A38 38 0 0 1 ${at(246, 38).join(' ')}`} fill="none" stroke="var(--rose)" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />
      {LEAVES.map((l, i) => (
        <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.turn}) scale(${l.size})`}>
          <path className="nb-leaf" style={{ '--i': i >> 1 }} d="M0 0C4 -6 13 -5.5 18 0C13 5.5 4 6 0 0Z" fill={TINTS[i]} />
        </g>
      ))}
    </>
  )
  return (
    <svg className="nb-mark" viewBox="-66 -56 132 104" aria-hidden="true">
      {SPARKS.map(([x, y], i) => (
        <circle key={i} className="nb-spark" style={{ '--x': `${x}px`, '--y': `${y}px`, '--i': i % 3 }} r={i % 2 ? 1.6 : 2.4} fill="var(--accent)" />
      ))}
      <g className="nb-branches">{branch}<g transform="scale(-1 1)">{branch}</g></g>
      <g className="nb-star">
        {TIPS.map(([tip, notch], i) => {
          const before = TIPS[(i + 4) % 5][1]
          return (
            <g key={i}>
              <path d={`M0 0L${before.join(' ')}L${tip.join(' ')}Z`} fill="var(--accent)" />
              <path d={`M0 0L${tip.join(' ')}L${notch.join(' ')}Z`} fill="color-mix(in srgb, var(--accent) 62%, var(--rose))" />
            </g>
          )
        })}
      </g>
    </svg>
  )
}

// `row`: the mark beside the words, for a line under a board.
export default function NewBest({ row = false }) {
  const { label, was } = useContext(NewBestContext) || {}
  if (!label) return null
  return (
    <div className={row ? 'nb nb-row' : 'nb'}>
      <Laurel />
      <p className="nb-text">
        <span className="nb-label">{label}</span>
        {was ? <span className="nb-was">Your old best was {was}</span> : null}
      </p>
    </div>
  )
}

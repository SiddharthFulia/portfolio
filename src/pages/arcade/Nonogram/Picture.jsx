import { memo } from 'react'
import { INK, PAPER } from './pictures'

// The picture so far, one pixel per cell, in the corner between the numbers.
export function Preview({ w, h, marks }) {
  const d = marks.map((x, i) => (x === 1 ? `M${i % w} ${Math.floor(i / w)}h1v1h-1z` : '')).join('')
  return <svg viewBox={`-0.5 -0.5 ${w + 1} ${h + 1}`} aria-hidden="true"><path d={d} /></svg>
}

// A pixel on its own, touching no other, is a spark: a star, a bubble, a snowflake.
const alone = (art, w, i) => [-1, 0, 1].every((y) => [-1, 0, 1].every((x) => {
  const c = (i % w) + x, j = i + y * w + x
  return (!x && !y) || c < 0 || c >= w || (art[j] ?? '.') === '.'
}))

// The finished picture: paper first, then its pixels, from the top left corner.
export default memo(function Picture({ puzzle: { w, h, art, paper, name } }) {
  return (
    <svg className="ng-picture" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={name}>
      <rect width={w} height={h} fill={PAPER[paper]} />
      {[...art].map((ch, i) => {
        if (ch === '.') return null
        const x = i % w, y = Math.floor(i / w), look = { className: 'ng-pixel', fill: INK[ch.toUpperCase()], style: { '--o': x + y } }
        return alone(art, w, i)
          ? <path key={i} {...look} d={`M${x + 0.5} ${y + 0.05}Q${x + 0.56} ${y + 0.44} ${x + 0.95} ${y + 0.5}Q${x + 0.56} ${y + 0.56} ${x + 0.5} ${y + 0.95}Q${x + 0.44} ${y + 0.56} ${x + 0.05} ${y + 0.5}Q${x + 0.44} ${y + 0.44} ${x + 0.5} ${y + 0.05}z`} />
          : <rect key={i} {...look} x={x} y={y} width={1} height={1} />
      })}
    </svg>
  )
})

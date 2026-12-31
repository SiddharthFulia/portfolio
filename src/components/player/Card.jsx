// The card of a player, drawn like a fine banknote: the figure in a rosette of
// thin lines. It is dark in both themes, as such a card is.
//
//   <Card me={who} />                              front
//   <Card me={{ name, figure }} blank="Your name" />   while it is being filled in
//   <Card me={who} back={…} flipped />             with something on the back
//   <Card me={who} strip />                        low, for the top of a window on a phone
import { useEffect, useId } from 'react'
import { installCardPointer } from '../../lib/cardPointer'
import { widthOf } from '../../lib/player/card'
import Portrait from '../arcade/scoreboard/Portrait'
import './card.css'

const turns = (n) => Array.from({ length: n }, (_, i) => (i * 180) / n)
const OUTER = turns(20), INNER = turns(14)
// Waves that cross each other, as on the paper of a banknote.
const WAVES = Array.from({ length: 11 }, (_, i) => `M-20 ${i * 24 - 8}q30 ${i % 2 ? 26 : -26} 60 0${'t60 0'.repeat(8)}`)

const since = (at) => new Date(at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

function Lines() {
  const id = useId().replaceAll(':', '')
  return (
    <svg className="pc-lines" viewBox="0 0 428 270" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--pc-1)" /><stop offset="0.55" stopColor="var(--pc-2)" /><stop offset="1" stopColor="var(--pc-3)" />
        </linearGradient>
      </defs>
      <g className="pc-waves" stroke={`url(#${id})`}>{WAVES.map((d) => <path key={d} d={d} />)}</g>
      <g className="pc-rose" transform="translate(318 135)" stroke={`url(#${id})`}>
        <g className="pc-turn">{OUTER.map((a) => <ellipse key={a} rx="118" ry="74" transform={`rotate(${a})`} />)}</g>
        <g className="pc-turn pc-turn-back">{INNER.map((a) => <ellipse key={a} rx="78" ry="60" transform={`rotate(${a})`} />)}</g>
      </g>
    </svg>
  )
}

export default function Card({ me, blank = '', back = null, flipped = false, strip = false, alive = false, className = '' }) {
  useEffect(installCardPointer, [])
  const member = me.kind !== 'guest', name = me.name || blank
  return (
    <div className={`pc ${className}`} data-guest={!member || undefined} data-strip={strip || undefined} data-flipped={flipped || undefined} data-alive={alive || undefined} data-theme="dark" data-pointer-card="" data-tilt="7">
      <div className="pc-turning">
        <div className="pc-face pc-front" aria-hidden={flipped || undefined}>
          <Lines />
          <span className="pc-medal">
            {me.figure ? <Portrait key={me.figure} id={me.figure} size="100%" /> : <i key={name[0]} className="pc-letter">{me.name?.[0] ?? ''}</i>}
          </span>
          <span className="pc-house">Codex</span>
          <p className="pc-who">
            <b data-blank={!me.name || undefined} style={{ '--long': Math.max(name.length, 9, widthOf(name) * 1.27) }}>{name || '\u00a0'}</b>
            <span>{member ? (me.createdAt ? `Member since ${since(me.createdAt)}` : 'Member') : 'Guest'}</span>
          </p>
          <span className="pc-light" />
        </div>
        {back && <div className="pc-face pc-back" aria-hidden={!flipped || undefined}>{back}<span className="pc-light" /></div>}
      </div>
    </div>
  )
}

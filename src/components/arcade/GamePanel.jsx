// What a player has to know, in the rail of a wide screen and in one strip over
// the board on a phone: what to do, how far they are, what they have left.
// GameShell hands it everything; `numbers` and `way` come from the game:
//   numbers: [{ label: 'Lives', value: 2, Icon: Heart }            drawn: two full, and those that are gone empty
//             { label: 'Stars', value: 1, of: 3, Icon: Star }     the same with a number to reach, `gold: true` for amber
//             { label: 'Combo', value: '×4' }                      a plain line
//             { label: 'Fuel', value: '62%', bar: 0.62 }]          with a bar
//   way:     { dots: [{ done, open, here }], text: '4 of 20 done', onOpen }   the button to the level map,
//            on a phone a small one beside the name
import { memo, useEffect, useRef, useState } from 'react'
import { ChevronRight, CirclePlay, Heart, Map, Star } from 'lucide-react'
import { Button } from '../ui'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

function Drawn({ value, of, Icon, gold }) {
  return (
    <span role="img" aria-label={`${value} of ${of}`} className="gp-drawn" data-gold={gold || undefined}>
      {Array.from({ length: of }, (_, i) => <Icon key={i} size={18} aria-hidden="true" fill="currentColor" fillOpacity={Icon === Heart || Icon === Star ? 1 : 0.3} data-off={i >= value || undefined} />)}
    </span>
  )
}

const Bar = ({ at }) => <span className="gp-bar" aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, at))})` }} /></span>

function Row({ label, value, of, Icon, bar, low, gold }) {
  // Without `of` it is the most there has been: three lives, then one more won.
  const most = useRef(0)
  most.current = Math.max(most.current, value) || 0
  const all = of ?? most.current
  const drawn = Icon && typeof value === 'number' && all > 0 && all <= 6
  return (
    <div className="gp-row" data-low={low || undefined}>
      <dt>{label}</dt>
      <dd>{drawn ? <Drawn value={value} of={all} Icon={Icon} gold={gold} /> : <>{Icon && <Icon size={17} aria-hidden="true" />}{value}</>}</dd>
      {bar !== undefined && <Bar at={bar} />}
    </div>
  )
}

// `best` is what to beat in this run, 0 before there is one.
function Score({ label, value: given, follow, best, bestLabel }) {
  const [now, setNow] = useState(given)
  useEffect(() => follow?.(setNow), [follow])
  const value = follow ? now : given
  const says = useRef(null), was = useRef({ value, at: 0 })
  const number = typeof value === 'number'
  useEffect(() => {
    const up = number && value > was.current.value, now = performance.now()
    was.current.value = value
    if (!up || follow || calm.matches || now - was.current.at < 320) return // a number that never rests needs no pulse
    was.current.at = now
    says.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' })
  }, [value, number, follow])
  const beaten = number && best > 0 && value > best
  return (
    <div className="gp-score" data-beaten={beaten || undefined}>
      <span className="gp-label">{label}</span>
      <b ref={says}>{number ? value.toLocaleString() : value}</b>
      {number && best > 0 && (
        <span className="gp-best">
          <Bar at={value / best} />
          <span>{beaten ? `New ${bestLabel.toLowerCase()}` : `${bestLabel} ${best.toLocaleString()}`}</span>
        </span>
      )}
    </div>
  )
}

export default memo(function GamePanel({ heading, name, goal, score, follow, scoreLabel, best, bestLabel, numbers, way, onRules, film }) {
  const shown = score !== null && score !== undefined
  return (
    <div className="gp" data-count={numbers.length + (shown ? 1 : 0)}>
      {heading && <div className="gp-head"><h2>{heading}</h2>{name && <p>{name}</p>}{way && <Button variant="bare" className="gp-map" aria-label={way.title ?? 'All levels'} onClick={way.onOpen}><Map size={20} aria-hidden="true" /></Button>}</div>}
      {goal && <p className="gp-goal">{goal}{onRules && <Button variant="bare" className="gp-rules" onClick={onRules}>{film ? <><CirclePlay size={17} aria-hidden="true" />See how it is played</> : 'How to play'}</Button>}</p>}
      {(shown || numbers.length > 0) && (
        <div className="gp-count">
          {shown && <Score label={scoreLabel} value={score} follow={follow} best={best} bestLabel={bestLabel} />}
          {numbers.length > 0 && <dl className="gp-rows">{numbers.map((n) => <Row key={n.label} {...n} />)}</dl>}
        </div>
      )}
      {way && (
        <Button variant="bare" className="gp-way" onClick={way.onOpen}>
          <span className="gp-dots" aria-hidden="true">{way.dots.map((d, i) => <i key={i} data-done={d.done || undefined} data-open={d.open || undefined} data-here={d.here || undefined} />)}</span>
          <span className="gp-way-words"><span><b>{way.title ?? 'All levels'}</b><br />{way.text}</span><ChevronRight size={20} aria-hidden="true" /></span>
        </Button>
      )}
    </div>
  )
})

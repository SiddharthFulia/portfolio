// What a player has to know, in the rail of a wide screen and in one strip over
// the board on a phone: which level, what to do, the stars and the ink.
import { useEffect, useRef } from 'react'
import { ChevronRight } from 'lucide-react'
import Stars from '../../../components/arcade/Stars'
import { Button } from '../../../components/ui'
import { LEVELS } from './levels'
import { allStars } from './progress'

// The ink goes down while the hand is still drawing, sixty times a second: that
// is written straight into the page. `live` is a set of listeners (LineRider.jsx).
export function Ink({ live, left, full, kind = 'snow', label }) {
  const bar = useRef(null), says = useRef(null)
  useEffect(() => {
    const show = (drawing, of) => {
      const n = Math.max(0, left - (of === kind ? drawing : 0))
      if (bar.current) bar.current.style.transform = `scaleX(${n / full})`
      if (says.current) says.current.textContent = `${Math.round((n / full) * 100)}%`
    }
    show(0, kind)
    live.current.add(show)
    return () => live.current.delete(show)
  }, [live, left, full, kind])
  return (
    <span className="lr-ink" data-kind={kind} data-low={left / full < 0.12 || undefined}>
      {label && <span>{label}</span>}
      <span className="lr-ink-bar" aria-hidden="true"><i ref={bar} /></span>
      {label && <b ref={says} />}
    </span>
  )
}

export function LevelPanel({ index, progress, inkLeft, live, wide, onMap }) {
  const level = LEVELS[index], next = LEVELS[index + 1]
  return (
    <div className="lr-panel">
      <h2>Level {index + 1} of {LEVELS.length}</h2>
      <p className="lr-name">{level.name}</p>
      <p className="lr-stars"><Stars value={progress.stars[index] ?? 0} size={wide ? 24 : 18} /></p>
      <p className="lr-goal">{level.goal}</p>
      {level.ink ? <Ink live={live} left={inkLeft} full={level.ink} label="Ink left" /> : null}
      {wide && <p className="lr-next">{next ? <>Next: <b>{next.name}</b></> : 'This is the last level.'}</p>}
      {wide && (
        <Button variant="bare" className="lr-way" onClick={onMap}>
          <span className="lr-dots" aria-hidden="true">{LEVELS.map((l, i) => <i key={l.name} data-stars={progress.stars[i]} data-open={i < progress.open || undefined} data-here={i === index || undefined} />)}</span>
          <span className="lr-way-words"><span><b>All levels</b><br />{allStars(progress)} of {LEVELS.length * 3} stars</span><ChevronRight size={20} aria-hidden="true" /></span>
        </Button>
      )}
    </div>
  )
}

export function ValleyPanel({ best, live, wide, onMap }) {
  const says = useRef(null)
  useEffect(() => {
    const show = (n, of) => { if (of === 'way' && says.current) says.current.textContent = `${n.toLocaleString()} m` }
    live.current.add(show)
    return () => live.current.delete(show)
  }, [live])
  return (
    <div className="lr-panel" data-valley>
      <h2>The free valley</h2>
      <p className="lr-goal">Draw a track as long as you like and see how far he rides.</p>
      <dl className="lr-way-far"><div><dt>This ride</dt><dd ref={says}>0 m</dd></div><div><dt>Best</dt><dd>{best.toLocaleString()} m</dd></div></dl>
      {wide && <Button className="lr-back" onClick={onMap}>Back to the levels</Button>}
    </div>
  )
}

// Choosing who runs: words and buttons over the scene, which shows the figure.
//   <CastPicker game="subway" value={id} onChange={(id, dir) => …} onStart={…} />
// Arrow keys, a swipe or the dots choose; Space, Enter, the arrow up or the
// button start. Put it over the canvas while the game waits for its start.
// `children` take the place of that button, for a game with more ways to begin.
import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { Button } from '../../ui'
import { CASTS } from './casts'
import './runner.css'

export default function CastPicker({ game, value, onChange, onStart, children }) {
  const people = CASTS[game]
  const now = Math.max(0, people.findIndex((p) => p.id === value))
  const { name, line } = people[now]
  const live = useRef({}), pad = useRef(null)
  live.current = {
    go: onStart,
    step: (d) => onChange(people[(now + d + people.length) % people.length].id, d),
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, [role="dialog"]')) return
      const { step, go } = live.current
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') step(-1)
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') step(1)
      else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') {
        // a button that has the focus answers for itself
        if (e.target.closest?.('button, a') && (e.code === 'Space' || e.code === 'Enter')) return
        go()
      } else return
      e.preventDefault()
      e.stopImmediatePropagation() // the start is not a first jump
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  // After a quick flick Chrome swallows the next tap, unless the movement is taken here.
  useEffect(() => {
    const el = pad.current, take = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchmove', take, { passive: false })
    return () => el.removeEventListener('touchmove', take)
  }, [])

  const from = useRef(null)
  return (
    <div
      ref={pad}
      className="cast-pick"
      onPointerDown={(e) => { from.current = e.target.closest('button') ? null : [e.clientX, e.clientY] }}
      onPointerUp={(e) => {
        if (!from.current) return
        const dx = e.clientX - from.current[0], dy = e.clientY - from.current[1]
        from.current = null
        if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) live.current.step(dx < 0 ? 1 : -1)
        else if (dy < -40) live.current.go()
      }}
      onPointerCancel={() => { from.current = null }}
    >
      <div className="cast-room" aria-hidden />
      <div className="cast-card">
        <div className="cast-words" aria-live="polite">
          <h2>{name}</h2>
          <p>{line}</p>
        </div>
        <div className="cast-row">
          <Button variant="bare" className="cast-arrow" aria-label="The one before" onClick={() => live.current.step(-1)}><ChevronLeft size={22} aria-hidden /></Button>
          <div className="cast-dots">
            {people.map((p, i) => (
              <Button key={p.id} variant="bare" aria-label={p.name} aria-pressed={i === now} onClick={() => { if (i !== now) onChange(p.id, i > now ? 1 : -1) }}><i /></Button>
            ))}
          </div>
          <Button variant="bare" className="cast-arrow" aria-label="The next one" onClick={() => live.current.step(1)}><ChevronRight size={22} aria-hidden /></Button>
        </div>
        {children ?? <Button variant="primary" size="large" className="cast-go" icon={<Play size={18} aria-hidden />} onClick={onStart}>Run</Button>}
      </div>
    </div>
  )
}

// Thin Floor on the page: the scene fills its parent, over it the round, who still
// stands, the names above the others, and on a phone the stick and two buttons.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, Eye, Hand } from 'lucide-react'
import Button from '../../../ui/Button'
import useSound from '../../../arcade/useSound'
import { anyLook } from '../../shared/look.js'
import makeScene from './scene'
import makeSteer from './steer'
import './thin-floor.css'

export default function View({ live, room, me }) {
  const area = useRef(null), canvas = useRef(null), labels = useRef([]), stick = useRef(null), knob = useRef(null), steer = useRef(null), scene = useRef(null)
  const [hud, setHud] = useState(null), [lost, setLost] = useState(false)
  useSound()
  // Who plays stays as it was at the start: a room may have free chairs, and somebody may leave on the way.
  const { names, looks } = useMemo(() => {
    const seats = Array.from({ length: live.seats }, (_, i) => room.seats[i])
    let n = 7
    const dice = () => (n = (n * 16807) % 2147483647) / 2147483647
    return { names: seats.map((s, i) => s?.name || `Seat ${i + 1}`), looks: seats.map((s) => s?.look || anyLook(dice)) }
  }, [live]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const made = makeScene(canvas.current, { live, looks, me, labels: labels.current, onHud: setHud, onLost: () => setLost(true) })
    if (!made) { setLost(true); return undefined }
    scene.current = made
    if (me < 0) return () => made.dispose()
    const wish = makeSteer(area.current, {
      onStick(s) {
        stick.current.style.opacity = s ? 1 : 0
        if (!s) return
        stick.current.style.transform = `translate(${s.x}px, ${s.y}px)`
        knob.current.style.transform = `translate(${s.dx}px, ${s.dy}px)`
      },
    })
    steer.current = wish
    let raf = 0
    const ask = () => { raf = requestAnimationFrame(ask); made.want(wish.read()) }
    raf = requestAnimationFrame(ask)
    return () => { cancelAnimationFrame(raf); wish.dispose(); made.dispose(); steer.current = scene.current = null }
  }, [live, looks, me])

  if (lost) return <div className="floor-lost">Your browser stopped drawing the floor. Reload the page, or try another browser.</div>
  const holds = (bit) => ({
    onPointerDown: () => steer.current?.hold(bit, true), onPointerUp: () => steer.current?.hold(bit, false),
    onPointerCancel: () => steer.current?.hold(bit, false), onPointerLeave: () => steer.current?.hold(bit, false), onContextMenu: (e) => e.preventDefault(),
  })
  const plays = me >= 0 && hud && !hud.out && hud.phase !== 'end'
  const says = !hud ? '' : hud.phase === 'ready' && hud.round > 1 ? `Round ${hud.round}` : hud.won === me && me >= 0 ? 'You are the last one standing' : hud.won >= 0 ? `${names[hud.won]} is the last one standing` : ''
  return (
    <div className="thin-floor" ref={area}>
      <canvas ref={canvas} role="img" aria-label="The floor and everybody on it" />
      {names.map((name, i) => <span key={i} className="floor-name" ref={(el) => { labels.current[i] = el }}>{name}</span>)}
      {hud && (
        <div className="floor-top">
          <b>Round {hud.round} of {hud.rounds}</b>
          <span className="floor-dots" role="img" aria-label={`${hud.standing} still standing`}>
            {hud.list.map((p, i) => p.on ? <i key={i} className={`${p.in ? '' : 'is-out'}${i === me ? ' is-me' : ''}`} /> : null)}
          </span>
          <span className="floor-count">{hud.standing} standing</span>
        </div>
      )}
      {hud?.round === 1 && hud.phase === 'ready' && me >= 0 && (
        <p className="floor-hint">
          Tiles crack under your feet, so keep moving.
          <span className="for-keys">Arrows or WASD to run, Space to jump, Shift to push.</span>
          <span className="for-touch">Put your left thumb anywhere to run.</span>
        </p>
      )}
      <p className="floor-won" aria-live="polite">{says}</p>
      {hud && hud.phase !== 'end' && hud.watching >= 0 && (
        <Button className="floor-watch" icon={<Eye size={18} />} onClick={() => scene.current?.watch()} aria-label={`Watching ${names[hud.watching]}. Watch the next one`}>{names[hud.watching]}</Button>
      )}
      <div className="floor-stick" ref={stick} aria-hidden="true"><i ref={knob} /></div>
      {plays && (
        <div className="floor-does">
          <Button aria-label="Push" className="is-push" icon={<Hand size={24} />} {...holds(2)} />
          <Button aria-label="Jump" className="is-jump" icon={<ArrowUp size={30} />} {...holds(1)} />
        </div>
      )}
    </div>
  )
}

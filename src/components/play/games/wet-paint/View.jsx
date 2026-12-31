// Wet Paint on the page: the scene fills its parent, over it the time, how much of the
// floor both teams have, the floor as a small map, and on a phone the stick and a button.
import { useMemo, useRef, useState } from 'react'
import { PaintBucket } from 'lucide-react'
import Button from '../../../ui/Button'
import useSound from '../../../arcade/useSound'
import { anyLook } from '../../shared/look.js'
import useScene from '../useScene'
import makeScene from './scene'
import makeSteer from './steer'
import './wet-paint.css'

const TEAMS = ['Vermilion', 'Ultramarine']
const clock = (s) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`

export default function View({ live, room, me }) {
  const area = useRef(null), map = useRef(null), top = useRef(null), labels = useRef([]), stick = useRef(null), knob = useRef(null), steer = useRef(null)
  const [hud, setHud] = useState(null)
  useSound()
  const looks = useMemo(() => {
    let n = 7
    const dice = () => (n = (n * 16807) % 2147483647) / 2147483647
    return Array.from({ length: live.seats }, (_, i) => room.seats[i]?.look || anyLook(dice))
  }, [live]) // eslint-disable-line react-hooks/exhaustive-deps

  const { canvas, turn, broken } = useScene((el, onLost) => {
    const made = makeScene(el, { live, looks, me, labels: labels.current, map: map.current, top, onHud: setHud, onLost })
    if (!made) return null
    if (me < 0) return () => made.dispose()
    const wish = makeSteer(area.current, {
      toFloor: made.toFloor,
      onStick(s) {
        stick.current.style.opacity = s ? 1 : 0
        if (!s) return
        stick.current.style.transform = `translate(${s.x}px, ${s.y}px)`
        knob.current.style.transform = `translate(${s.dx}px, ${s.dy}px)`
      },
    })
    steer.current = wish
    let raf = 0
    const ask = () => { raf = requestAnimationFrame(ask); made.want(wish) }
    raf = requestAnimationFrame(ask)
    return () => { cancelAnimationFrame(raf); wish.dispose(); made.dispose(); steer.current = null }
  }, [live, looks, me])

  if (broken) return <div className="paint-lost">Your browser stopped drawing the floor. Reload the page, or try another browser.</div>
  const [a, b] = hud?.share ?? [0, 0], team = hud?.team ?? -1, hold = (on) => () => steer.current?.hold(on)
  const best = a === b ? 'A draw' : `${TEAMS[a > b ? 0 : 1]} has more of the floor`
  return (
    <div className="wet-paint" ref={area}>
      <canvas key={turn} ref={canvas} className="paint-scene" role="img" aria-label="The cloth on the floor and everybody on it" />
      {looks.map((_, i) => <span key={i} className="paint-name" ref={(el) => { labels.current[i] = el }}>{room.seats[i]?.name ?? ''}</span>)}
      {hud && (
        <div className="paint-top" ref={top}>
          {hud.over
            ? <p className="paint-says" aria-hidden="true"><b>{Math.round(a)} % to {Math.round(b)} %</b>{best}</p>
            : <b className={`paint-time${hud.left <= 10 && hud.begun ? ' is-short' : ''}`}>{clock(hud.left)}</b>}
          <div className="paint-bar" role="img" aria-label={`Vermilion has ${Math.round(a)} percent of the floor, Ultramarine ${Math.round(b)}`}>
            <i className="is-hatched" style={{ transform: `translateX(${a - 100}%)` }} /><i className="is-dotted" style={{ transform: `translateX(${100 - b}%)` }} />
            <span className={team === 0 ? 'is-us' : ''}>{Math.round(a)} %{team === 0 && <em>You</em>}</span>
            <span className={team === 1 ? 'is-us' : ''}>{team === 1 && <em>You</em>}{Math.round(b)} %</span>
          </div>
        </div>
      )}
      <canvas ref={map} className="paint-map" style={{ opacity: hud && !hud.over ? 1 : 0 }} aria-hidden="true" />
      {hud && !hud.begun && me >= 0 && (
        <p className="paint-hint">
          Roll your colour over the floor. On it you are quick and your tin fills.
          <span className="for-keys">Arrows, WASD or the mouse to roll. Space or a click throws the tin.</span>
          <span className="for-touch">Your left thumb rolls, the button throws the tin.</span>
        </p>
      )}
      <p className="sr-only" aria-live="polite">{hud?.over ? `${Math.round(a)} percent to ${Math.round(b)} percent. ${best}` : ''}</p>
      <div className="paint-stick" ref={stick} hidden={hud?.over} aria-hidden="true"><i ref={knob} /></div>
      {me >= 0 && !hud?.over && (
        <Button className={`paint-throw${hud?.can ? ' is-ready' : ''}`} style={{ '--tin': `${Math.round((hud?.tin ?? 0) * 100)}%`, '--ink': team === 1 ? '#4a38ea' : '#f4602e' }} aria-label="Throw the tin" icon={<PaintBucket size={30} />} onPointerDown={hold(true)} onPointerUp={hold(false)} onPointerCancel={hold(false)} onPointerLeave={hold(false)} onContextMenu={(e) => e.preventDefault()} />
      )}
    </div>
  )
}

// Marigold Mile on the page: the scene fills its parent, over it the way to the end with
// everybody on it, the place, the time, and the names above the others.
import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eye, Flag } from 'lucide-react'
import Button from '../../../ui/Button'
import useSound from '../../../arcade/useSound'
import Avatar from '../../characters/AvatarPicture'
import { anyLook } from '../../shared/look.js'
import useScene from '../useScene'
import makeScene from './scene'
import makeSteer from './steer'
import './marigold-mile.css'

const nth = (n) => `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n] ?? 'th'}`
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`

export default function View({ live, room, me }) {
  const area = useRef(null), labels = useRef([]), marks = useRef([]), scene = useRef(null)
  const [hud, setHud] = useState(null)
  useSound()
  const { names, looks } = useMemo(() => {
    const seats = Array.from({ length: live.seats }, (_, i) => room.seats[i])
    let n = 7
    const dice = () => (n = (n * 16807) % 2147483647) / 2147483647
    return { names: seats.map((s, i) => s?.name || `Seat ${i + 1}`), looks: seats.map((s) => s?.look || anyLook(dice)) }
  }, [live]) // eslint-disable-line react-hooks/exhaustive-deps

  const { canvas, turn, broken } = useScene((el, onLost) => {
    const made = makeScene(el, { live, looks, me, labels: labels.current, marks: marks.current, onHud: setHud, onLost })
    if (!made) return null
    scene.current = made
    if (me < 0) return () => { scene.current = null; made.dispose() }
    const steer = makeSteer(area.current)
    let raf = 0
    const ask = () => { raf = requestAnimationFrame(ask); made.want(steer) }
    raf = requestAnimationFrame(ask)
    return () => { cancelAnimationFrame(raf); steer.dispose(); made.dispose(); scene.current = null }
  }, [live, looks, me])

  if (broken) return <div className="roofs-lost">Your browser stopped drawing the roofs. Reload the page, or try another browser.</div>
  const home = hud?.home, won = hud?.leader >= 0 && hud.over
  return (
    <div className="marigold-mile" ref={area}>
      <canvas key={turn} ref={canvas} role="img" aria-label="The roofs and everybody who runs over them" />
      {names.map((name, i) => <span key={i} className="roofs-name" ref={(el) => { labels.current[i] = el }}>{name}</span>)}
      <div className={`roofs-top ${me < 0 ? 'is-watching' : ''}`}>
        {me >= 0 && hud && <b className="roofs-place" data-first={(hud.begun && hud.place === 1) || undefined}>{hud.begun ? <>{nth(hud.place)}<small>of {hud.of}</small></> : 'Ready'}</b>}
        <div className="roofs-way" role="img" aria-label={me >= 0 && hud ? `${nth(hud.place)} of ${hud.of}, ${hud.left} metres to go` : 'The way to the end'}>
          <i aria-hidden="true" />
          <div className="roofs-marks">{looks.map((look, i) => <span key={i} ref={(el) => { marks.current[i] = el }} className={i === me ? 'is-me' : ''}><Avatar look={look} size={i === me ? 34 : 26} crop="head" /></span>)}</div>
          <Flag size={18} aria-hidden="true" />
        </div>
        <span className="roofs-time">{hud?.ends >= 0 && !home ? <em>Ends in {hud.ends} s</em> : clock(home ? hud.time / 1000 : hud?.seconds ?? 0)}</span>
      </div>
      {hud && !hud.begun && me >= 0 && (
        <div className="roofs-hint">
          <p>Be the first at the marigold gate.</p>
          <ul className="for-keys"><li><kbd><ArrowLeft size={16} /></kbd><kbd><ArrowRight size={16} /></kbd>lane</li><li><kbd><ArrowUp size={16} /></kbd>jump</li><li><kbd><ArrowDown size={16} /></kbd>slide</li></ul>
          <ul className="for-touch"><li><ArrowLeft size={20} /><ArrowRight size={20} />lane</li><li><ArrowUp size={20} />jump</li><li><ArrowDown size={20} />slide</li></ul>
          <span className="for-keys">Or point at a lane with the mouse, click to jump, right click to slide.</span>
          <span className="for-touch">Swipe anywhere.</span>
        </div>
      )}
      {home && <p className="roofs-home"><b>{hud.place === 1 ? 'First!' : nth(hud.place)}</b>{(hud.time / 1000).toFixed(2)} s{hud.ends > 0 && hud.of > 1 && !hud.over ? <span>The others have {hud.ends} s left</span> : null}</p>}
      <p className="sr-only" aria-live="polite">{home ? `You are home, ${nth(hud.place)}, after ${(hud.time / 1000).toFixed(2)} seconds` : won ? `${names[hud.leader]} was first` : ''}</p>
      {hud && me < 0 && !hud.over && hud.watching >= 0 && (
        <Button className="roofs-watch" icon={<Eye size={18} />} onClick={() => scene.current?.watch()} aria-label={`Watching ${names[hud.watching]}. Watch the next one`}>Watching {names[hud.watching]}</Button>
      )}
    </div>
  )
}

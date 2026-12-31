// Tin Tanks on the page: the scene fills its parent, over it who has won how many rounds,
// the names above the others, and on a small screen the whole yard and two sticks.
import { useMemo, useRef, useState } from 'react'
import useSound from '../../../arcade/useSound'
import { anyLook } from '../../shared/look.js'
import useScene from '../useScene'
import makeScene, { COLORS } from './scene'
import makeSteer from './steer'
import './tin-tanks.css'

export default function View({ live, room, me }) {
  const area = useRef(null), map = useRef(null), bar = useRef(null), labels = useRef([]), drive = useRef(null), aim = useRef(null)
  const [hud, setHud] = useState(null)
  useSound()
  const { names, looks } = useMemo(() => {
    const seats = Array.from({ length: live.seats }, (_, i) => room.seats[i])
    let n = 7
    const dice = () => (n = (n * 16807) % 2147483647) / 2147483647
    return { names: seats.map((s, i) => s?.name || `Seat ${i + 1}`), looks: seats.map((s) => s?.look || anyLook(dice)) }
  }, [live]) // eslint-disable-line react-hooks/exhaustive-deps

  const { canvas, turn, broken } = useScene((el, onLost) => {
    const made = makeScene(el, { live, looks, me, labels: labels.current, bar, map: map.current, onHud: setHud, onLost })
    if (!made) return null
    if (me < 0) return () => made.dispose()
    const shows = (el, rests) => (s) => {
      if (!el.current) return
      el.current.classList.toggle('is-held', !!s)
      el.current.style.transform = s ? `translate(${s.x}px, ${s.y}px)` : rests ? '' : el.current.style.transform
      el.current.firstChild.style.transform = s ? `translate(${s.dx}px, ${s.dy}px)` : ''
    }
    const wish = makeSteer(area.current, { toFloor: made.toFloor, onStick: shows(drive, false), onAim: shows(aim, false) })
    let raf = 0, last = performance.now()
    const ask = (now) => { raf = requestAnimationFrame(ask); made.want(wish, Math.min(0.1, Math.max(0, (now - last) / 1000))); last = now }
    raf = requestAnimationFrame(ask)
    return () => { cancelAnimationFrame(raf); wish.dispose(); made.dispose() }
  }, [live, looks, me])

  if (broken) return <div className="tanks-lost">Your browser stopped drawing the yard. Reload the page, or try another browser.</div>
  const says = !hud ? '' : hud.won === -1 ? 'Nobody has this round' : hud.won >= 0 ? (hud.won === me ? 'This round is yours' : `${names[hud.won]} has this round`) : hud.ready ? `Round ${hud.round}` : ''
  return (
    <div className={`tin-tanks${hud?.close ? ' is-near' : ''}`} ref={area}>
      <canvas key={turn} ref={canvas} className="tanks-scene" role="img" aria-label="The sandbox with its walls and the tanks" />
      {names.map((name, i) => <span key={i} className="tanks-name" ref={(el) => { labels.current[i] = el }}><i style={{ background: COLORS[i] }} />{name}</span>)}
      {hud && (
        <div className="tanks-top" ref={bar}>
          <b>First to {hud.goal}</b>
          {hud.list.map((t, i) => t.on ? (
            <span key={i} className={`tanks-score${t.in ? '' : ' is-out'}${i === me ? ' is-me' : ''}`} style={{ '--ink': COLORS[i] }} role="img" aria-label={`${i === me ? 'You' : names[i]}: ${t.wins} of ${hud.goal} rounds${t.in ? t.lid ? '' : ', the lid is off' : ', out of this round'}`}>
              <i />{Array.from({ length: hud.goal }, (_, n) => <u key={n} className={n < t.wins ? 'is-won' : ''} />)}
            </span>
          ) : null)}
        </div>
      )}
      <canvas ref={map} className="tanks-map" aria-hidden="true" />
      {hud && hud.round === 1 && !hud.begun && me >= 0 && (
        <p className="tanks-hint">
          The first hit takes your lid, the second takes you out. Marbles come back from a wall twice.
          <span className="for-keys">WASD or arrows to drive, the mouse aims and fires. Without a mouse: Q and E, and Space.</span>
          <span className="for-touch">Left thumb drives. Pull with the right one to aim and let go to fire.</span>
        </p>
      )}
      <p className="tanks-says" aria-live="polite">{says}</p>
      {hud?.closing && <p className="tanks-closing">The fence is moving in</p>}
      <div className="tanks-stick" ref={drive} aria-hidden="true"><i /></div>
      <div className="tanks-stick is-aim" ref={aim} aria-hidden="true"><i /></div>
    </div>
  )
}

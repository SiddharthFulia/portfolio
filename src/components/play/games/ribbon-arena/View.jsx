// Ribbon Arena on the page: the stage fills its parent, over it the time, who
// leads, and the names above the ribbons.
import { useEffect, useRef, useState } from 'react'
import { Bot, Zap } from 'lucide-react'
import Button from '../../../ui/Button'
import { COLORS } from './ribbon'
import makeScene from './scene'
import './ribbon-arena.css'

const clock = (s) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`

export default function View({ live, room, me }) {
  const canvas = useRef(null), labels = useRef([]), scene = useRef(null)
  const [hud, setHud] = useState(null), [plus, setPlus] = useState(0), [lost, setLost] = useState(false)
  const names = room.seats.map((s, i) => ({ name: s?.name || `Seat ${i + 1}`, bot: s?.bot }))

  useEffect(() => {
    const made = makeScene(canvas.current, {
      live, me, labels: labels.current,
      onHud: (h) => (h.plus ? setPlus((n) => n + 1) : setHud(h)),
      onLost: () => setLost(true),
    })
    if (!made) { setLost(true); return undefined }
    scene.current = made
    return () => { scene.current = null; made.dispose() }
  }, [live, me])

  if (lost) return <div className="ribbon-lost">The picture could not be drawn here. Reload the page to try again.</div>
  const list = hud?.list.filter((p) => room.seats[p.seat] || p.points) ?? [], place = list.findIndex((p) => p.seat === me) + 1
  return (
    <div className="ribbon-arena">
      <canvas ref={canvas} aria-label="Ribbon Arena" />
      {names.map((n, i) => (
        <span key={i} className="ribbon-name" ref={(el) => { labels.current[i] = el }} style={{ '--of': COLORS[i] }}>{n.bot ? <Bot size={12} aria-label="Computer" /> : null}{n.name}</span>
      ))}
      {hud && (
        <>
          <div className={`ribbon-time${hud.left <= 10 ? ' is-short' : ''}`} role="timer">{clock(hud.left)}</div>
          <ol className="ribbon-board">
            {list.map((p, i) => (
              <li key={p.seat} className={`${p.seat === me ? 'is-me' : ''}${i > 2 && p.seat !== me ? ' is-low' : ''}${p.on ? '' : ' is-out'}`} style={{ '--of': COLORS[p.seat] }}>
                <i aria-hidden="true" />{i + 1}<b>{names[p.seat].name}</b><span>{p.points}</span>
              </li>
            ))}
          </ol>
          {hud.out && <p className="ribbon-out">Back in a moment{place ? `, you are in place ${place}` : ''}</p>}
        </>
      )}
      {plus > 0 && <span key={plus} className="ribbon-plus" aria-live="polite">+10</span>}
      {me >= 0 && (
        <Button className="ribbon-rush" aria-label="Rush" icon={<Zap size={26} />} onPointerDown={() => scene.current?.rush(true)} onPointerUp={() => scene.current?.rush(false)} onPointerLeave={() => scene.current?.rush(false)} onContextMenu={(e) => e.preventDefault()} />
      )}
    </div>
  )
}

// What stands around a running game: who plays, how the line is, reactions and the
// way out. The game fills the rest; on a phone that is nearly the whole screen.
import { lazy, Suspense, useEffect, useState } from 'react'
import { Modal } from 'antd'
import { LogOut, Volume2, VolumeX } from 'lucide-react'
import useSound from '../../arcade/useSound'
import { Button } from '../../ui'
import Avatar from '../characters/AvatarPicture'
import { VIEWS } from '../games'
import { pingNow, serverTick, useRooms } from '../net/link'
import { GAMES } from '../shared/games/list.js'
import { Bubbles, SayButton } from './Say'
import { Asks } from './Side'
import { TurnButton } from './Turn'

// The frame of the table games draws clocks, names and the board (../tables/Table.jsx).
const Board = lazy(Object.values(import.meta.glob('../tables/Table.jsx'))[0] ?? (() => Promise.resolve({ default: () => null })))

function Line({ live }) {
  const { line } = useRooms(), [ms, setMs] = useState(() => pingNow().ping)
  useEffect(() => { const t = setInterval(() => setMs(pingNow().ping), 1000); return () => clearInterval(t) }, [])
  const on = line === 'on', color = !on ? '#f0506e' : ms < 90 ? '#35c98a' : ms < 180 ? '#f0b02e' : '#f4772a'
  return (
    <span className="frame-net" style={{ '--net': color }} title={on ? `${ms} ms to the server and back` : 'No line'}>
      <i aria-hidden />{on ? <b>{ms} ms</b> : 'No line'}{on && live && <span>128 steps a second</span>}
    </span>
  )
}

function Countdown({ at }) {
  const left = () => { const t = serverTick(); return t == null ? null : (at - t) / 128 }
  const [s, setS] = useState(left)
  useEffect(() => { const t = setInterval(() => setS(left()), 60); return () => clearInterval(t) }, [at]) // eslint-disable-line react-hooks/exhaustive-deps
  const n = s == null || s > 3.2 || s < -0.7 ? null : s > 0 ? Math.ceil(Math.min(s, 3)) : 'Go!'
  return <div className="count" role="timer" aria-live="assertive">{n && <b key={n}>{n}</b>}</div>
}

export default function Frame({ room, me, live, table, look, away, bubbles, onEnd, onLeave }) {
  const g = GAMES[room.game], isLive = g.kind === 'live', View = VIEWS[room.game], playing = me >= 0 && room.status !== 'result', [sound, toggleSound] = useSound(), Speaker = sound ? Volume2 : VolumeX
  useEffect(() => { const { overflow } = document.documentElement.style; document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = overflow } }, [])
  const leave = () => {
    if (!playing) { onLeave(); return }
    Modal.confirm({
      title: 'Leave the game?', content: g.seats.length > 1 ? 'The others play on without you.' : 'The other one wins, and your seat is free.',
      okText: 'Leave', okButtonProps: { danger: true }, cancelText: 'Stay', focusable: { autoFocusButton: 'cancel' }, centered: true, onOk: onLeave,
    })
  }
  // After a press with the mouse the keys belong to the game again; who goes by keyboard stays on the button.
  const letGo = (e) => { if (isLive && e.detail) e.target.closest?.('button')?.blur() }
  const gone = room.seats.filter((s) => s && away(s.pid) != null)
  return (
    <div className="frame room">
      <header className="frame-bar" onClick={letGo}>
        <Button variant="bare" className="frame-button" aria-label="Leave" title="Leave" onClick={leave}><LogOut size={19} aria-hidden /></Button>
        <h1 className="sr-only">{g.name}</h1>
        <div className="frame-people">
          {gone.length > 0 ? <p role="status" className="truncate text-sm">{gone[0].name}'s line is gone, comes back within {away(gone[0].pid)} s</p>
            : isLive ? room.seats.filter(Boolean).map((s, _, all) => <span key={s.pid} className="frame-person" data-whole={(all.length < 3 && s.name.length < 6) || undefined}><Avatar look={s.look} size={34} crop="head" /><span>{s.name}</span></span>)
              : <span className="truncate text-sm font-semibold">{g.name}</span>}
        </div>
        <Line live={isLive} />
        <TurnButton game={room.game} />
        <Button variant="bare" className="frame-button" aria-label="Sound" aria-pressed={sound} title={sound ? 'Sound is on' : 'Sound is off'} onClick={toggleSound}><Speaker size={20} aria-hidden /></Button>
        <SayButton look={look} />
      </header>
      <div className="frame-game">
        <Suspense fallback={null}>
          {isLive ? live && View && <View live={live} room={room} me={me} />
            : table && <Board room={room} table={table} me={me} figure={(seat) => room.seats[seat] && <Avatar look={room.seats[seat].look} size="100%" crop="bust" live react={bubbles.filter((b) => b.seat === seat && b.move).map((b) => ({ name: b.move, n: b.i }))[0]} />}><Button variant="primary" className="!min-h-[44px]" onClick={onEnd}>To the podium</Button></Board>}
        </Suspense>
        {room.status === 'countdown' && <Countdown at={room.at} />}
        <Bubbles list={bubbles} />
      </div>
      {room.asks?.length > 0 && <div className="frame-asks"><Asks asks={room.asks} /></div>}
    </div>
  )
}

// The seats of a room as a list, below the picture: who sits there, who is ready,
// what the host can do about it.
import { useEffect, useRef } from 'react'
import { Dropdown } from 'antd'
import { Armchair, Check, Cpu, Crown, EyeOff, MoreHorizontal } from 'lucide-react'
import { Button } from '../../ui'
import { LEVELS } from '../lobby/say'
import { rooms } from '../net/link'

const Tag = ({ Icon, children }) => <span className="inline-flex items-center gap-1 rounded-full border border-line-strong px-2 py-0.5 text-xs text-ink-2">{Icon && <Icon size={12} aria-hidden />}{children}</span>

function Person({ p, seat, room, away, isHidden, onHide }) {
  const host = room.you === room.host, mine = p.pid === room.you, bot = p.bot > 0, secs = away(p.pid)
  const can = [
    host && !mine && !bot && { key: 'hand', label: 'Make them the host', onClick: () => rooms.hand(p.pid) },
    host && !mine && { key: 'kick', label: bot ? 'Take the computer away' : 'Remove from the room', danger: true, onClick: () => (bot ? rooms.dropBot(seat) : rooms.kick(p.pid)) },
    !mine && !bot && { key: 'hide', label: isHidden(p.pid) ? 'Show them again' : 'Hide for me', onClick: () => onHide(p.pid) },
  ].filter(Boolean)
  const says = secs != null ? `The line is gone, comes back within ${secs} s` : bot ? `Level: ${LEVELS.find((l) => l.key === p.bot)?.label.toLowerCase() ?? 'good'}` : p.ready ? 'Ready' : room.status === 'result' ? 'Looks at the result' : 'Not ready yet'
  return (
    <li className="seat" data-ready={p.ready || bot || undefined} data-away={secs != null || undefined}>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <b className="min-w-0 truncate font-semibold text-ink-1">{p.name}</b>
          {p.ms != null && <span className="text-xs tabular-nums text-ink-2" title={`${p.ms} ms to the server and back`}>{p.ms} ms</span>}
          {mine && <Tag>You</Tag>}
          {p.pid === room.host && <Tag Icon={Crown}>Host</Tag>}
          {bot && <Tag Icon={Cpu}>Computer</Tag>}
          {p.hidden && <Tag Icon={EyeOff}>Hidden</Tag>}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-2">{p.ready && !bot && secs == null && <Check size={15} aria-hidden className="text-[var(--ok)]" />}{says}{p.wins > 0 && `, ${p.wins} ${p.wins === 1 ? 'win' : 'wins'}`}</p>
      </div>
      {can.length > 0 && <Dropdown trigger={['click']} placement="bottomRight" menu={{ items: can }}><Button variant="bare" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-ink-1/10 hover:text-ink-1" aria-label={`More about ${p.name}`}><MoreHorizontal size={19} aria-hidden /></Button></Dropdown>}
    </li>
  )
}

/** `noBot`: why the computer can't sit down { say }. The first free seat says it, there it would have sat. */
export default function Seats({ room, away, noBot, isHidden, onHide }) {
  const host = room.you === room.host, mine = room.seats.findIndex((s) => s?.pid === room.you), first = room.seats.indexOf(null), why = useRef(null)
  useEffect(() => { why.current?.scrollIntoView({ block: 'nearest' }) }, [noBot])
  return (
    <ul className="grid gap-2 sm:grid-cols-2" aria-label="Seats">
      {room.seats.map((p, i) => (p ? <Person key={p.pid} {...{ p, seat: i, room, away, isHidden, onHide }} /> : (
        <li key={`free ${i}`} className="seat seat-free flex-wrap">
          <span className="flex min-w-0 flex-1 items-center gap-2 text-sm text-ink-2"><Armchair size={18} aria-hidden />Free seat</span>
          {mine < 0 && <Button className="!min-h-[44px]" onClick={() => rooms.sit(i)}>Sit down</Button>}
          {host && (
            <Dropdown trigger={['click']} placement="bottomRight" menu={{ items: LEVELS.map((l) => ({ key: l.key, label: `Plays ${l.label.toLowerCase()}`, onClick: () => rooms.addBot(l.key) })) }}>
              <Button className="!min-h-[44px]" icon={<Cpu size={16} aria-hidden />}>Add the computer</Button>
            </Dropdown>
          )}
          {noBot && i === first && <p ref={why} role="alert" className="basis-full scroll-mb-32 pb-1 text-sm text-ink-1">{noBot.say}</p>}
        </li>
      )))}
    </ul>
  )
}

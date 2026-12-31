// What stands beside the table: people who ask to come in, the link, the rules of this room.
import { useState } from 'react'
import { Check, Copy, DoorOpen, Lock, Share2 } from 'lucide-react'
import { notice } from '../../../lib/notice'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { Button } from '../../ui'
import Avatar from '../characters/AvatarPicture'
import { linkTo, optionName, optionsLine, optionValue } from '../lobby/say'
import { rooms } from '../net/link'
import { GAMES } from '../shared/games/list.js'

export const wish = (ask) => (ask.watch ? 'wants to watch' : 'wants to play')
/** Somebody stands at the door of a closed room. Only the host gets these. */
export function Asks({ asks }) {
  if (!asks?.length) return null
  return (
    <ul className="space-y-2" aria-live="polite">
      {asks.map((a) => (
        <li key={a.pid} className="ask">
          <Avatar look={a.look} size={56} crop="bust" pose={{ move: 'stand', react: 'wave', at: 0.95 }} />
          <p className="min-w-[120px] flex-1 text-sm text-ink-1"><b className="font-semibold">{a.name}</b> {wish(a)}</p>
          <Button variant="primary" className="!min-h-[44px]" onClick={() => rooms.answer(a.pid, true)}>Let them in</Button>
          <Button className="!min-h-[44px]" onClick={() => rooms.answer(a.pid, false)}>No</Button>
        </li>
      ))}
    </ul>
  )
}

export function Invite({ room, code }) {
  const [done, setDone] = useState(false), link = linkTo(code), game = GAMES[room.game].name
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setDone(true); setTimeout(() => setDone(false), 2000) } catch { notice.info(`Copy this link: ${link}`, { duration: 0 }) }
  }
  const share = () => navigator.share({ title: game, text: `Come and play ${game} with me`, url: link }).catch(() => {})
  return (
    <section className="luxe-card p-5" aria-label="Invite somebody">
      <h2 className="flex items-center gap-2 text-h3 text-ink-1">{room.isOpen ? <DoorOpen size={18} aria-hidden /> : <Lock size={17} aria-hidden />}{room.isOpen ? 'The door is open' : 'The door is closed'}</h2>
      <p className="mt-1 text-sm text-ink-2">{room.isOpen ? 'Everybody sees this table in the lobby. You can also send the link.' : 'Only who has the link finds this table, and the host lets them in.'}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button className="!min-h-[44px] flex-1" icon={done ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} onClick={copy}>{done ? 'Copied' : 'Copy the link'}</Button>
        {typeof navigator.share === 'function' && <Button className="!min-h-[44px] flex-1" icon={<Share2 size={16} aria-hidden />} onClick={share}>Share</Button>}
      </div>
      {room.isOpen && <p className="mt-3 text-sm text-ink-2">Code <b className="select-all font-mono text-base tracking-[0.12em] text-ink-1">{room.id}</b></p>}
    </section>
  )
}

const Row = ({ label, ...rail }) => <div><h3 className="mb-1.5 text-sm text-ink-2">{label}</h3><CategoryRail label={label} small marks={false} {...rail} /></div>

export function Rules({ room }) {
  const g = GAMES[room.game], host = room.you === room.host, taken = room.seats.filter(Boolean).length
  if (!host) {
    return (
      <section className="luxe-card p-5" aria-label="This table">
        <h2 className="text-h3 text-ink-1">{g.name}</h2>
        <p className="mt-1 text-sm text-ink-2">{g.goal}</p>
        {optionsLine(room.options) && <p className="mt-2 text-sm text-ink-2">{optionsLine(room.options)}. The host can change this.</p>}
      </section>
    )
  }
  return (
    <section className="luxe-card space-y-4 p-5" aria-label="Your table">
      <div><h2 className="text-h3 text-ink-1">Your table</h2><p className="mt-1 text-sm text-ink-2">{g.goal}</p></div>
      {g.seats.length > 1 && <Row label="Seats" value={room.seats.length} onChange={(seats) => rooms.set({ seats })} options={[...g.seats].sort((a, b) => a - b).map((n) => ({ key: n, label: `${n}`, disabled: n < taken }))} cell={40} />}
      {Object.entries(g.options).map(([key, values]) => (
        <Row key={key} label={optionName(key)} value={room.options[key]} onChange={(v) => rooms.set({ options: { ...room.options, [key]: v } })} options={(typeof values[0] === 'number' ? [...values].sort((a, b) => a - b) : values).map((v) => ({ key: v, label: optionValue(key, v) }))} cell={typeof values[0] === 'number' ? 52 : 96} />
      ))}
      <Row label="Door" value={room.isOpen ? 'open' : 'closed'} onChange={(v) => rooms.set({ isOpen: v === 'open' })} options={[{ key: 'open', label: 'Open to all' }, { key: 'closed', label: 'Only with the link' }]} cell={110} />
      <Row label="Watching" value={room.watch ? 'yes' : 'no'} onChange={(v) => rooms.set({ watch: v === 'yes' })} options={[{ key: 'yes', label: 'Allowed' }, { key: 'no', label: 'Not allowed' }]} cell={90} />
    </section>
  )
}

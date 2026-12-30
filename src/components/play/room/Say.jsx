// Reactions and sentences. A reaction is shown by the own character: they wave,
// laugh, clap. Sentences are fixed, so nobody can write anything ugly.
//
//   <SayBar look={me.look} />            eight little pictures and the sentences
//   <Bubbles said room />                what was said in the last seconds, for the corner of a game
import { useEffect, useRef, useState } from 'react'
import { Popover } from 'antd'
import { MessageCircle } from 'lucide-react'
import { Button } from '../../ui'
import Avatar from '../characters/AvatarPicture'
import { rooms } from '../net/link'
import { REACTIONS, SAYINGS, SENTENCES } from '../shared/protocol.js'

const NAMES = { wave: 'Wave', laugh: 'Laugh', wow: 'Wow', heart: 'A heart', clap: 'Clap', cry: 'Cry', fire: 'Yes!', think: 'Think' }
const DID = { wave: 'waves', laugh: 'laughs', wow: 'is amazed', heart: 'sends a heart', clap: 'claps', cry: 'cries', fire: 'is on fire', think: 'thinks' }
export const Mood = ({ look, name, size }) => <Avatar look={look} size={size} crop="bust" turn={-0.12} pose={{ move: 'stand', react: name, at: 0.95 }} />

export function SayBar({ look, className = '' }) {
  const [wait, setWait] = useState(false)
  const say = (what) => { rooms.say(SAYINGS.indexOf(what)); setWait(true); setTimeout(() => setWait(false), 900) }
  return (
    <div className={className}>
      <div role="group" aria-label="Reactions" className="grid grid-cols-4 gap-1.5 min-[420px]:grid-cols-8">
        {REACTIONS.map((r) => (
          <Button key={r} variant="bare" disabled={wait} onClick={() => say(r)} aria-label={NAMES[r]} title={NAMES[r]} className="say-face"><Mood look={look} name={r} size={46} /></Button>
        ))}
      </div>
      <div role="group" aria-label="Sentences" className="mt-2 flex flex-wrap gap-1.5">
        {SENTENCES.map((s) => <Button key={s} variant="bare" disabled={wait} onClick={() => say(s)} className="say-words">{s}</Button>)}
      </div>
    </div>
  )
}

/** The same behind one button, for the frame of a game. */
export function SayButton({ look }) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen} trigger="click" placement="bottomRight" destroyTooltipOnHide content={<div className="w-[min(420px,calc(100vw-48px))]" onClick={() => setOpen(false)}><SayBar look={look} /></div>}>
      <Button variant="bare" className="frame-button" aria-label="Say something" title="Say something"><MessageCircle size={20} aria-hidden /></Button>
    </Popover>
  )
}

const LASTS = 3600
/** The last things said, each for a few seconds: { i, seat, pid, name, look, what }. */
export function useSaid(said, room, isHidden) {
  const [list, setList] = useState([]), at = useRef(room)
  at.current = room
  useEffect(() => {
    if (!said || !at.current || isHidden(said.who)) return undefined
    const { seats, watchers } = at.current, seat = seats.findIndex((s) => s?.pid === said.who), who = seats[seat] ?? watchers.find((w) => w.pid === said.who), what = SAYINGS[said.n]
    if (!who || !what) return undefined
    setList((l) => [...l.filter((s) => s.pid !== said.who).slice(-3), { i: said.i, seat, pid: said.who, name: who.name, look: who.look, what, move: REACTIONS.includes(what) ? what : null }])
    const t = setTimeout(() => setList((l) => l.filter((s) => s.i !== said.i)), LASTS)
    return () => clearTimeout(t)
  }, [said?.i]) // eslint-disable-line react-hooks/exhaustive-deps
  return list
}
export const inWords = ({ name, what, move }) => (move ? `${name} ${DID[move]}` : `${name}: ${what}`)

export function Bubbles({ list }) {
  return (
    <ul className="bubbles" aria-live="polite">
      {list.map((s) => (
        <li key={s.i} className="bubble">
          {s.look && (s.move ? <Mood look={s.look} name={s.move} size={52} /> : <Avatar look={s.look} size={40} crop="head" />)}
          <span>{s.move ? <b>{inWords(s)}</b> : <><b>{s.name}</b> {s.what}</>}</span>
        </li>
      ))}
    </ul>
  )
}

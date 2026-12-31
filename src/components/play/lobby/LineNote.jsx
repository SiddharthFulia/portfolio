// What stands here while there is no connection to the rooms, and why.
import { useEffect, useState } from 'react'
import { DoorClosed, PlugZap, RefreshCw, WifiOff } from 'lucide-react'
import { Button, ButtonLink } from '../../ui'
import { rooms } from '../net/link'

const NOTES = {
  connecting: { title: 'Turning on the lights', text: 'This takes a moment.', Icon: PlugZap },
  lost: { title: 'The line is gone', text: 'We keep trying. If you had a seat, it stays yours for 30 seconds.', Icon: PlugZap, action: 'Try now' },
  offline: { title: 'You are offline', text: 'The rooms are back as soon as you are. If you had a seat, it stays yours for 30 seconds.', Icon: WifiOff, action: 'Try now' },
  off: { title: 'The rooms are closed at the moment', text: 'They open again soon. The games against the computer are open all the time.', Icon: DoorClosed, to: '/codex', action: 'Try again' },
  many: { title: 'You have the rooms open many times', text: 'Close another tab or window first, then this one can come in.', Icon: DoorClosed, action: 'Try again' },
  busy: { title: 'Too many tries at once', text: 'Many people come from your network at the moment. Wait a little, we keep trying.', Icon: DoorClosed, action: 'Try again' },
  old: { title: 'There is a newer version of this page', text: 'Load it again and you can come in.', Icon: RefreshCw, action: 'Load again' },
}

export default function LineNote({ line, className = '' }) {
  const [slow, setSlow] = useState(false), [trying, setTrying] = useState(false), kind = line === 'idle' ? 'connecting' : line, note = NOTES[kind]
  useEffect(() => { setSlow(false); const t = setTimeout(() => setSlow(true), 700); return () => clearTimeout(t) }, [kind])
  // Most tries are over in a moment. The press shall be felt all the same.
  useEffect(() => { if (!trying) return; const t = setTimeout(() => setTrying(false), 900); return () => clearTimeout(t) }, [trying])
  if (!note || (kind === 'connecting' && !slow)) return null
  const { Icon } = note, act = kind === 'old' ? () => window.location.reload() : () => { setTrying(true); rooms.now() }
  return (
    <div role="status" className={`luxe-card flex flex-wrap items-center gap-4 p-5 ${className}`}>
      <Icon size={26} aria-hidden className="shrink-0 text-accent" />
      <div className="min-w-[200px] flex-1">
        <p className="font-semibold text-ink-1">{note.title}</p>
        <p className="mt-0.5 text-sm text-ink-2">{note.text}</p>
      </div>
      {note.action && (
        <div className="flex flex-wrap gap-3">
          <Button className="!min-h-[44px]" loading={trying} onClick={act}>{note.action}</Button>
          {note.to && <ButtonLink to={note.to} className="!min-h-[44px]">To the games</ButtonLink>}
        </div>
      )}
    </div>
  )
}

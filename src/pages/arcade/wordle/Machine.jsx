// The front of the ticket machine: the slip of paper it answers on, its keys,
// and at the end of a word the ticket. The housing around them is painted
// (scene.js).

import { useEffect, useRef } from 'react'
import { Delete } from 'lucide-react'
import NewBest from '../../../components/arcade/NewBest'
import { Button } from '../../../components/ui'

const ROWS = [[...'qwertyuiop'], [...'asdfghjkl'], ['enter', ...'zxcvbnm', 'back']]
export const MARK_WORDS = { g: 'right spot', y: 'wrong spot', x: 'not in the word' }
const NAMES = { enter: 'Enter', back: 'Delete letter' }

// A key acts when it is pressed, not when it is let go, so fast fingers never
// lose a letter. Delete goes on while it is held.
export function Keys({ marks, ready, onKey }) {
  const press = useRef(onKey), held = useRef(0)
  press.current = onKey
  const letGo = () => clearTimeout(held.current)
  useEffect(() => letGo, [])
  const down = (k) => {
    letGo()
    press.current(k)
    if (k !== 'back') return
    const again = () => { press.current(k); held.current = setTimeout(again, 85) }
    held.current = setTimeout(again, 420)
  }
  return (
    <div className="wd-keys" onPointerUp={letGo} onPointerCancel={letGo} onPointerLeave={letGo} onContextMenu={(e) => e.preventDefault()}>
      {ROWS.map((row, i) => (
        <div key={i} data-middle={i === 1 || undefined}>
          {row.map((k) => (
            <Button
              key={k}
              variant="bare"
              className="wd-key"
              data-kind={NAMES[k] ? k : undefined}
              data-mark={marks[k]}
              data-ready={(k === 'enter' && ready) || undefined}
              aria-label={NAMES[k] ?? `${k}${marks[k] ? `, ${MARK_WORDS[marks[k]]}` : ''}`}
              onPointerDown={(e) => { if (e.button === 0) down(k) }}
              onClick={(e) => { if (e.detail === 0) press.current(k) }}
            >
              <span>{k === 'back' ? <Delete size={22} aria-hidden="true" /> : k === 'enter' ? 'Enter' : k}<Sign mark={marks[k]} /></span>
            </Button>
          ))}
        </div>
      ))}
    </div>
  )
}

function Sign({ mark }) {
  if (mark !== 'g' && mark !== 'y') return null
  return <svg viewBox="-6 -6 12 12" aria-hidden="true"><path d={mark === 'g' ? 'M-4 .4L-1 3.4L4.2 -3.2' : 'M-4.6 0H4.6M-2.2 -2.5L-4.7 0L-2.2 2.5M2.2 -2.5L4.7 0L2.2 2.5'} /></svg>
}

// What the machine has to say comes out of the slot on a slip of paper.
export const Slip = ({ says }) => (
  <p role="status" className="wd-slip">{says && <span key={says.id} data-no={says.no || undefined}>{says.text}</span>}</p>
)

export const Ticket = ({ won, title, text, children }) => (
  <div className="wd-ticket" data-won={won || undefined}>
    <div className="wd-paper">
      <NewBest row />
      <div role="status">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className="wd-act">{children}</div>
    </div>
  </div>
)

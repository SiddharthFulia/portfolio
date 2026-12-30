// The cells of the board: buttons without a look of their own, for fingers,
// keys and screen readers. What one sees under them the painter draws.

import { memo, useEffect, useRef, useState } from 'react'
import useGameKeys from '../../../components/arcade/useGameKeys'
import { neighboursOf } from './board'
import Field from './Field'

const HOLD_MS = 380

export default function Court({ game, over, paused, time, record, hands, onAgain }) {
  const { size: { w, h }, board, open, flags, status, hit } = game
  const grid = useRef(null), painter = useRef(null)
  const [at, setAt] = useState(-1) // the cell Tab lands on
  const [tool, setTool] = useState('open') // what a tap does
  const home = at >= 0 && at < w * h ? at : Math.floor(h / 2) * w + Math.floor(w / 2)
  const hold = useRef({})
  const cellOf = (e) => { const el = e.target.closest?.('[data-i]'); return el ? Number(el.dataset.i) : -1 }

  // The first move of a game is never a flag by mistake.
  const fresh = status === 'ready' && !flags.some(Boolean)
  useEffect(() => { if (fresh) setTool('open') }, [fresh])

  useGameKeys((key, e) => {
    const step = { arrowup: -w, arrowdown: w, arrowleft: -1, arrowright: 1 }[key]
    const now = cellOf(e)
    if (key === 'f' && now >= 0) hands.flag(now)
    if (!step || over) return
    e.preventDefault()
    const x = home % w
    const stay = now < 0 || (step === -1 && x === 0) || (step === 1 && x === w - 1) || home + step < 0 || home + step >= w * h
    grid.current.querySelector(`[data-i="${stay ? home : home + step}"]`)?.focus()
  })

  // A slab gives way under the finger. Under a number all that would open do.
  const press = (i) => {
    hold.current.at = i
    painter.current?.press(i < 0 || over ? [] : open[i] ? (board[i] > 0 ? neighboursOf(w, h)[i] : []) : tool === 'flag' && hold.current.type === 'touch' ? [] : [i])
  }
  const letGo = () => { clearTimeout(hold.current.timer); painter.current?.press([]) }

  const on = {
    onFocus: (e) => setAt(cellOf(e)),
    onContextMenu: (e) => {
      e.preventDefault()
      const { type, right } = hold.current
      hold.current.right = false
      if (type !== 'touch' && !right && cellOf(e) >= 0) hands.flag(cellOf(e)) // the menu key
    },
    onDoubleClick: (e) => hands.digAround(cellOf(e)),
    onPointerDown: (e) => {
      const i = cellOf(e)
      clearTimeout(hold.current.timer)
      hold.current = { type: e.pointerType, right: e.button === 2 }
      if (i < 0) return
      if (e.button === 2) { hands.flag(i); return }
      if (e.button === 0) press(i)
      if (e.pointerType !== 'mouse') hold.current.timer = setTimeout(() => { hold.current.done = true; painter.current?.press([]); hands.flag(i) }, HOLD_MS)
    },
    onMouseDown: (e) => { if ((e.buttons & 3) === 3) { press(cellOf(e)); hands.digAround(cellOf(e)) } },
    onPointerMove: (e) => {
      if (e.pointerType !== 'mouse') return
      const i = cellOf(e)
      painter.current?.hover(over ? -1 : i)
      if (e.buttons && i !== hold.current.at) press(-1)
    },
    onPointerLeave: () => { painter.current?.hover(-1); letGo() },
    onPointerUp: letGo,
    onPointerCancel: letGo,
    onTouchStart: (e) => { if (e.touches.length > 1) letGo() }, // two fingers zoom
    onClick: (e) => {
      const i = cellOf(e), touch = hold.current.type === 'touch' && e.detail > 0
      if (i < 0 || hold.current.done) { hold.current.done = false; return } // that was a long press
      if (open[i]) { if (touch || e.detail === 0) hands.digAround(i) } // a tap, or Enter
      else if (touch && tool === 'flag') hands.flag(i)
      else hands.dig(i)
    },
  }
  useEffect(() => () => clearTimeout(hold.current.timer), [])

  return (
    <Field game={game} over={over} paused={paused} time={time} record={record} onAgain={onAgain} painter={painter} tool={tool} onTool={setTool}>
      <div ref={grid} role="group" aria-label={`Minefield, ${w} by ${h}`} className="ms-grid" style={{ gridTemplateColumns: `repeat(${w}, var(--cell))` }} {...on}>
        {Array.from(open, (isOpen, i) => {
          const mine = over && board?.[i] === -1, value = isOpen ? board[i] : 0
          const says = i === hit ? 'mine that went up' : isOpen ? value || 'empty' : mine && flags[i] !== 1 ? 'mine' : flags[i] === 1 ? (status === 'over' && !mine ? 'wrong flag' : 'flag') : flags[i] ? 'question mark' : 'closed'
          return <Cell key={i} i={i} name={`Row ${Math.floor(i / w) + 1}, column ${(i % w) + 1}, ${says}`} tab={i === home} />
        })}
      </div>
    </Field>
  )
}

const Cell = memo(function Cell({ i, name, tab }) {
  return <button type="button" data-i={i} tabIndex={tab ? 0 : -1} aria-label={name} className="ms-cell" />
})

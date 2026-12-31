// What was chosen from a list: beside it where there is room, over it on a narrow window,
// with a way back. There it is a <dialog>, so the browser keeps the focus in it, gives it
// back afterwards and closes it on Escape.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { LeftOutlined } from '@ant-design/icons'
import { Button } from '../../ui'

export default function Beside({ wide, open, onBack, back, label, children }) {
  const box = useRef(null), last = useRef(null)
  if (open) last.current = children
  useEffect(() => {
    const el = box.current
    if (!el) return
    if (open && !el.open) { el.showModal(); el.scrollTop = 0 } else if (!open && el.open) el.close()
  }, [open, wide])
  if (wide) return <section aria-label={label} className="hs-panel hs-beside" data-lenis-prevent>{children}</section>
  return createPortal(
    <dialog ref={box} className="hs hs-over" aria-label={label} data-lenis-prevent onCancel={(e) => { e.preventDefault(); onBack() }}>
      <Button variant="bare" className="hs-back" onClick={onBack}><LeftOutlined aria-hidden />{back}</Button>
      {/* What was there stays in it while it slides away. */}
      {open ? children : last.current}
    </dialog>, document.body)
}

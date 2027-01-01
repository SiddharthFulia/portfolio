// What was chosen from a list: beside it where there is room, over it on a narrow window,
// with a way back. There it is a <dialog>, so the browser keeps the focus in it, gives it
// back afterwards and closes it on Escape. It is above everything else on the page, so a
// question that is asked meanwhile has to stand in it (`getContainer`). `sheet`: there it comes up
// from below and leaves a strip of the page in sight, for something short.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Modal } from 'antd'
import { LeftOutlined } from '@ant-design/icons'
import { Button } from '../../ui'

/** Where a question belongs that is asked from in here. In a sheet that is closed nobody would see it. */
export const overIt = () => document.querySelector('dialog.hs-over[open]') ?? document.body

export default function Beside({ wide, open, onBack, back, label, sheet, children }) {
  const box = useRef(null), last = useRef(null)
  if (open) last.current = children
  /** Takes back a question that is still open, and says whether there was one. That of care/Question.jsx closes itself on Escape. */
  const unask = () => { if (box.current.querySelector('.cr-modal')?.getClientRects().length) return true; const asked = !!box.current.querySelector('.ant-modal-confirm'); if (asked) Modal.destroyAll(); return asked }
  useEffect(() => {
    const el = box.current
    if (!el) return
    if (open && !el.open) { el.showModal(); el.scrollTop = 0 } else if (!open && el.open) { unask(); el.close() }
  }, [open, wide])
  if (wide) return <section aria-label={label} className="hs-panel hs-beside" data-lenis-prevent>{children}</section>
  return createPortal(
    <dialog ref={box} className="hs hs-over" data-sheet={sheet || undefined} aria-label={label} data-lenis-prevent onClick={(e) => { if (sheet && e.target === box.current && e.clientY < box.current.getBoundingClientRect().top) onBack() }} onCancel={(e) => { e.preventDefault(); if (!unask()) onBack() }}>
      <Button variant="bare" className="hs-back" onClick={onBack}><LeftOutlined aria-hidden />{back}</Button>
      {/* What was there stays in it while it slides away. */}
      {open ? children : last.current}
    </dialog>, document.body)
}

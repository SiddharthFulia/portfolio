// The settings on a phone: a sheet from the lower edge (from the side where the phone is
// held sideways) that leaves the picture in sight, so that a change is seen at once.
// It blocks nothing: the page behind it can still be used.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Button } from '../../../components/ui'

export default function Sheet({ title, onClose, children }) {
  const box = useRef(null), close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const from = document.activeElement
    box.current.focus({ preventScroll: true })
    const key = (e) => { if (e.key === 'Escape' && !document.querySelector('.ant-select-open')) close.current() }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); if (box.current === null || box.current.contains(document.activeElement) || document.activeElement === document.body) from?.focus?.({ preventScroll: true }) }
  }, [])
  return createPortal(
    <div className="ml bench mlm-sheet-room">
      <div ref={box} className="mlm-sheet" role="dialog" aria-label={title} tabIndex={-1} data-lenis-prevent>
        <div className="mlm-sheet-top"><h2 className="text-h3 font-semibold">{title}</h2><Button variant="bare" className="mlm-x" aria-label="Close the settings" onClick={onClose}><X size={20} aria-hidden /></Button></div>
        {children}
      </div>
    </div>, document.body)
}

// The filters where there is no room beside the list: a button, and a <dialog> that
// comes up from the lower edge. What is chosen counts at once; the button at its end
// says how many are left and closes it.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { Button } from '../../../components/ui'

export default function FilterDrawer({ chosen, total, onClear, children }) {
  const box = useRef(null), [open, setOpen] = useState(false)
  useLayoutEffect(() => { if (open) box.current.showModal() }, [open])
  // The page behind it stays where it is. React listens to the wheel passively, which can't stop it.
  useEffect(() => {
    const el = box.current
    if (!open || !el) return undefined
    const stop = (e) => { if (!e.target.closest?.('.as-sheet-in, .ant-select-dropdown')) e.preventDefault() }
    el.addEventListener('wheel', stop, { passive: false })
    el.addEventListener('touchmove', stop, { passive: false })
    return () => { el.removeEventListener('wheel', stop); el.removeEventListener('touchmove', stop) }
  }, [open])
  const close = () => box.current?.close()
  return (
    <>
      <Button className="as-filter !min-h-[44px]" icon={<SlidersHorizontal size={17} aria-hidden />} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>Topics and filters{chosen > 0 && <b><span className="sr-only">, </span>{chosen}<span className="sr-only"> chosen</span></b>}</Button>
      {open && createPortal(
        <dialog ref={box} className="as-sheet" aria-label="Topics and filters" data-lenis-prevent onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
          <div className="as-sheet-box">
            <div className="as-sheet-top"><h2>Topics and filters</h2><Button variant="bare" className="as-close" aria-label="Close" onClick={close}><X size={20} aria-hidden /></Button></div>
            <div className="as-sheet-in">{children}</div>
            <div className="as-sheet-end"><Button variant="subtle" className="!min-h-[48px]" disabled={!chosen} onClick={onClear}>Clear</Button><Button variant="primary" className="!min-h-[48px] flex-1" onClick={close}>{total === 1 ? 'Show 1 problem' : `Show ${total.toLocaleString('en-US')} problems`}</Button></div>
          </div>
        </dialog>, document.body)}
    </>
  )
}

// The list of topics where there is no room beside the page: a button, and the list
// in a drawer from the left. A <dialog>, so the browser keeps the focus in it, closes
// it on Escape and draws it above the header.
//
//   <TopicDrawer topic="arrays" lesson="arrays" name="Topics" />
import { useEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowLeft, List, X } from 'lucide-react'
import { Button } from '../../../components/ui'
import TopicList from './TopicList'

export default function TopicDrawer({ topic, lesson, name = 'Topics' }) {
  const box = useRef(null)
  const [open, setOpen] = useState(false), [there, setThere] = useState(false), [time, setTime] = useState(0)
  // First the dialog, then a new list in it, which looks for its place in a box that has a height.
  const show = () => { flushSync(() => setThere(true)); box.current.showModal(); setOpen(true); setTime(time + 1) }
  const close = () => box.current?.close()

  // The page behind it stays where it is. React listens to the wheel passively, which cannot stop it.
  useEffect(() => {
    const el = box.current
    if (!there || !el) return undefined
    const stop = (e) => { if (!e.target.closest?.('.tp-list')) e.preventDefault() }
    el.addEventListener('wheel', stop, { passive: false })
    el.addEventListener('touchmove', stop, { passive: false })
    return () => { el.removeEventListener('wheel', stop); el.removeEventListener('touchmove', stop) }
  }, [there])

  return (
    <>
      <Button className="tp-opener !min-h-[44px]" icon={<List size={18} aria-hidden />} aria-haspopup="dialog" aria-expanded={open} aria-label={name} title={name} onClick={show}><span>{name}</span></Button>
      {there && createPortal(
        <dialog ref={box} className="tp-drawer" aria-label="Topics" data-lenis-prevent onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
          <div className="tp-panel">
            <div className="tp-panel-top">
              <Link to="/algorithms" onClick={close}><ArrowLeft size={17} aria-hidden /> All topics</Link>
              <Button variant="bare" className="tp-close" aria-label="Close the list" onClick={close}><X size={20} aria-hidden /></Button>
            </div>
            {time > 0 && <TopicList key={time} topic={topic} lesson={lesson} onGo={close} />}
          </div>
        </dialog>, document.body)}
    </>
  )
}

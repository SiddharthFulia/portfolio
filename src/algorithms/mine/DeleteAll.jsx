// Deleting what was kept: the runs, the marks for what is solved, the stars. Each can be
// chosen, nothing is chosen by itself but the runs, and nothing happens without a second press.
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Trash2, X } from 'lucide-react'
import { Button } from '../../components/ui'
import { forgetSolved } from '../ui/progress'
import { deleteMine } from './api.js'
import { known } from './begun.js'
import { emptied } from './store.js'
import { many } from './words.js'

export default function DeleteAll({ runs, solved, stars, onDone }) {
  const box = useRef(null), [open, setOpen] = useState(false), [what, setWhat] = useState(['runs']), [busy, setBusy] = useState(false), [failed, setFailed] = useState('')
  useLayoutEffect(() => { if (open) box.current.showModal() }, [open])
  const rows = [['runs', 'Runs with their code', runs === null ? 'All of them' : many(runs, 'run')], ['solved', 'Solved marks', many(solved, 'problem')], ['stars', 'Stars', many(stars, 'star')]]
  const show = () => { setWhat(['runs']); setFailed(''); setBusy(false); setOpen(true) }
  const go = async () => {
    setBusy(true); setFailed('')
    try {
      if (known()) await deleteMine(what)
      if (what.includes('solved')) forgetSolved()
      emptied(what)
      box.current?.close()
      onDone?.()
    } catch (e) { setFailed(e.message); setBusy(false) }
  }
  return (
    <>
      <Button variant="subtle" className="!min-h-[44px]" icon={<Trash2 size={17} aria-hidden />} aria-haspopup="dialog" onClick={show}>Delete</Button>
      {open && createPortal(
        <dialog ref={box} className="am-sure" aria-labelledby="am-sure" data-lenis-prevent onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget && !busy) box.current.close() }}>
          <div>
            <div className="am-sure-top"><h2 id="am-sure">What should be deleted?</h2><Button variant="bare" className="am-close" aria-label="Close" onClick={() => box.current.close()}><X size={20} aria-hidden /></Button></div>
            <div role="group" aria-label="What should be deleted">
              {rows.map(([id, name, n]) => { const on = what.includes(id); return <Button key={id} variant="bare" role="checkbox" aria-checked={on} className="am-what" onClick={() => setWhat(on ? what.filter((x) => x !== id) : [...what, id])}><i className="as-box" data-on={on} aria-hidden /><span>{name}</span><small>{n}</small></Button> })}
            </div>
            <p>This can’t be undone.</p>
            {failed && <p role="alert" className="am-not">{failed}</p>}
            <div className="am-do"><Button className="!min-h-[48px]" disabled={busy} onClick={() => box.current.close()}>Keep everything</Button><Button variant="danger" className="!min-h-[48px]" disabled={busy || !what.length} onClick={go}>{busy ? 'Deleting' : 'Delete for good'}</Button></div>
          </div>
        </dialog>, document.body)}
    </>
  )
}

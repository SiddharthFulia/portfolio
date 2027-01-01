// A run that rests: why, and how it goes on. After the page was closed the browser has to be
// shown the same file again. Part of <Flow>, and can stand alone: <Rest run={t} />
import { useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { useRead } from '../run/training.js'
import { size } from './fmt.js'
import { PAUSED } from './words.js'
import Trouble from './Trouble.jsx'
import './flow.css'

export default function Rest({ run: t }) {
  const remote = useRead(t, (x) => x.remote), pick = useRef(null)
  const [busy, setBusy] = useState(false), [trouble, setTrouble] = useState(null), [over, setOver] = useState(false)
  if (!remote || (remote.status !== 'paused' && !remote.file)) return null
  const { file, why, until: end } = remote, elsewhere = file === 'elsewhere', words = PAUSED[file && why !== 'late' ? 'away' : why] ?? PAUSED.away
  const go = async (picked) => {
    setBusy(true); setTrouble(null)
    try { await t.goOn(picked) } catch (e) { setTrouble(e) }
    setBusy(false)
  }
  const take = (list) => { const [f] = list ?? []; if (f) go(f); if (pick.current) pick.current.value = '' }
  if (elsewhere) return <div className="mlf-rest"><Trouble of="NOT_KEPT" /></div>
  return (
    <div className="mlf-rest">
      <div role="status">
        <h3 className="text-h3">{words.title}</h3>
        <p>{words.say}{file ? ' Pick the same file, and it goes on where it stopped.' : ''}{end ? ` There is time for that until ${new Date(end).toLocaleDateString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.` : ''}</p>
      </div>
      {file ? (
        <label className="mlf-again" data-over={over || undefined} data-busy={busy || undefined}
          onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}>
          <input ref={pick} type="file" className="sr-only" disabled={busy} onChange={(e) => take(e.target.files)} />
          <span><b>{file.name ?? 'The file of this run'}</b><span className="ml-num">{size(file.size)}</span></span>
          <span className="mlf-again-do">{busy ? 'Comparing the file' : 'Pick it again'}</span>
        </label>
      ) : <div className="mlf-acts"><Button variant="primary" loading={busy} onClick={() => go()}>Go on</Button><Button variant="subtle" onClick={() => t.stop()}>End the run</Button></div>}
      {trouble && <Trouble of={trouble} on={{ pick: () => pick.current?.click(), retry: () => go() }} />}
    </div>
  )
}

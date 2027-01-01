// A run that rests: why, how it goes on, and how it ends. After the page was closed the browser has to
// be shown the same file again. The head of <Flow> while it rests: everything one can do stands above the picture.
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { useRead } from '../run/training.js'
import { size } from './fmt.js'
import { PAUSED } from './words.js'
import Trouble from './Trouble.jsx'
import './flow.css'

/** Ending is asked once more where it takes what was learned with it: only an open page still has a result to show. */
function End({ t, loses }) {
  const [asks, setAsks] = useState(false), box = useRef(null), last = useRef(false)
  useEffect(() => { if (last.current !== asks) box.current?.querySelector('button')?.focus(); last.current = asks }, [asks])
  if (!asks) return <span ref={box}><Button variant="subtle" onClick={() => (loses ? setAsks(true) : t.stop())}>End the run</Button></span>
  return (
    <div className="mlf-end" ref={box} role="group" aria-label="End the run" onKeyDown={(e) => { if (e.key === 'Escape') setAsks(false) }}>
      <p>End this run? What it has learned so far is deleted, and it can’t go on any more.</p>
      <div className="mlf-acts"><Button variant="secondary" onClick={() => setAsks(false)}>Keep it</Button><Button variant="danger" onClick={() => t.stop()}>End it</Button></div>
    </div>
  )
}

export const resting = (remote) => Boolean(remote) && remote.status !== 'over' && (remote.status === 'paused' || Boolean(remote.file))

export default function Rest({ run: t, onTurn }) {
  const remote = useRead(t, (x) => x.remote), pick = useRef(null)
  const [busy, setBusy] = useState(false), [trouble, setTrouble] = useState(null), [over, setOver] = useState(false)
  if (!resting(remote)) return null
  const { file, why, until: end } = remote, elsewhere = file === 'elsewhere', words = PAUSED[why] ?? PAUSED.away
  const go = async (picked) => {
    setBusy(true); setTrouble(null); if (!picked) onTurn?.()
    try { await t.goOn(picked) } catch (e) { setTrouble(e) }
    setBusy(false)
  }
  const take = (list) => { const [f] = list ?? []; if (f) go(f); if (pick.current) pick.current.value = '' }
  if (elsewhere) return <div className="mlf-rest"><Trouble of="NOT_KEPT" /><End t={t} loses /></div>
  const ending = <End t={t} loses={Boolean(file) || why === 'away' || remote.where !== 'browser'} />
  return (
    <div className="mlf-rest">
      <header>
        <h3 className="text-h3">{words.title}</h3>
        {!file && <Button variant="primary" loading={busy} onClick={() => go()}>Go on</Button>}
      </header>
      <p role="status">{words.say}{file ? ' Pick the same file, and it goes on where it stopped.' : ''}{end ? ` It can go on until ${new Date(end).toLocaleDateString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.` : ''}</p>
      {file && (
        <label className="mlf-again" data-over={over || undefined} data-busy={busy || undefined}
          onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}>
          <input ref={pick} type="file" className="sr-only" disabled={busy} onChange={(e) => take(e.target.files)} />
          <span><b>{file.name ?? 'The file of this run'}</b><span className="ml-num">{size(file.size)}</span></span>
          <span className="mlf-again-do">{busy ? 'Comparing the file' : 'Pick it again'}</span>
        </label>
      )}
      {trouble && <Trouble of={trouble} on={{ pick: () => pick.current?.click(), retry: () => go() }} />}
      {ending}
    </div>
  )
}

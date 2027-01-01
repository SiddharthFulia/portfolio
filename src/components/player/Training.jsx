// "Your machine learning" on /player: what of it is theirs, how much room it takes, to open and to delete, one or
// everything. For guests as well. The lists are those of the studio (src/ml/ui/flow/Saved.jsx).
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { deleteMine, getMine } from '../../api/ml.js'
import { useWho } from '../../lib/player/card'
import '../../ml/ui/ml.css'
import Saved from '../../ml/ui/flow/Saved.jsx'
import Trouble from '../../ml/ui/flow/Trouble.jsx'
import { dropRun, keptRuns } from '../../ml/ui/run/kept.js'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Bone, Button, ButtonLink } from '../ui'
import { goneWords, nothingIn, questionOf, roomWords, sumsOf } from './mlWords.js'
import './training.css'

const KINDS = [{ key: 'runs', label: 'Runs' }, { key: 'datasets', label: 'Tables' }, { key: 'models', label: 'Trained models' }]
const TO = { runs: (x) => `run=${x.id}`, datasets: (x) => `table=${x.id}`, models: (x) => `run=${x.runId}` }

export default function Training() {
  const me = useWho(), go = useNavigate(), keep = useRef(null), ask = useRef(null), said = useRef(null)
  const [mine, setMine] = useState(null), [here, setHere] = useState(0), [trouble, setTrouble] = useState(null)
  const [kind, setKind] = useState('runs'), [turn, setTurn] = useState(0), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [fault, setFault] = useState(null), [gone, setGone] = useState('')
  const latest = useRef(0)
  const load = useCallback(async () => {
    const now = ++latest.current
    try {
      const [all, kept] = await Promise.all([getMine(), keptRuns()])
      if (now === latest.current) { setMine(all); setHere(kept.filter((r) => r.where === 'browser').length); setTrouble(null) }
    } catch (e) { if (now === latest.current) setTrouble(e) }
  }, [])
  useEffect(() => { setMine(null); setSure(false); load() }, [load, me.kind, me.id])
  // Something was trained in another tab meanwhile.
  useEffect(() => { window.addEventListener('focus', load); return () => window.removeEventListener('focus', load) }, [load])
  const was = useRef(false)
  useEffect(() => { if (sure) keep.current?.focus(); else if (was.current) (ask.current ?? said.current)?.focus({ preventScroll: true }); was.current = sure }, [sure])

  const remove = async () => {
    setBusy(true); setFault(null)
    try {
      const all = await deleteMine()
      for (const run of await keptRuns()) await dropRun(run.id)
      try { localStorage.removeItem('sid-ml-forms') } catch { /* then there is none */ } // names of columns, src/ml/ui/studio/job.js
      setGone(goneWords(all)); setMine((m) => ({ ...m, runs: 0, datasets: 0, models: 0, bytes: 0, atWork: 0 })); setHere(0); setTurn((n) => n + 1); setSure(false); load()
    } catch (e) { setFault(e) }
    setBusy(false)
  }

  if (!mine) return trouble ? <div className="plm"><Trouble quiet of={trouble} on={{ retry: load }} /></div> : <div className="plm" aria-busy><Bone className="h-12" /><Bone className="h-24" /></div>
  const nothing = nothingIn(mine, here), part = Math.min(1, mine.bytes / mine.maxBytes)
  return (
    <div className="plm">
      <p ref={said} tabIndex={-1} role="status" className={gone && nothing ? 'plm-said' : 'sr-only'}>{gone}</p>
      {nothing ? (
        <div className="pl-none">
          <p>{gone ? 'Whatever you train next on the server or the graphics card is kept here again.' : 'Nothing yet. What you train on the server or the graphics card is kept here, with its table and the trained model.'}</p>
          <ButtonLink size="large" to="/ml">To machine learning</ButtonLink>
        </div>
      ) : (
        <>
          <dl className="pl-sums">{sumsOf(mine).map(([n, what]) => <div key={what}><dt>{what}</dt><dd>{n.toLocaleString('en-US')}</dd></div>)}</dl>
          <p className="plm-room" data-full={part > 0.9 || undefined}><span>{roomWords(mine)}</span><i aria-hidden style={{ '--part': Math.max(part, mine.bytes ? 0.006 : 0) }} /></p>
          <CategoryRail kind="filter" label="What of it" value={kind} onChange={setKind} options={KINDS} marks={false} bare />
          <Saved key={`${kind}${turn}`} kind={kind} onOpen={(x) => go(`/ml/studio?${TO[kind](x)}`)} onGone={load} />
          {sure ? (
            <div className="plm-sure" role="group" aria-labelledby="plm-sure" onKeyDown={(e) => { if (e.key === 'Escape' && !busy) setSure(false) }}>
              <p id="plm-sure"><b>Delete everything?</b> {questionOf(mine, here)}</p>
              <div><Button ref={keep} size="large" disabled={busy} onClick={() => setSure(false)}>Keep it</Button><Button variant="danger" size="large" loading={busy} onClick={remove}>Delete everything</Button></div>
              {fault && <Trouble quiet of={fault} on={{ retry: remove }} />}
            </div>
          ) : <Button ref={ask} variant="subtle" size="large" className="plm-all" onClick={() => { setFault(null); setGone(''); setSure(true); load() }}>Delete everything</Button>}
        </>
      )}
    </div>
  )
}

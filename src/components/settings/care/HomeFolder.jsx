// Settings → Storage, "Other files in the home folder": what lies there, by name. The names
// are private, so the server tells them only after the password. Whatever goes from here goes
// to the trash first, and can be put back until that is emptied.
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Input } from 'antd'
import { ChevronDown, File, Folder, Trash2 } from 'lucide-react'
import { getHome, openCare } from '../../../api/care'
import { Bone, Button } from '../../ui'
import { plain, withCaret } from './keyboard'
import Mark from './Mark'
import { day, emptyOrder, goesOf, moment, size, trashOrder, trouble, untrashOrder } from './rules'
import { begin, hasKey } from './store'
import { lastUsed, markOf } from './unused'
import './care.css'

function Key({ why, onOpen }) {
  const [password, setPassword] = useState(''), [busy, setBusy] = useState(false), [wrong, setWrong] = useState(why), id = useId(), field = useRef(null)
  const go = async (e) => {
    e.preventDefault()
    if (!password || busy) return
    setBusy(true); setWrong(null)
    try { await openCare(password); onOpen() } catch (w) { setBusy(false); setPassword(''); setWrong(w); setTimeout(() => field.current?.focus()) }
  }
  useEffect(() => { field.current?.focus() }, [])
  return (
    <form onSubmit={go} onFocus={withCaret} className="cr-key">
      <div className="cr-field">
        <label htmlFor={id}>Vault password</label>
        <div className="cr-key-row"><Input.Password ref={field} id={id} size="large" {...plain} enterKeyHint="go" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} aria-describedby={`${id}h`} /><Button size="large" htmlType="submit" variant="primary" loading={busy} disabled={!password}>Show</Button></div>
        <p id={`${id}h`}>These names are private, so the password is asked once more. It is good for 15 minutes.</p>
      </div>
      <p role="alert" className="cr-wrong">{wrong && trouble(wrong)}</p>
    </form>
  )
}

const Sign = ({ folder }) => (folder ? <Folder aria-hidden size={18} /> : <File aria-hidden size={18} />)

//   ask(order)   opens the question    busy   a job runs    turn   counts up when a job has ended
//   renewed      counts up when the server wants another list than this one
export default function HomeFolder({ ask, busy, turn, renewed }) {
  const [open, setOpen] = useState(false), [home, setHome] = useState(null), [wrong, setWrong] = useState(null), [again, setAgain] = useState(0), id = useId()
  const shut = open && !home && (!hasKey() || wrong?.code === 'CARE_KEY')
  const load = useCallback(async () => {
    try { setHome(await getHome()); setWrong(null) } catch (e) { setWrong(e); if (e.code === 'CARE_KEY') setHome(null) }
  }, [])
  useEffect(() => { setHome(null) }, [renewed])
  useEffect(() => { if (open && hasKey()) load() }, [open, turn, again, renewed, load])
  const back = async (f) => {
    const order = untrashOrder(f)
    if (!hasKey()) return ask(order)
    try { await begin(order) } catch (e) { if (e.code === 'CARE_KEY') ask(order); else setWrong(e) }
  }
  const { items = [], trash = [] } = home ?? {}
  return (
    <div className="cr-home">
      <Button variant="subtle" className="!min-h-11 !px-0" aria-expanded={open} aria-controls={id} onClick={() => { setOpen(!open); setWrong(null) }} icon={<ChevronDown size={16} className={open ? 'rotate-180' : ''} />}>{open ? 'Hide the names' : 'See what lies there'}</Button>
      <div id={id} hidden={!open}>
        {open && (shut ? <Key why={wrong} onOpen={() => { setWrong(null); setAgain((n) => n + 1) }} /> : !home ? (
          wrong ? <div className="cr-bad"><p role="alert">{trouble(wrong)}</p><Button onClick={load} className="!min-h-11">Try again</Button></div> : <div aria-busy><p role="status" className="cr-why">Measuring what lies there. The first time this can take up to two minutes.</p><Bone className="h-12" /><Bone className="mt-2 h-12" /><Bone className="mt-2 h-12" /></div>
        ) : (
          <>
            {wrong && <p role="alert" className="cr-wrong">{trouble(wrong)}</p>}
            {items.length ? (
              <ul className="cr-files">
                {items.map((f) => (
                  <li key={f.key}>
                    <Sign folder={f.folder} />
                    <span className="cr-file"><b>{f.name}</b><span>{[f.folder ? 'Folder' : 'File', size(f.sizeBytes), f.changedAt && `changed ${day(f.changedAt)}`].filter(Boolean).join(', ')}</span>{f.advice && <span className="ad-under"><Mark mark={markOf(f.advice)} /></span>}{f.advice?.why ? <span>{f.advice.why}{lastUsed(f.advice) && ` ${lastUsed(f.advice)}.`}</span> : !f.can && <span>{f.why || 'This has to stay where it is.'}</span>}</span>
                    {f.can && <Button disabled={busy} className="!min-h-11" aria-label={`To the trash: ${f.name}`} onClick={() => ask(trashOrder(f, home))}>To the trash</Button>}
                  </li>
                ))}
              </ul>
            ) : <p className="cr-why">Nothing large lies there.</p>}
            <div className="cr-trash">
              <h4><Trash2 aria-hidden size={17} />Trash{trash.length > 0 && `, ${size(trash.reduce((n, f) => n + (f.sizeBytes ?? 0), 0))}`}</h4>
              {trash.length > 0 && <Button variant="danger" disabled={busy || !goesOf(trash).length} className="!min-h-11" onClick={() => ask(emptyOrder(trash, home))}>Empty the trash</Button>}
            </div>
            {trash.length ? (
              <ul className="cr-files">
                {trash.map((f) => <li key={f.key}><span className="cr-file"><b>{f.name}</b><span>{[size(f.sizeBytes), f.at && `thrown away ${moment(f.at)}`].filter(Boolean).join(', ')}</span>{f.why && <span>{f.why}</span>}</span><Button disabled={busy} className="!min-h-11" aria-label={`Put back: ${f.name}`} onClick={() => back(f)}>Put back</Button></li>)}
              </ul>
            ) : <p className="cr-why">The trash is empty.</p>}
          </>
        ))}
      </div>
    </div>
  )
}

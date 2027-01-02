// The question before anything happens: what exactly goes or restarts, how large it is, and
// what it means. For the few things that can't be taken back a short word has to be typed.
// When the server wants the vault password once more, it is asked for here, in the same place.
import { useEffect, useId, useRef, useState } from 'react'
import { Input, Modal } from 'antd'
import { Button } from '../../ui'
import useAboveKeyboard, { byTouch, onward, plain, withCaret } from './keyboard'
import { trouble } from './rules'
import { begin as beginJob, hasKey } from './store'
import './care.css'

const SHOWN = 12 // things with a line of their own; a trash can hold hundreds

function Inside({ order, begin, onMode, onInstead, onClose }) {
  const shut = () => !order.free && !hasKey() // `free`: the vault is enough for it
  const [locked, setLocked] = useState(shut), [password, setPassword] = useState(''), [word, setWord] = useState('')
  const [busy, setBusy] = useState(false), [wrong, setWrong] = useState(order.wrong ?? null)
  const id = useId(), first = useRef(null), secret = useRef(null), back = useRef(null), on = useRef(true)
  const { list = [], none, modes, after, ok, look } = order
  // What is at work comes and goes while the question is open. Its list keeps its height, so no button moves under a hand.
  const steady = (el) => { if (el && modes && !el.style.length) el.style.setProperty('--tall', `${Math.max(el.offsetHeight, 92)}px`) }
  useEffect(() => { on.current = true; if (!byTouch()) first.current?.focus(); return () => { on.current = false } }, [])
  const renewed = wrong?.code === 'OLD_LOOK' // what stands here is no longer on show: the only way is back
  useEffect(() => { if (renewed) back.current?.focus() }, [renewed])
  const spelled = !order.word || word.trim().toLowerCase() === order.word, ready = spelled && (!locked || password)

  const go = async (e) => {
    e.preventDefault()
    if (!ready || busy) return
    setBusy(true); setWrong(null)
    try { await begin(order, locked ? password : undefined); onClose(true, !on.current) } catch (why) {
      if (!on.current) return
      setBusy(false); setWrong(why)
      why.later?.then((begun) => { if (begun && on.current) onClose(true) })
      if (why.code === 'WRONG_PASSWORD' || why.code === 'CARE_KEY' || why.code === 'TRIES') { setPassword(''); setLocked(true); setTimeout(() => secret.current?.focus()) } else setLocked(shut())
    }
  }
  return (
    <form onSubmit={go} onKeyDown={onward(ready)} onFocus={withCaret} className="cr-ask">
      {modes && (
        <fieldset className="cr-modes">
          <legend className="sr-only">How</legend>
          {modes.map(([value, name, text]) => <label key={value}><input type="radio" name={`${id}m`} value={value} checked={order.mode === value} disabled={busy} onChange={() => { setWrong(null); onMode(value) }} /><b>{name}</b><span>{text}</span></label>)}
        </fieldset>
      )}
      {(list.length > 0 || none) && (
        <ul ref={steady} className="cr-ask-list" data-many={(order.kind === 'clean' && list.length > 3) || undefined} data-live={modes ? '' : undefined} data-lenis-prevent tabIndex={list.length > 4 ? 0 : undefined} aria-label={list.length > 4 ? 'What this is about' : undefined}>
          {list.slice(0, SHOWN).map((i) => <li key={i.key}><span><b>{i.name}</b>{i.note && <span data-bad={i.bad || undefined}>{i.note}</span>}{i.why && <span data-why>{i.why}</span>}</span>{i.value && <span>{i.value}</span>}</li>)}
          {!list.length && <li><span>{none}</span></li>}
          {list.length > SHOWN && <li><span>{list.length - SHOWN} more</span></li>}
        </ul>
      )}
      {after && <p>{after}</p>}
      {(locked || order.word) && !renewed && (
        <div className="cr-fields" data-beside={(modes && locked && order.word) ? '' : undefined}>
          {locked && (
            <div className="cr-field">
              <label htmlFor={`${id}p`}>Vault password</label>
              <Input.Password id={`${id}p`} ref={(el) => { secret.current = el; if (locked) first.current = el }} size="large" {...plain} enterKeyHint={order.word ? 'next' : 'go'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} aria-describedby={`${id}h`} status={wrong?.code === 'WRONG_PASSWORD' ? 'error' : ''} />
              <p id={`${id}h`}>Asked once more before the server is changed, then not again for 15 minutes.</p>
            </div>
          )}
          {order.word && (
            <div className="cr-field">
              <label htmlFor={`${id}w`}>Type <b>{order.word}</b> to confirm</label>
              <Input id={`${id}w`} ref={(el) => { if (!locked) first.current = el }} size="large" {...plain} enterKeyHint="go" autoComplete="off" value={word} onChange={(e) => setWord(e.target.value)} disabled={busy} />
            </div>
          )}
        </div>
      )}
      <p role="alert" className="cr-wrong">{wrong && trouble(wrong)}</p>
      <div className="cr-ask-end" data-safer={order.instead ? '' : undefined}>
        <Button size="large" ref={(el) => { back.current = el; if (!locked && !order.word) first.current = el }} onClick={() => onClose(false)}>{renewed ? 'Back to the list' : 'Cancel'}</Button>
        {!renewed && <Button size="large" htmlType="submit" variant={look} loading={busy} disabled={!ready}>{ok}</Button>}
        {order.instead && <Button size="large" variant="primary" disabled={busy} onClick={onInstead}>{order.instead}</Button>}
      </div>
    </form>
  )
}

/** `order` from rules.js, work.js or pc.js, null: no question. `begin(order, password)` carries it out. When it has
    `modes`, one is chosen here with onMode(mode), and the next order comes with what that means. `instead` names something
    safer, and onInstead() asks about that. onDone() comes when the job has begun and the question is gone: before
    that, its window would take the focus back. `getContainer`: where it stands, when that isn't the page (house/Beside.jsx). */
export default function Question({ order, begin = beginJob, onMode, onInstead, onClose, onDone, getContainer }) {
  const last = useRef(null), begun = useRef(false)
  useAboveKeyboard(!!order)
  if (order) last.current = order
  const close = (did, gone) => { // gone: it was closed while the server was still thinking, and another question may be open by now
    if (gone) { onDone?.(); return }
    begun.current = did; onClose()
  }
  const closed = () => { if (begun.current) { begun.current = false; onDone?.() } }
  return (
    <Modal open={!!order} title={last.current?.title} footer={null} centered width={last.current?.modes ? 620 : 520} destroyOnHidden getContainer={getContainer} onCancel={() => close(false)} afterClose={closed} className="cr-modal">
      {last.current && <Inside order={last.current} begin={begin} onMode={onMode} onInstead={onInstead} onClose={close} />}
    </Modal>
  )
}

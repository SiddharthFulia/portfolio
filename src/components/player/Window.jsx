// The window of a player: who one is, joining, logging in, the way back without a
// password. A native <dialog>, so the browser keeps the focus inside and gives it
// back. The card beside the words fills in while somebody types.
//
//   <Window view="guest | join | login | recover | me | leave" dark onClose />
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Switch } from 'antd'
import { Dices, X } from 'lucide-react'
import { anotherName, join, login, logout, newCode, recover, useWho } from '../../lib/player/account'
import { progressWords } from '../../lib/player/progress'
import { cleanName } from '../play/shared/names.js'
import { Button, ButtonLink } from '../ui'
import Card from './Card'
import { asCode, Field, Figures, Send } from './fields'
import { CodeBack, CodeKeep } from './RestoreCode'
import { troubleWords } from './trouble'
import './window.css'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const ID = /^[a-z][a-z0-9._-]{2,19}$/
// Said here before anything is sent; the server looks at everything again.
const WHY = {
  id: (f) => (ID.test(f.id.trim().toLowerCase()) ? '' : '3 to 20 letters or digits, and a letter first.'),
  name: (f) => cleanName(f.name).why ?? '',
  password: (f) => (f.password.length >= 8 ? '' : 'A password has at least 8 characters.'),
  given: (f) => (f.password ? '' : 'Your password is missing.'),
  code: (f) => (f.code.length === 24 ? '' : 'The code has five groups of four letters and digits.'),
}

// The answer to a join can get lost on its way. Then the account exists, and at the
// next press its ID is taken, by the very person who sits here.
let lost = ''
async function joinOnce(f, along) {
  const got = await join(f, along)
  if (got.error === 'AWAY') lost = f.id
  return got.error === 'TAKEN' && lost === f.id ? { ...got, mine: true } : got
}
/** In with what was typed, and a restore code, because the first one was never seen. */
async function joinedBefore(f, along) {
  const got = await login(f, along, true)
  return got.data ? { data: { ...got.data, code: ((await newCode(f.password)).data ?? (await newCode(f.password)).data)?.code } } : got
}

/** Everything in this browser comes along, or it waits here. */
function Along({ on, onChange, must }) {
  const id = useId(), [words] = useState(progressWords)
  if (!words) return null
  if (must) return <p>What you have done in this browser comes along.</p>
  return (
    <div className="pw-along">
      <label htmlFor={id}>Bring this browser’s progress along<span>{on ? words : 'It waits here until you log out.'}</span></label>
      <Switch id={id} checked={on} onChange={onChange} />
    </div>
  )
}

export default function Window({ view: first, dark = false, onClose }) {
  const me = useWho(), ref = useRef(null), id = useId()
  const sends = useRef(false) // two quick presses are one
  const [view, setView] = useState(first), [busy, setBusy] = useState(false), [fault, setFault] = useState({})
  const [f, setF] = useState(() => ({ id: me.trouble === 'out' ? me.id : '', name: me.name, password: '', code: '', figure: me.figure }))
  const [along, setAlong] = useState(true), [got, setGot] = useState(null) // { player, code?, reload }
  const locked = view === 'code' || view === 'in', again = me.trouble === 'out'

  useLayoutEffect(() => {
    const el = ref.current
    el.showModal()
    // The page behind it holds still. Its scrollbar keeps its place (index.css), so nothing moves sideways.
    const { style } = document.documentElement, before = style.overflow
    style.overflow = 'hidden'
    return () => { style.overflow = before }
  }, [])
  // Each view begins at its top. A field is ready for typing where that opens no keyboard over it.
  useEffect(() => {
    const all = ref.current.querySelector('.pw-in-all')
    all.scrollTop = 0
    ;((window.matchMedia('(hover: hover)').matches && all.querySelector('.pw-words input[name]')) || all).focus({ preventScroll: true })
  }, [view])
  const close = useCallback(() => {
    const el = ref.current
    if (!el) return
    if (got?.reload) { window.location.reload(); return } // somebody else plays here now
    const done = () => { el.close(); onClose() }
    if (still()) { done(); return }
    el.dataset.closing = ''
    setTimeout(done, 170)
  }, [got, onClose])
  // A greeting, then the window goes by itself.
  useEffect(() => {
    if (view !== 'in') return undefined
    const t = setTimeout(close, 1700)
    return () => clearTimeout(t)
  }, [view, close])

  const go = (to) => { setFault({}); setF((all) => ({ ...all, password: '' })); setView(to) } // a wrong password must not become the new one
  const type = (field) => (value) => { setF((all) => ({ ...all, [field]: field === 'code' ? asCode(value) : value })); if (fault.field === field) setFault({}) }
  const send = (act, checks) => async (e) => {
    e.preventDefault()
    if (sends.current) return
    const [field, say] = checks.map((check) => [check === 'given' ? 'password' : check, WHY[check](f)]).find(([, why]) => why) ?? []
    if (field) { setFault({ field, say }); e.currentTarget.querySelector(`[name="${field}"]`)?.focus(); return }
    const form = e.currentTarget
    sends.current = true; setFault({}); setBusy(true)
    const { data, error, say: no, field: where, mine } = await act({ ...f, id: f.id.trim().toLowerCase(), name: f.name.trim() }, along)
    sends.current = false; setBusy(false)
    if (!data) { setFault({ field: where, say: mine ? 'This ID is taken. It may be yours, from a moment ago.' : no, mine, often: error === 'RATE_LIMIT' }); requestAnimationFrame(() => form.querySelector(`[name="${where}"]`)?.focus()); return }
    setF((all) => ({ ...all, password: '', code: '' }))
    setGot(data)
    setView(data.code ? 'code' : 'in')
  }
  const leave = async (anyway) => {
    setBusy(true); setFault({})
    const { left, waiting, say } = await logout(anyway)
    if (left) return // the page loads afresh
    setBusy(false)
    if (waiting) setView('leave'); else setFault({ say })
  }
  useEffect(() => { if (first === 'leave') leave(false) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const wrong = (field) => (fault.field === field ? fault.say : '')
  const idField = <Field label="ID" name="id" value={f.id} onChange={type('id')} wrong={wrong('id')} hint={view === 'join' ? 'Only for logging in.' : ''} autoComplete="username" maxLength={40} />
  const loose = fault.say && !['id', 'name', 'password', 'code', 'figure'].includes(fault.field) && <p role="alert" className="pw-fault">{fault.say}</p>
  const player = got?.player
  const card = player ? { ...player, kind: 'player' }
    : view === 'join' ? { name: f.name.trim(), figure: f.figure }
      : view === 'login' || view === 'recover' ? (again ? me : { name: '', figure: '' })
        : me
  const cardProps = { me: card, blank: view === 'join' ? 'Your name' : 'Your card', alive: Boolean(player) }

  const views = {
    guest: () => (
      <>
        <h2 id={`${id}-t`}>You play as a guest</h2>
        <p>Every game is yours as it is. With an account your progress is there on every device you use.</p>
        <Button variant="primary" size="large" block onClick={() => go('join')}>Keep my progress</Button>
        <Button size="large" block onClick={() => go('login')}>Log in</Button>
        <div className="pw-foot">
          <Button variant="subtle" icon={<Dices size={18} aria-hidden="true" />} onClick={anotherName}>Another name</Button>
          <ButtonLink variant="subtle" to="/player" onClick={onClose}>See my progress</ButtonLink>
        </div>
      </>
    ),
    join: () => (
      <form onSubmit={send(joinOnce, ['name', 'id', 'password'])} noValidate>
        <h2 id={`${id}-t`}>Keep your progress</h2>
        <Field label="Your name" name="name" value={f.name} onChange={type('name')} wrong={wrong('name')} autoComplete="nickname" autoCapitalize="words" maxLength={20} />
        <Figures value={f.figure} onChange={type('figure')} />
        <div className="pw-two">{idField}<Field label="Password" name="password" secret value={f.password} onChange={type('password')} wrong={wrong('password')} hint="8 characters or more." autoComplete="new-password" maxLength={128} /></div>
        <Along on={along} onChange={setAlong} must={again} />
        {loose}
        {fault.mine && <Button size="large" block onClick={send(joinedBefore, ['id', 'given'])}>Log in with it</Button>}
        <Send size="large" block busy={busy}>Join</Send>
        <p className="pw-kept">Your password is kept scrambled, and you can delete everything at any time.</p>
        <div className="pw-foot"><Button variant="subtle" onClick={() => go('login')}>I have an account</Button></div>
      </form>
    ),
    login: () => (
      <form onSubmit={send(login, ['id', 'given'])} noValidate>
        <h2 id={`${id}-t`}>Welcome back</h2>
        {again && <p>{troubleWords(me)}</p>}
        {idField}
        <Field label="Password" name="password" secret value={f.password} onChange={type('password')} wrong={wrong('password')} autoComplete="current-password" maxLength={128} />
        {!again && <Along on={along} onChange={setAlong} />}
        {loose}
        {fault.often && <Button size="large" block onClick={() => go('recover')}>Use the restore code</Button>}
        <Send size="large" block busy={busy}>Log in</Send>
        <div className="pw-foot">
          <Button variant="subtle" onClick={() => go('recover')}>Password forgotten</Button>
          <Button variant="subtle" onClick={() => go('join')}>{again ? 'Make a new account' : 'I have no account yet'}</Button>
        </div>
      </form>
    ),
    recover: () => (
      <form onSubmit={send(recover, ['id', 'code', 'password'])} noValidate>
        <h2 id={`${id}-t`}>With your restore code</h2>
        <p>It was shown when you joined. With it you can set a new password.</p>
        {idField}
        <Field label="Restore code" name="code" value={f.code} onChange={type('code')} wrong={wrong('code')} autoComplete="off" placeholder="ABCD-EFGH-…" className="pw-mono" />
        <Field label="New password" name="password" secret value={f.password} onChange={type('password')} wrong={wrong('password')} hint="8 characters or more." autoComplete="new-password" maxLength={128} />
        {!again && <Along on={along} onChange={setAlong} />}
        {loose}
        <Send size="large" block busy={busy}>Set the password and log in</Send>
        <div className="pw-foot"><Button variant="subtle" onClick={() => go('login')}>Back</Button></div>
      </form>
    ),
    code: () => (
      <>
        <h2 id={`${id}-t`}>Your restore code</h2>
        <p>If you ever forget your password, this code is the only way back in. It is shown only now.</p>
        <CodeKeep code={got.code} name={player.name} onDone={() => setView('in')} />
      </>
    ),
    in: () => (
      <div role="status" className="pw-in">
        <h2 id={`${id}-t`}>Good to see you, <em>{player.name}</em></h2>
      </div>
    ),
    me: () => (
      <>
        <h2 id={`${id}-t`}>You play as {me.name}</h2>
        {me.trouble && <p>{troubleWords(me)}</p>}
        {loose}
        {again ? <><Button variant="primary" size="large" block onClick={() => go('login')}>Log in again</Button><Button size="large" block onClick={() => go('join')}>Make a new account</Button></> : <ButtonLink variant="primary" size="large" block to="/player" onClick={onClose}>My card and my progress</ButtonLink>}
        {again ? <div className="pw-foot"><Button variant="subtle" onClick={() => go('leave')}>Play on as a guest</Button></div> : <Button size="large" block loading={busy} onClick={() => leave(false)}>Log out</Button>}
      </>
    ),
    leave: () => (busy && !fault.say ? <div role="status" className="pw-in"><h2 id={`${id}-t`}>Logging out</h2></div> : (
      <>
        <h2 id={`${id}-t`}>{again ? 'Play on as a guest' : 'Not everything is in your account yet'}</h2>
        <p>{again ? `What you did as ${me.name} waits in this browser until the ID ${me.id} logs in here again. To keep playing with it, make a new account.` : 'If you log out now, the rest stays in this browser and waits until you log in here again.'}</p>
        {loose}
        {again ? <Button variant="primary" size="large" block loading={busy} onClick={() => leave(true)}>Play on as a guest</Button> : <Button variant="primary" size="large" block loading={busy} onClick={() => leave(false)}>Try once more</Button>}
        {again ? <Button size="large" block disabled={busy} onClick={() => go('join')}>Make a new account</Button> : <Button size="large" block disabled={busy} onClick={() => leave(true)}>Log out all the same</Button>}
        <div className="pw-foot"><Button variant="subtle" disabled={busy} onClick={again ? () => go('me') : close}>{again ? 'Back' : 'Stay logged in'}</Button></div>
      </>
    )),
  }

  return createPortal(
    <dialog
      ref={ref} aria-labelledby={`${id}-t`} data-theme={dark ? 'dark' : undefined} data-lenis-prevent data-view={view} className="pw"
      onKeyDown={(e) => e.stopPropagation()} onKeyUp={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()} // a game under it hears nothing
      onCancel={(e) => { e.preventDefault(); if (!locked && !busy) close() }}
      onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current && ['guest', 'me'].includes(view)) close() }}
    >
      <div className="pw-in-all" tabIndex={-1}>
        <div className="pw-side">
          <Card {...cardProps} strip className="pw-low" />
          <Card {...cardProps} className="pw-high" flipped={view === 'code'} back={got?.code ? <CodeBack code={got.code} /> : null} />
        </div>
        <div className="pw-words" key={view}>{views[view]()}</div>
      </div>
      {!locked && <Button variant="bare" className="pw-x" aria-label="Close" onClick={close}><X size={20} aria-hidden="true" /></Button>}
    </dialog>,
    document.body,
  )
}

// The account under the card: one quiet row for each thing one can do with it. A row
// opens in its place; only one is open at a time.
import { useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { changePassword, exportAll, newCode, remove, rename } from '../../lib/player/account'
import { cleanName } from '../play/shared/names.js'
import { Button } from '../ui'
import { Field, Figures } from './fields'
import { CodeKeep } from './RestoreCode'

function Row({ title, now, open, onOpen, children }) {
  const id = useId()
  return (
    <div className="pl-row" data-open={open || undefined}>
      <Button variant="bare" aria-expanded={open} aria-controls={id} onClick={() => onOpen(!open)}>
        <span>{title}</span>{now && <i>{now}</i>}<ChevronDown size={18} aria-hidden="true" />
      </Button>
      {open && <div id={id} className="pl-open">{children}</div>}
    </div>
  )
}

/** A form of a row: what is wrong is said at its field, and what was typed stays. */
function useForm(first) {
  const [f, setF] = useState(first), [fault, setFault] = useState({}), [busy, setBusy] = useState(false)
  const alive = useRef(true)
  return {
    f, busy, fault,
    set: (field) => (value) => { setF((all) => ({ ...all, [field]: value })); setFault({}) },
    wrong: (field) => (fault.field === field ? fault.say : ''),
    rest: (...fields) => fault.say && !fields.includes(fault.field) && <p role="alert" className="pw-fault">{fault.say}</p>,
    fail: (field, say) => setFault({ field, say }),
    send: (act, done) => async (e) => {
      e?.preventDefault()
      setBusy(true); setFault({})
      const { data, say, field } = await act()
      if (!alive.current) return
      setBusy(false)
      if (data) done(data); else setFault({ field, say })
    },
  }
}
/** So that a password manager knows whose password this is. */
const Whose = ({ id }) => <input type="text" name="username" autoComplete="username" value={id} readOnly hidden />

function Name({ me, onDone }) {
  const { f, busy, set, wrong, rest, send } = useForm({ name: me.name, figure: me.figure }), { why } = cleanName(f.name)
  return (
    <form onSubmit={send(() => (why ? { field: 'name', say: why } : rename({ name: f.name.trim(), figure: f.figure })), onDone)} noValidate>
      <Field label="Your name" name="name" value={f.name} onChange={set('name')} wrong={wrong('name')} autoComplete="nickname" autoCapitalize="words" maxLength={20} />
      <Figures value={f.figure} onChange={set('figure')} />
      {rest('name')}
      <Button variant="primary" htmlType="submit" loading={busy} disabled={f.name.trim() === me.name && f.figure === me.figure}>Save</Button>
    </form>
  )
}

function Password({ me, onDone }) {
  const { f, busy, set, wrong, rest, send } = useForm({ old: '', password: '' })
  return (
    <form onSubmit={send(() => changePassword(f.old, f.password), onDone)} noValidate>
      <Whose id={me.id} />
      <Field label="Password now" name="old" secret value={f.old} onChange={set('old')} wrong={wrong('old')} autoComplete="current-password" maxLength={128} />
      <Field label="New password" name="password" secret value={f.password} onChange={set('password')} wrong={wrong('password')} hint="8 characters or more. Everywhere else you are logged out." autoComplete="new-password" maxLength={128} />
      {rest('old', 'password')}
      <Button variant="primary" htmlType="submit" loading={busy} disabled={!f.old || f.password.length < 8}>Change it</Button>
    </form>
  )
}

function Code({ me, onDone }) {
  const { f, busy, set, wrong, rest, send } = useForm({ password: '' }), [code, setCode] = useState(null)
  if (code) return <><p className="pl-code" aria-label={code.split('').join(' ')}>{code}</p><CodeKeep code={code} name={me.name} onDone={onDone} /></>
  return (
    <form onSubmit={send(() => newCode(f.password), (data) => setCode(data.code))} noValidate>
      <p>The code gets you back in without your password. A new one takes the place of the old one.</p>
      <Whose id={me.id} />
      <Field label="Your password" name="password" secret value={f.password} onChange={set('password')} wrong={wrong('password')} autoComplete="current-password" maxLength={128} />
      {rest('password')}
      <Button variant="primary" htmlType="submit" loading={busy} disabled={!f.password}>New restore code</Button>
    </form>
  )
}

function Delete({ me }) {
  const { f, busy, set, wrong, rest, send } = useForm({ password: '' }), file = useForm({})
  return (
    <form onSubmit={send(() => remove(f.password), () => {})} noValidate>
      <p>Your progress goes with the account, and you can’t get it back. Take it with you first if you like.</p>
      <Button loading={file.busy} onClick={file.send(exportAll, () => {})}>Save it as a file</Button>
      {file.rest()}
      <Whose id={me.id} />
      <Field label="Your password" name="password" secret value={f.password} onChange={set('password')} wrong={wrong('password')} autoComplete="current-password" maxLength={128} />
      {rest('password')}
      <Button variant="danger" htmlType="submit" loading={busy} disabled={!f.password}>Delete my account</Button>
    </form>
  )
}

export default function Account({ me, onLeave }) {
  const [open, setOpen] = useState(null), [said, setSaid] = useState(''), file = useForm({})
  const row = (key) => ({ open: open === key, onOpen: (on) => { setSaid(''); setOpen(on ? key : null) } })
  const done = (text) => () => { setOpen(null); setSaid(text) }
  return (
    <section className="pl-account" aria-label="Your account">
      <Row title="Name and figure" {...row('name')}><Name me={me} onDone={done('Saved.')} /></Row>
      <Row title="Password" now={`ID ${me.id}`} {...row('password')}><Password me={me} onDone={done('Your password is changed.')} /></Row>
      <Row title="Restore code" {...row('code')}><Code me={me} onDone={done('From now on the new code counts.')} /></Row>
      <div className="pl-row"><Button variant="bare" disabled={file.busy} onClick={file.send(exportAll, () => { setOpen(null); setSaid('The file is in your downloads.') })}><span>Take everything with you</span><i>{file.busy ? 'One moment' : 'As a file'}</i></Button></div>
      {file.rest()}
      <Row title="Delete the account" {...row('delete')}><Delete me={me} /></Row>
      <p role="status" className="pl-said">{said}</p>
      <Button size="large" block onClick={onLeave}>Log out</Button>
    </section>
  )
}

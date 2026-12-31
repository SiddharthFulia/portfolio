// The fields of the player's windows. What was typed always stays, also after an error.
import { useEffect, useId, useRef, useState } from 'react'
import { Input } from 'antd'
import { Eye, EyeOff } from 'lucide-react'
import { PEOPLE } from '../arcade/scoreboard/boards'
import Portrait from '../arcade/scoreboard/Portrait'
import { Button } from '../ui'
import './fields.css'

export function Field({ label, hint, wrong, value, onChange, secret = false, ...rest }) {
  const id = useId(), [seen, setSeen] = useState(false), note = wrong || hint
  return (
    <div className="pw-field" data-wrong={Boolean(wrong) || undefined}>
      <label htmlFor={id}>{label}</label>
      <Input
        id={id} size="large" value={value} onChange={(e) => onChange(e.target.value)} type={secret && !seen ? 'password' : 'text'}
        autoCapitalize="none" autoCorrect="off" spellCheck={false} status={wrong ? 'error' : ''} aria-invalid={Boolean(wrong)} aria-describedby={note ? `${id}-n` : undefined}
        suffix={secret ? <Button variant="bare" className="pw-eye" aria-label={seen ? 'Hide the password' : 'Show the password'} aria-pressed={seen} onClick={() => setSeen(!seen)}>{seen ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}</Button> : <span />}
        {...rest}
      />
      {note && <p id={`${id}-n`} role={wrong ? 'alert' : undefined}>{note}</p>}
    </div>
  )
}

/** The button of a form. It works at once, and says so when it takes longer. */
export function Send({ busy, children, ...rest }) {
  const [long, setLong] = useState(false)
  useEffect(() => {
    if (!busy) return undefined
    const t = setTimeout(() => setLong(true), 1500)
    return () => { clearTimeout(t); setLong(false) }
  }, [busy])
  return <Button variant="primary" htmlType="submit" loading={busy} {...rest}>{long ? 'One moment' : children}</Button>
}

/** Ten figures to choose from: one stop for Tab, the arrows move on. */
export function Figures({ value, onChange, size = 46 }) {
  const box = useRef(null)
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const at = (PEOPLE.findIndex((p) => p.id === value) + step + PEOPLE.length) % PEOPLE.length
    onChange(PEOPLE[at].id)
    box.current.children[at].focus()
  }
  return (
    <div ref={box} className="pw-figures" role="radiogroup" aria-label="Your figure" onKeyDown={onKeyDown}>
      {PEOPLE.map((p, i) => (
        <Button key={p.id} variant="bare" role="radio" aria-checked={p.id === value} aria-label={p.name} title={p.name} tabIndex={p.id === value || (!value && !i) ? 0 : -1} onClick={() => onChange(p.id)}>
          <Portrait id={p.id} size={size} />
        </Button>
      ))}
    </div>
  )
}

/** ABCD-EFGH-…, however it is typed or pasted. */
export const asCode = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20).replace(/(.{4})(?=.)/g, '$1-')

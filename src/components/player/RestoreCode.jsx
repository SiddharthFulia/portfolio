// The restore code: on the back of the card, and what one does with it.
import { useEffect, useState } from 'react'
import { Checkbox } from 'antd'
import { Check, Copy, Download } from 'lucide-react'
import { saveBlob } from '../../lib/saveFile'
import { Button } from '../ui'
import './fields.css'

export function CodeBack({ code }) {
  return (
    <div className="pw-code">
      <p>Restore code</p>
      <div role="group" aria-label={code.split('').join(' ')}>{code.split('-').map((part, i) => <b key={i} aria-hidden="true">{part}</b>)}</div>
    </div>
  )
}

/** Copy, save, and the word that it is safe. The code is shown this once. */
export function CodeKeep({ code, name, onDone }) {
  const [copied, setCopied] = useState(false), [safe, setSafe] = useState(false)
  useEffect(() => {
    const stay = (e) => e.preventDefault()
    window.addEventListener('beforeunload', stay)
    return () => window.removeEventListener('beforeunload', stay)
  }, [])
  const copy = async () => { try { await navigator.clipboard.writeText(code); setCopied(true) } catch { setCopied(false) } }
  const save = () => saveBlob(new Blob([`Restore code of ${name}\n\n${code}\n\nWith your ID and this code you can set a new password on\nhttps://www.siddharthfulia.com/player\n`], { type: 'text/plain' }), 'restore-code.txt')
  return (
    <>
      <div className="pw-pair">
        <Button size="large" icon={copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />} onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
        <Button size="large" icon={<Download size={18} aria-hidden="true" />} onClick={save}>Save as a file</Button>
      </div>
      <Checkbox className="pw-safe" checked={safe} onChange={(e) => setSafe(e.target.checked)}>I have the code in a safe place</Checkbox>
      <Button variant="primary" size="large" block disabled={!safe} onClick={onDone}>Done</Button>
    </>
  )
}

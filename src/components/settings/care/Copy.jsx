// A line to type on the server, with a button that copies it.
import { useEffect, useRef, useState } from 'react'
import { Check, Copy as Two } from 'lucide-react'
import { notice } from '../../../lib/notice'
import { Button } from '../../ui'

export default function Copy({ line }) {
  const [copied, setCopied] = useState(false), t = useRef(0), code = useRef(null)
  useEffect(() => () => clearTimeout(t.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(line)
      setCopied(true); clearTimeout(t.current); t.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      getSelection()?.selectAllChildren(code.current) // not allowed here: then it is marked, ready to be copied by hand
      notice.info('The line is marked. Copy it with Ctrl C.')
    }
  }
  return (
    <div className="cr-line">
      <code ref={code}>{line}</code>
      <Button variant="subtle" className="cr-copy" aria-label={`Copy: ${line}`} title="Copy" icon={copied ? <Check size={17} /> : <Two size={17} />} onClick={copy} />
      <span role="status" className="sr-only">{copied ? 'Copied' : ''}</span>
    </div>
  )
}

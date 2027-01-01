// Code to read and to copy, with line numbers.
import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { highlight } from '../../../algorithms/ui/highlight'
import { Button } from '../../../components/ui'
import { finished } from '../../../lib/finished'
import { notice } from '../../../lib/notice'

export function CopyCode({ code, className = '' }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setDone(true); setTimeout(() => setDone(false), 1500); finished('algorithm') } catch { notice.error('The browser did not allow copying. Select the code and copy it by hand.') }
  }
  return <Button className={`!min-h-[44px] ${className}`} success={done} onClick={copy} icon={done ? <Check size={17} /> : <Copy size={17} />}>{done ? 'Copied' : 'Copy'}</Button>
}
export default function Code({ code, lang = 'python', label = 'Code' }) {
  const text = code.replace(/^\n+|\s+$/g, ''), lines = useMemo(() => highlight(text, lang), [text, lang])
  return (
    <div className="ml-code" tabIndex={0} role="region" aria-label={label}>
      <pre><code>{lines.map((of, i) => <span key={i}><i aria-hidden>{i + 1}</i><span>{of.map(([kind, t], k) => <span key={k} data-k={kind}>{t}</span>)}{'\n'}</span></span>)}</code></pre>
    </div>
  )
}

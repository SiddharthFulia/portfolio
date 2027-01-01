// Code that leaves the page: copied, or saved as a file.
import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '../../components/ui'

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}
export function saveFile(name, text) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
export function CopyButton({ text, label = 'Copy', ...props }) {
  const [done, setDone] = useState('')
  useEffect(() => { if (!done) return undefined; const t = setTimeout(() => setDone(''), 1800); return () => clearTimeout(t) }, [done])
  return <Button className="!min-h-[44px]" icon={done === 'yes' ? <Check size={17} /> : <Copy size={17} />} onClick={async () => setDone(await copyText(text()) ? 'yes' : 'no')} {...props}>{done === 'yes' ? 'Copied' : done === 'no' ? 'Not allowed here' : label}</Button>
}

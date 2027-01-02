// Settings → Overview: one line that says whether the queues move, and the way to them. A server that
// can't say that yet shows the queues of its broker instead (Before.jsx).
import { Suspense, lazy, useEffect, useState } from 'react'
import { getLines } from '../../../api/queues'
import { useVault } from '../../../contexts/VaultContext'
import { Button } from '../../ui'
import { dayStart, overall } from './say'
import '../house/house.css'
import '../care/care.css'
import './queues.css'

const Before = lazy(() => import('./Before'))

const EVERY = 30_000

/** `on`: the overview is the tab that is looked at. */
export default function QueuesLine({ on: shown = true, onOpen }) {
  const { isUnlocked } = useVault(), looked = shown && isUnlocked
  const [got, setGot] = useState(null), [error, setError] = useState(null)
  useEffect(() => {
    if (!looked) return undefined
    let on = true
    const look = () => { if (!document.hidden) getLines(dayStart()).then((d) => on && (setGot(d), setError(null)), (e) => on && setError(e)) }
    look()
    const t = setInterval(look, EVERY)
    document.addEventListener('visibilitychange', look)
    return () => { on = false; clearInterval(t); document.removeEventListener('visibilitychange', look) }
  }, [looked])
  if (error?.code === 'OLD') return <Suspense fallback={null}><Before on={looked} /></Suspense>
  const all = got && overall(got.lines, Date.now(), got.pc)
  return (
    <section aria-label="Queues" className="hs-panel qu-over">
      <i aria-hidden className="qu-dot" data-tone={error || !all ? 'none' : all.tone === 'slow' ? 'now' : all.tone} />
      <p><b>{all && !error ? `Queues: ${all.head.charAt(0).toLowerCase()}${all.head.slice(1)}` : 'Queues'}</b> {all && !error ? all.text ?? all.bad[0]?.why : error ? (error.code === 'VAULT' ? 'The vault is closed.' : 'The server doesn\'t say right now how they stand.') : ''}</p>
      {(got || error) && <Button onClick={onOpen}>Open the queues</Button>}
    </section>
  )
}

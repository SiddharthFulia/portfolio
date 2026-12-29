// Status of the GPU worker, shared by the whole tab (lib/workerStatus.js).
//
//   const { status, known, busy } = useWorkerStatus()            // the 5090
//   const { status } = useWorkerStatus('sentinel')
//
// status  'checking' | 'online' | 'offline' | 'unknown' (the server did not answer)
// known   the last real answer, kept while checking
// busy    a job this page follows is running on it
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import { feedFor } from '../lib/workerStatus'

const NONE = { status: 'checking', known: null, busy: false }

export default function useWorkerStatus(source = 'local') {
  const subscribe = useCallback((fn) => (source ? feedFor(source).subscribe(fn) : () => {}), [source])
  const read = useCallback(() => (source ? feedFor(source).read(source) : NONE), [source])
  return useSyncExternalStore(subscribe, read, () => NONE)
}

/**
 * Tell the indicators that a job is running right now. No request is made:
 * pass what the page already polls. `sign` changes whenever the job reports
 * something new (its message, its log count).
 */
export function useWorkerBusy(active, sign = '', source = 'local') {
  const job = useRef({ signs: new Set(), end: null }).current

  useEffect(() => {
    if (!active || !source) return
    job.signs.add(String(sign))
    job.end = feedFor(source).working(source, job)
  }, [active, sign, source, job])

  useEffect(() => {
    if (!active || !source) return undefined
    return () => {
      job.end?.(job.signs.size > 1)   // it moved while we watched, so the worker is on
      job.signs.clear()
    }
  }, [active, source, job])
}

// How things stand on the server and the card, for every part that shows it. Asked while
// somebody looks: every 12 seconds, less often when no answer comes, never in a hidden tab.
import { useEffect, useSyncExternalStore } from 'react'
import { getStatus, pauseOf } from '../../../api/ml.js'

const EVERY = 12_000
let now = null, ears = new Set(), timer = 0, asking = false, misses = 0, at = 0

const tell = (next) => { now = next; for (const ear of ears) ear() }
async function ask() {
  clearTimeout(timer)
  if (!ears.size || document.hidden || asking) return
  asking = true
  try { const got = await getStatus(); misses = 0; tell(got) } catch (error) { misses += 1; if (misses > 1 || !now) tell({ error }) }
  asking = false; at = Date.now()
  if (ears.size) timer = setTimeout(ask, misses ? pauseOf(misses, { first: 4000, most: 60_000 }) : EVERY)
}
const again = () => { if (!document.hidden && Date.now() - at > 3000) ask() }

/** The answer of GET /status; null while it is asked for the first time, { error } when none comes. */
export function useStatus(on = true) {
  const status = useSyncExternalStore(subscribe, () => now)
  useEffect(() => { if (on) again() }, [on])
  return status
}
function subscribe(ear) {
  if (!ears.size) { document.addEventListener('visibilitychange', again); window.addEventListener('online', ask); window.addEventListener('offline', ask) }
  ears.add(ear)
  if (ears.size === 1) queueMicrotask(ask)
  return () => {
    ears.delete(ear)
    if (!ears.size) { clearTimeout(timer); document.removeEventListener('visibilitychange', again); window.removeEventListener('online', ask); window.removeEventListener('offline', ask) }
  }
}
export const askAgain = () => ask()

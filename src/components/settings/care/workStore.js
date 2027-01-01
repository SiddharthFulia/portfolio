// What is at work on the server, live. One stream for the page, open only while somebody
// looks at it. Drops it, it is taken up again; only when the next try gets no answer either
// are the rows called old.
import { useSyncExternalStore } from 'react'
import { readWork } from '../../../api/care'
import { applyFrame } from './work'

//   work   the last state, null: not known yet     live   false: nobody answers, so it is from before
//   error  why not (OLD: this server has no such list)
let now = { work: null, live: true, error: null }
const ears = new Set()
const set = (change) => { now = { ...now, ...change }; ears.forEach((f) => f()) }

let open = null, wake = null, round = 0
const rest = (ms) => new Promise((go) => { const t = setTimeout(go, ms); wake = () => { clearTimeout(t); go() } })

async function run() {
  const mine = ++round
  while (ears.size && mine === round) {
    let answered = false
    open = new AbortController()
    try {
      await readWork({
        signal: open.signal, onOpen: () => { answered = true },
        onEvent: (frame) => { if (mine === round) set({ work: applyFrame(now.work, frame), live: true, error: null }) },
      })
    } catch (error) { if (mine === round && !open.signal.aborted && !answered) set({ live: false, error }) }
    if (mine !== round) return
    const { code } = now.error ?? {}
    await rest(answered ? 300 : code === 'OLD' ? 60_000 : code === 'VAULT' ? 30_000 : now.error?.retryAfterMs ?? 2000)
  }
}
const stop = () => { round += 1; open?.abort(); wake?.() }
/** A page nobody sees needs no stream. */
const seen = () => { if (document.hidden) stop(); else if (ears.size) run() }

function subscribe(f) {
  ears.add(f)
  if (ears.size === 1) { document.addEventListener('visibilitychange', seen); window.addEventListener('sid-vault-change', again); run() }
  return () => { ears.delete(f); if (!ears.size) { document.removeEventListener('visibilitychange', seen); window.removeEventListener('sid-vault-change', again); stop() } }
}
/** Tries again at once, if it is waiting to. */
const again = () => { if (now.error) wake?.() }
const useWork = () => useSyncExternalStore(subscribe, () => now)
export default useWork

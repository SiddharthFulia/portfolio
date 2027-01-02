// The queues, live. One stream for the page, open only while somebody looks at it: it ends with the view,
// and while another tab is in front. Another filter is another stream, because the server only sends what fits.
import { useSyncExternalStore } from 'react'
import { emptyLine, getMessages, readQueues, takeOut, tryAgain } from '../../../api/queues'
import { addOne, addPage, applyFrame, dayStart, emptied } from './say'

const START = { lines: null, items: null, next: null, messages: true, pc: null }
//   lines, items, next, messages, pc   what is known (say.js). null: not yet
//   live     false: nobody answers, so it is from before          error   why not (OLD: this server has no such list)
//   filter   { queue, state, q }   what the list shows            more    an older page is fetched: 'busy', or its error
let now = { ...START, live: true, error: null, filter: { queue: '', state: '', q: '' }, more: null }
const ears = new Set()
const set = (change) => { now = { ...now, ...change }; ears.forEach((f) => f()) }

let open = null, wake = null, round = 0, day = 0, turn = null
const rest = (ms) => new Promise((go) => { const t = setTimeout(go, ms); wake = () => { clearTimeout(t); go() } })

/** What is searched for. Asked again when the line was broken, since nobody told us what happened meanwhile. */
async function search(mine) {
  const { filter } = now
  try { const page = await getMessages(filter); if (mine === round) set(addPage({ ...now, items: null }, page)) } catch (error) { if (mine === round) set({ error, live: false }) }
}
async function run() {
  const mine = ++round
  while (ears.size && !document.hidden && mine === round) {
    let answered = false
    open = new AbortController(); day = dayStart()
    // Past midnight "today" is another day.
    clearTimeout(turn); turn = setTimeout(() => open?.abort(), Math.min(day + 86_400_000 + 1000 - Date.now(), 86_400_000))
    try {
      await readQueues({ since: day, queue: now.filter.queue, state: now.filter.state }, {
        signal: open.signal, onOpen: () => { answered = true },
        onEvent: (frame) => { if (mine !== round) return; set({ ...applyFrame(now, frame, now.filter), live: true, error: null }); if (frame.whole && now.filter.q) search(mine) },
      })
    } catch (error) { if (mine === round && !open.signal.aborted && !answered) set({ live: false, error }) }
    if (mine !== round) return
    const { code } = now.error ?? {}
    await rest(answered ? 300 : code === 'OLD' ? 60_000 : code === 'VAULT' ? 2 ** 31 - 1 /* until it is open: again() */ : now.error?.retryAfterMs ?? 2000)
  }
}
const stop = () => { round += 1; clearTimeout(turn); open?.abort(); wake?.() }
const seen = () => { if (document.hidden) stop(); else if (ears.size) run() }
/** Tries again at once, if it is waiting to. */
export const again = () => { if (now.error) wake?.() }

function subscribe(f) {
  ears.add(f)
  if (ears.size === 1) { document.addEventListener('visibilitychange', seen); window.addEventListener('sid-vault-change', again); seen() }
  return () => { ears.delete(f); if (!ears.size) { document.removeEventListener('visibilitychange', seen); window.removeEventListener('sid-vault-change', again); stop() } }
}
const useQueues = () => useSyncExternalStore(subscribe, () => now)
export default useQueues

/** Shows something else. The lines stay, the list begins anew. */
export function show(change) {
  const filter = { ...now.filter, ...change }
  if (Object.keys(filter).every((k) => filter[k] === now.filter[k])) return
  set({ filter, items: null, next: null, more: null }); stop(); seen()
}
export async function older() {
  if (now.more === 'busy') return
  const mine = round, { filter } = now
  set({ more: 'busy' })
  try {
    // A server that doesn't say where the next page begins is asked for the first one once more.
    const before = now.next ?? (await getMessages(filter)).next, page = before ? await getMessages({ ...filter, before }) : { items: [], next: null }
    if (mine === round) set({ ...addPage(now, page), more: null })
  } catch (error) { if (mine === round) set({ more: error }) }
  finally { if (mine !== round && now.more === 'busy') set({ more: null }) }
}
/** 'again' or 'out'. Throws what the server says against it. */
export async function press(verb, id) {
  const message = await (verb === 'again' ? tryAgain : takeOut)(id)
  if (message) set(addOne(now, message, now.filter))
}
/** Everything that waits in one line is taken out. Throws what the server says against it. → { out, left } */
export async function empty(queue) {
  const answer = await emptyLine(queue, day || dayStart())
  set(emptied(now, queue, answer, now.filter))
  return answer
}

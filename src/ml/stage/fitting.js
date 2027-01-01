// Formulas are fitted to their room together. Each one writes a size and reads a width, in turn, and one after the other
// every reading made the browser lay out the page again. Here all write, then all read, and so on, before the next picture.
//
//   function* job() { write; yield; read; yield; write … }      the steps of all jobs go side by side, and the first one writes
//   fitted(key, job)        once for each key, however often it is asked
//   const leave = onRoom(el, ear)      tells the width of `el`, at first and when its size changes
//   const leave = onLetters(ear)       tells when the letters of the formulas have come, once after the last of them
import { flushSync } from 'react-dom'

const waiting = new Map()
function all() {
  let jobs = [...waiting.values()].map((job) => job())
  waiting.clear()
  const goes = (job) => { try { return !job.next().done } catch (e) { console.error('ml/stage, a formula:', e); return false } }
  flushSync(() => { while (jobs.length) jobs = jobs.filter(goes) })
}
export function fitted(key, job) {
  if (!waiting.size) queueMicrotask(all)
  waiting.set(key, job)
}

const rooms = new Map()
let eyes = null
export function onRoom(el, ear) {
  eyes ??= new ResizeObserver((list) => { for (const e of list) rooms.get(e.target)?.(e.contentRect.width) })
  rooms.set(el, ear); eyes.observe(el)
  return () => { rooms.delete(el); eyes.unobserve(el) }
}

const ears = new Set()
let timer = 0, came = false
const last = () => { timer = 0; came = false; for (const ear of ears) ear() }
// They arrive in several lots, and each lot would have been a round of fitting for every formula of the page.
document.fonts?.addEventListener?.('loading', () => clearTimeout(timer))
document.fonts?.addEventListener?.('loadingdone', ({ fontfaces }) => {
  came ||= !fontfaces?.length || fontfaces.some((f) => /katex/i.test(f.family))
  clearTimeout(timer); if (came) timer = setTimeout(last, 60)
})
export const onLetters = (ear) => { ears.add(ear); return () => ears.delete(ear) }

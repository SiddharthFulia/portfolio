// One polite live region for the GPU worker, whatever the number of indicators
// on the page: each real change is read out once, after it has settled.
import { IDLE } from './pcWork'

const SETTLE = 700
const said = new Map()      // name and work → last state read out (or first seen)
const next = new Map()
let region = null, timer = null

export function announceWorker(name, status, source = '', pcOn = false) {
  if (typeof document === 'undefined') return
  if (!region) {
    region = document.createElement('div')
    region.className = 'sr-only'
    region.setAttribute('role', 'status')
    region.setAttribute('aria-live', 'polite')
    document.body.appendChild(region)
  }
  if (status !== 'online' && status !== 'offline') return
  const key = `${name}|${source}`, state = pcOn ? 'idle' : status
  if (!said.has(key)) { said.set(key, state); return }
  next.set(key, state)
  clearTimeout(timer)
  timer = setTimeout(() => {
    const news = [...next].filter(([k, s]) => said.get(k) !== s)
    next.clear()
    if (!news.length) return
    news.forEach(([k, s]) => said.set(k, s))
    region.textContent = [...new Set(news.map(([k, s]) => (s === 'idle' ? `${IDLE}.` : `${k.split('|')[0]} is ${s === 'online' ? 'on again' : 'off'}.`)))].join(' ')
  }, SETTLE)
}

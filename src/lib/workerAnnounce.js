// One polite live region for the GPU worker, whatever the number of indicators
// on the page: each real change is read out once, after it has settled.
const SETTLE = 700
const said = new Map()      // name → last state read out (or first seen)
const next = new Map()
let region = null, timer = null

export function announceWorker(name, status) {
  if (typeof document === 'undefined') return
  if (!region) {
    region = document.createElement('div')
    region.className = 'sr-only'
    region.setAttribute('role', 'status')
    region.setAttribute('aria-live', 'polite')
    document.body.appendChild(region)
  }
  if (status !== 'online' && status !== 'offline') return
  const key = name.replace(/^RTX /, '')
  if (!said.has(key)) { said.set(key, status); return }
  next.set(key, status)
  clearTimeout(timer)
  timer = setTimeout(() => {
    const news = [...next].filter(([k, s]) => said.get(k) !== s)
    next.clear()
    if (!news.length) return
    news.forEach(([k, s]) => said.set(k, s))
    region.textContent = news.map(([k, s]) => `The ${k} is ${s === 'online' ? 'online again' : 'offline'}.`).join(' ')
  }, SETTLE)
}

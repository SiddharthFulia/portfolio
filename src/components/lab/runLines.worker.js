// The inside of the Lab's code runner, see src/lib/cage.js. Everything it needs is
// taken before the visitor's code runs, because that code may change the language.
'use strict'
self.onmessage = async ({ data: { port, data: { code, lines, letters } } }) => {
  self.onmessage = null
  const { stringify } = JSON, { apply } = Reflect, text = String, post = port.postMessage, now = performance.now.bind(performance)
  const say = (message) => apply(post, port, [message])

  // Ways to flood the page or to start more workers
  for (const name of ['postMessage', 'close', 'Worker', 'BroadcastChannel']) {
    for (let o = self; o; o = Object.getPrototypeOf(o)) try { delete o[name] } catch { /* stays in this browser */ }
  }

  const show = (v) => {
    if (typeof v === 'string') return v
    try { if (typeof v === 'object' && !(v instanceof Error)) return stringify(v) ?? text(v) } catch { /* shown as a plain text */ }
    try { return text(v) } catch { return 'Something that cannot be shown' }
  }
  let count = 0, room = letters, full = false
  const tell = (type) => (...all) => {
    if (full) return
    let line = ''
    for (let i = 0; i < all.length && line.length <= room; i++) line += (i ? ' ' : '') + show(all[i])
    if (++count <= lines) say({ type, text: line.length > room ? line.slice(0, room) : line })
    full = count > lines || line.length > room
    if (full) say({ type: 'warn', text: count > lines ? `Only the first ${lines} lines are shown` : `Only the first ${letters} characters are shown` })
    room -= line.length
  }
  const error = tell('error')
  for (const type of ['log', 'info', 'debug', 'warn', 'error']) console[type] = tell(type)
  self.onerror = (message) => { error(message); return true }
  self.onunhandledrejection = (e) => { e.preventDefault(); error(e.reason) }

  const Program = (async () => {}).constructor
  const began = now()
  try { await new Program(code)() } catch (e) { error(e) }
  say({ time: now() - began })
}

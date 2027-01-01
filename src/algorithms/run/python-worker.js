// Runs a visitor's Python with Pyodide, in a worker in a cage
// (src/lib/cage.js). It may ask no address for anything, so the page has fetched
// the files of Pyodide before and hands them in.
self.onmessage = async (first) => {
  self.onmessage = null
  const { port, files, data: { harness, memory } } = first.data
  const { apply, ownKeys } = Reflect
  const now = performance.now.bind(performance), post = port.postMessage
  const send = (m) => apply(post, port, [m])
  const read = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data').get

  const FINE = 5 // ms
  const TYPE = { wasm: 'application/wasm', json: 'application/json', zip: 'application/zip' }
  const named = (url) => String(url).split('/').pop()
  self.fetch = async (url) => (files[named(url)] ? new Response(files[named(url)], { headers: { 'Content-Type': TYPE[named(url).split('.').pop()] ?? 'text/plain' } }) : new Response('', { status: 404 }))
  self.importScripts = (url) => { (0, eval)(new TextDecoder().decode(files[named(url)])) }

  const grow = WebAssembly.Memory.prototype.grow
  WebAssembly.Memory.prototype.grow = function (pages) {
    if (this.buffer.byteLength + pages * 65536 > memory) throw new RangeError('no more memory')
    return apply(grow, this, [pages])
  }

  let python
  const its = {}
  try {
    self.importScripts('pyodide.js')
    python = await self.loadPyodide({ indexURL: 'https://none.invalid/', stdin: () => null, stdout() {}, stderr() {} })
    for (const k of Object.keys(files)) delete files[k]
    python.runPython(harness)
    for (const name of ['prepare', 'ready', 'call', 'often', 'size', 'look', 'spent']) { its[name] = python.globals.get(name); python.globals.delete(name) }
  } catch (e) { return send({ kind: 'broken', text: String(e).slice(0, 300) }) }

  // Python has a way into JavaScript. What it could find there is taken away.
  const KEEP = new Set('performance crypto setTimeout clearTimeout setInterval clearInterval queueMicrotask TextDecoder TextEncoder WebAssembly console constructor'.split(' '))
  const language = new Set(Object.getOwnPropertyNames(self).filter((k) => /^[A-Z]/.test(k) ? /^(Object|Function|Array|Number|Boolean|String|Symbol|Date|Promise|RegExp|.*Error|JSON|Math|Intl|ArrayBuffer|SharedArrayBuffer|Atomics|.*Array|DataView|Map|BigInt|Set|Weak.*|Proxy|Reflect|FinalizationRegistry|Infinity|NaN)$/.test(k) : /^(undefined|globalThis|self|eval|is.*|parse.*|decode.*|encode.*)$/.test(k)))
  for (let o = self; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) for (const k of ownKeys(o)) if (typeof k === 'string' && !KEEP.has(k) && !language.has(k)) try { delete o[k] } catch { /* stays */ }

  // Pyodide looks here now and then. A 2 is Ctrl+C.
  let end = Infinity
  // After one there is time to say what happened before the next.
  python.setInterruptBuffer(Object.defineProperty({}, 0, { get() { if (now() <= end) return 0; end = now() + 400; return 2 }, set() {} }))

  port.onmessage = (e) => {
    const { token, job, count, limit, most, fine, submit } = apply(read, e, [])
    const say = (m) => send({ token, ...m })
    const timed = (work, ms = most) => {
      end = now() + ms
      try { return JSON.parse(work()) } catch (error) { return { fault: /stack|recursion/i.test(String(error)) ? 'deep' : 'error', text: 'Python stopped working', dead: true } } finally { end = Infinity }
    }
    say({ kind: 'start', i: -1 })
    const whole = timed(() => its.prepare(job))
    if (whole.fault) return say({ kind: 'whole', ...whole })
    for (let i = 0; i < count; i++) {
      const made = timed(() => its.ready(i), Infinity)
      say({ kind: 'start', i })
      const out = { ...timed(() => its.call()) }
      let ms = its.spent()
      if (ms > limit && ms <= most && !out.fault) {
        say({ kind: 'start', i, again: ms })
        timed(() => its.ready(i, false), Infinity)
        const { fault } = timed(() => its.call())
        if (!fault) ms = Math.min(ms, its.spent())
      }
      const { printed } = out
      if (!out.fault) Object.assign(out, ms > limit ? { fault: 'slow' } : timed(() => its.look(), Infinity), { printed })
      out.printed = (i ? '' : whole.printed ?? '') + (made.printed ?? '') + (printed ?? '')
      const short = fine && !out.fault && ms < FINE
      say({ kind: 'done', i, ms, ...out, ...(short && { more: true }) })
      if (out.fault === 'slow' || out.dead || (submit && /^(memory|loud)$/.test(out.fault))) break // as on our server
      if (!short) continue
      // Too short for the clock: the same call a few times more, and the middle of them.
      // Browsers round their clock to a tenth of a millisecond, so what is shorter is timed many at once.
      const all = [], until = now() + FINE * 8, many = ms < 0.5 ? Math.min(500, 1 + Math.floor(5e4 / its.size(i))) : 1
      while (all.length < 100 && now() < until && !timed(() => its.often(i, many)).fault) all.push(its.spent())
      const late = all.slice(all.length >> 1)
      const middle = late.reduce((a, b) => a + b, 0) / late.length
      say({ kind: 'time', i, ms: many > 1 && all.length ? middle : all.length > 2 ? Math.min(ms, middle) : ms })
    }
    return say({ kind: 'end' })
  }
  return send({ kind: 'ready' })
}

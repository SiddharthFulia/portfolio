// Runs a visitor's Python with Pyodide, in a worker inside a sandboxed frame
// (run/here.js). The frame may ask no address for anything, so the page has
// fetched the files of Pyodide before and hands them in.
self.onmessage = async (first) => {
  self.onmessage = null
  const { port, files, harness, memory } = first.data
  const { apply, ownKeys } = Reflect
  const now = performance.now.bind(performance), post = port.postMessage
  const send = (m) => apply(post, port, [m])
  const read = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data').get

  const TYPE = { wasm: 'application/wasm', json: 'application/json', zip: 'application/zip' }
  const named = (url) => String(url).split('/').pop()
  self.fetch = async (url) => (files[named(url)] ? new Response(files[named(url)], { headers: { 'Content-Type': TYPE[named(url).split('.').pop()] ?? 'text/plain' } }) : new Response('', { status: 404 }))
  self.importScripts = (url) => { (0, eval)(new TextDecoder().decode(files[named(url)])) }

  const grow = WebAssembly.Memory.prototype.grow
  WebAssembly.Memory.prototype.grow = function (pages) {
    if (this.buffer.byteLength + pages * 65536 > memory) throw new RangeError('no more memory')
    return apply(grow, this, [pages])
  }

  let python, one, prepare
  try {
    self.importScripts('pyodide.js')
    python = await self.loadPyodide({ indexURL: 'https://none.invalid/', stdin: () => null, stdout() {}, stderr() {} })
    for (const k of Object.keys(files)) delete files[k]
    python.runPython(harness)
    prepare = python.globals.get('prepare')
    one = python.globals.get('one')
    python.globals.delete('prepare')
    python.globals.delete('one')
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
    const { token, job, count, limit } = apply(read, e, [])
    const say = (m) => send({ token, ...m })
    const timed = (work) => {
      end = now() + limit
      try { return JSON.parse(work()) } catch (error) { return { fault: /stack|recursion/i.test(String(error)) ? 'deep' : 'error', text: 'Python stopped working', dead: true } } finally { end = Infinity }
    }
    const whole = timed(() => prepare(job))
    if (whole.fault) return say({ kind: 'whole', ...whole })
    for (let i = 0; i < count; i++) {
      say({ kind: 'start', i })
      const start = now(), out = timed(() => one(i))
      if (!i) out.printed = (whole.printed ?? '') + (out.printed ?? '')
      say({ kind: 'done', i, ms: now() - start, ...out })
      if (out.fault === 'slow' || out.dead) break
    }
    return say({ kind: 'end' })
  }
  return send({ kind: 'ready' })
}

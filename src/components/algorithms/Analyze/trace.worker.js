// The inside of "Step through", see src/lib/cage.js: Python (Pyodide) in a worker. It
// may ask no address for anything, so the page fetches the files and hands them in.
'use strict'
self.onmessage = async ({ data: { port, data: { files, tracer, program, memory } } }) => {
  self.onmessage = null
  const { apply } = Reflect, post = port.postMessage
  const say = (message) => apply(post, port, [message])

  const TYPES = { wasm: 'application/wasm', json: 'application/json' }
  const nameOf = (url) => String(url).split('/').pop()
  self.fetch = async (url) => (files[nameOf(url)] ? new Response(files[nameOf(url)], { headers: { 'content-type': TYPES[nameOf(url).split('.').pop()] ?? 'text/plain' } }) : new Response('', { status: 404 }))
  self.importScripts = (url) => { (0, eval)(new TextDecoder().decode(files[nameOf(url)])) }

  const { grow } = WebAssembly.Memory.prototype
  WebAssembly.Memory.prototype.grow = function (pages) {
    if (this.buffer.byteLength + pages * 65536 > memory) throw new RangeError('no more memory')
    return apply(grow, this, [pages])
  }

  let python
  try {
    self.importScripts('pyodide.js')
    python = await self.loadPyodide({ indexURL: 'https://files.invalid/', stdin: () => null })
    python.runPython(tracer)
  } catch (e) { return say({ broken: String(e?.message ?? e).slice(0, 300) }) }

  // Python has a way into JavaScript. Ways to flood the page or to start more workers go.
  for (const name of ['postMessage', 'close', 'Worker', 'BroadcastChannel']) {
    for (let o = self; o; o = Object.getPrototypeOf(o)) try { delete o[name] } catch { /* stays in this browser */ }
  }

  say({ ready: true })
  try { say({ traced: String(python.globals.get('trace')(program)) }) } catch (e) { say({ failed: String(e?.message ?? e).slice(0, 4000) }) }
}

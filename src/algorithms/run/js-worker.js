// Runs a visitor's JavaScript. This text becomes a worker in a cage
// (src/lib/cage.js): no network, no storage, nothing of the page in reach.
// Answers go through a port that only this function knows, so the code cannot
// send one of its own.
self.onmessage = (first) => {
  self.onmessage = null
  const port = first.data.port
  const { stringify } = JSON, { apply, ownKeys } = Reflect
  const now = performance.now.bind(performance), post = port.postMessage, Blobs = Blob, Workers = Worker, address = URL.createObjectURL.bind(URL)
  const send = (m) => apply(post, port, [m])
  const read = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data').get
  const wait = setTimeout.bind(self)

  // What stays is the language itself.
  const KEEP = new Set(('Object Function Array Number parseFloat parseInt Infinity NaN undefined Boolean String Symbol Date Promise RegExp Error AggregateError EvalError RangeError ReferenceError '
    + 'SyntaxError TypeError URIError globalThis self JSON Math Intl ArrayBuffer Uint8Array Int8Array Uint16Array Int16Array Uint32Array Int32Array Float32Array Float64Array Uint8ClampedArray '
    + 'BigUint64Array BigInt64Array DataView Map BigInt Set WeakMap WeakSet WeakRef Proxy Reflect decodeURI decodeURIComponent encodeURI encodeURIComponent escape unescape eval isFinite isNaN Iterator constructor').split(' '))
  for (let o = self; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) {
    for (const k of ownKeys(o)) {
      if (typeof k === 'symbol' || KEEP.has(k)) continue
      if (!delete o[k]) try { Object.defineProperty(o, k, { value: undefined, writable: false }) } catch { /* stays, and does nothing */ }
    }
  }

  // ── What the code may print ──
  let printed = '', room = 0
  const show = (v) => { if (typeof v === 'string') return v; try { return stringify(v) ?? String(v) } catch { return String(v) } }
  const line = (...all) => {
    const text = `${all.map(show).join(' ')}\n`
    if (text.length > room) { printed += text.slice(0, Math.max(0, room)); room = -1; throw new Loud() }
    room -= text.length
    printed += text
  }
  class Loud extends Error {}
  class Late extends Error { constructor(at) { super('late'); this.at = at } }
  self.console = Object.freeze({ log: line, info: line, warn: line, error: line, debug: line, table: line })

  // ── The check inside every loop (code/guard.js) ──
  let end = Infinity, rounds = 0
  Object.defineProperty(self, '__loop', { value: (at) => { if ((++rounds & 1023) === 0 && now() > end) throw new Late(at); return true } })

  const lineOf = (e, nth = 0) => { const at = [...(e?.stack ?? '').matchAll(/your-code\.js:(\d+)/g)]; return at.length ? +(at[nth] ?? at[0])[1] : undefined }
  const told = (e) => {
    if (e instanceof Loud) return { fault: 'loud' }
    if (e instanceof Late) return { fault: 'slow', line: e.at }
    // The top entry may be the head of the function, the one below it is the call.
    if (e instanceof RangeError && /call stack|recursion/i.test(e.message)) return { fault: 'deep', line: lineOf(e, 1) }
    if (e instanceof RangeError && /array length|buffer|allocation|string length/i.test(e.message)) return { fault: 'memory', line: lineOf(e) }
    let text
    try { text = e instanceof Error ? `${e.name}: ${e.message}` : `Thrown: ${show(e)}` } catch { text = 'An error that cannot be shown' }
    return { fault: 'error', text: text.slice(0, 600), line: lineOf(e) }
  }

  // Only a script of its own tells in which line a mistake in the spelling is.
  const whereIsIt = (code) => new Promise((ok) => {
    const w = new Workers(address(new Blobs([`throw 0;${code}`])))
    const done = (at) => { w.terminate(); ok(at) }
    w.onerror = (e) => { e.preventDefault(); done(e.lineno || undefined) }
    wait(() => done(undefined), 800)
  })

  port.onmessage = async (e) => {
    const { token, code, guard, support, call, inputs, limit, output, answer } = apply(read, e, [])
    const say = (m) => send({ token, ...m })
    const global = eval
    let run
    try {
      const kit = global(`(() => { ${support}\nreturn { TreeNode: typeof TreeNode === 'undefined' ? 0 : TreeNode, ListNode: typeof ListNode === 'undefined' ? 0 : ListNode, plain, tree: typeof treeOf === 'undefined' ? 0 : treeOf, list: typeof listOf === 'undefined' ? 0 : listOf, ring: typeof ringOf === 'undefined' ? 0 : ringOf } })()`)
      if (kit.TreeNode) self.TreeNode = kit.TreeNode
      if (kit.ListNode) self.ListNode = kit.ListNode
      const given = (type, v) => { const base = type.replace(/(\[\])+$/, ''); return base === 'ring' ? kit.ring(v.cells, v.back) : base !== 'tree' && base !== 'list' ? v : type === base ? kit[base](v) : v.map((x) => given(type.slice(0, -2), x)) }
      const guarded = global(`(() => { ${guard}\nreturn guard })()`)(code, {})
      room = output
      end = now() + limit
      const it = global(`${guarded}\n;typeof ${call.name} === "undefined" ? undefined : ${call.name}\n//# sourceURL=your-code.js`)
      if (typeof it !== 'function') return say({ kind: 'whole', fault: 'missing', printed })
      run = (input) => {
        const args = call.takes.map(([k, type]) => given(type, input[k]))
        if (!call.calls) {
          const held = call.stays.map((key) => { const x = args[call.takes.findIndex(([k]) => k === key)]; return [key, x, stringify(kit.plain(x))] })
          const got = stringify(kit.plain(it(...args)))
          return [got, held.find(([, x, was]) => stringify(kit.plain(x)) !== was)?.[0]]
        }
        const one = new it(...args)
        return [stringify(input[call.calls].map(([verb, ...rest]) => kit.plain(one[verb](...rest))))]
      }
    } catch (error) {
      if (error instanceof SyntaxError && !lineOf(error)) return say({ kind: 'whole', fault: 'spelling', text: `${error.message}`.slice(0, 300), line: await whereIsIt(code), printed })
      return say({ kind: 'whole', ...told(error), printed })
    }
    for (let i = 0; i < inputs.length; i++) {
      say({ kind: 'start', i })
      if (i) printed = '' // what was printed while the code was read belongs to the first test
      room = output
      const start = now()
      end = start + limit
      let out
      try {
        const [text = 'null', changed] = run(inputs[i])
        out = text.length > answer ? { fault: 'loud' } : { text, changed }
      } catch (error) { out = told(error) }
      const ms = now() - start
      end = Infinity
      say({ kind: 'done', i, ms, printed, ...out })
      if (out.fault === 'slow') break
    }
    return say({ kind: 'end' })
  }
  send({ kind: 'ready' })
}

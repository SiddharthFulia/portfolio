// Runs a visitor's JavaScript. This text becomes a worker in a cage
// (src/lib/cage.js): no network, no storage, nothing of the page in reach.
// Answers go through a port that only this function knows, so the code cannot
// send one of its own.
//
// Two ways, by `careful`:
//   false   the code as it was written, so the time is its own. Only the page can end it
//   true    with a check in every loop (code/guard.js): slower, but it stops by itself and
//           knows the line. Used for what the page had to end, to name that line
//
// Only the call is timed, neither making the input nor looking at the answer. Before each
// one the page hears `start`, and takes the worker away when it lasts too long. A call
// that is too short for the clock is told at once (`done` with more: true) and then timed
// again and again; `time` has what came of that.
self.onmessage = (first) => {
  self.onmessage = null
  const port = first.data.port
  const { parse, stringify } = JSON, { apply, ownKeys } = Reflect
  const now = performance.now.bind(performance), post = port.postMessage, Blobs = Blob, Workers = Worker, address = URL.createObjectURL.bind(URL)
  const send = (m) => apply(post, port, [m])
  const read = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data').get
  const wait = setTimeout.bind(self)
  const FINE = 5 // ms
  const middle = (all) => { const s = all.slice(all.length >> 1); return s.reduce((a, b) => a + b, 0) / s.length } // the later half, when the engine knows the code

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
  // As Node writes it on our server (code/judge/js.js), everything in one line.
  const quoted = (s) => { const mark = !s.includes("'") ? "'" : !s.includes('"') ? '"' : !s.includes('`') ? '`' : "'"; return mark + stringify(s).slice(1, -1).replaceAll('\\"', '"').replaceAll(mark === "'" ? "'" : '\0', "\\'") + mark }
  const nameOf = (v) => { const p = Object.getPrototypeOf(v); return p ? p.constructor?.name || 'Object' : '[Object: null prototype]' }
  const written = (v, above) => {
    if (typeof v === 'string') return quoted(v)
    if (typeof v === 'bigint') return `${v}n`
    if (typeof v === 'function') return /^class\b/.test(Function.prototype.toString.call(v)) ? `[class ${v.name || '(anonymous)'}]` : v.name ? `[Function: ${v.name}]` : '[Function (anonymous)]'
    if (v === null || typeof v !== 'object') return Object.is(v, -0) ? '-0' : String(v)
    if (v instanceof Error) return above.length ? `[${v.name}: ${v.message}]` : `${v.name}: ${v.message}`
    if (v instanceof Date || v instanceof RegExp) return v instanceof Date ? v.toISOString() : String(v)
    if (above.includes(v)) return '[Circular *1]'
    const name = nameOf(v), list = Array.isArray(v), view = ArrayBuffer.isView(v) && !(v instanceof DataView)
    if (above.length > 2) return list ? '[Array]' : `[${name}]`
    const inner = (x) => written(x, [...above, v]), all = (items, one) => { const some = []; for (const x of items) { if (some.length === 100) break; some.push(one(x)) } return some }
    const more = (n) => (n > 100 ? [`... ${n - 100} more item${n === 101 ? '' : 's'}`] : []), put = (head, [open, close], parts) => `${head}${open}${parts.length ? ` ${parts.join(', ')} ` : ''}${close}`
    if (list || view) return put(view || name !== 'Array' ? `${name}(${v.length}) ` : '', '[]', [...all(v, inner), ...more(v.length)])
    if (v instanceof Map) return put(`${name}(${v.size}) `, '{}', [...all(v, ([k, x]) => `${inner(k)} => ${inner(x)}`), ...more(v.size)])
    if (v instanceof Set) return put(`${name}(${v.size}) `, '{}', [...all(v, inner), ...more(v.size)])
    return put(name === 'Object' ? '' : `${name} `, '{}', Object.keys(v).map((k) => `${/^[a-zA-Z_][a-zA-Z_0-9]*$/.test(k) ? k : quoted(k)}: ${inner(v[k])}`))
  }
  const show = (v) => { if (typeof v === 'string') return v; try { return written(v, []) } catch { return String(v) } }
  const line = (...all) => {
    const text = `${all.map(show).join(' ')}\n`
    if (text.length > room) { printed += text.slice(0, Math.max(0, room)); room = -1; throw new Loud() }
    room -= text.length
    printed += text
  }
  class Loud extends Error {}
  class Late extends Error { constructor(at) { super('late'); this.at = at } }
  self.console = Object.freeze({ log: line, info: line, warn: line, error: line, debug: line, table: line })

  // ── How much memory it may take ── objects, lists and texts have a limit in every browser, the
  // bytes of typed arrays have none. So those of one call are added up. What the code has let go
  // of counts too, since only the browser knows about that: four times the limit of a task is room enough.
  // Lists, objects, texts, maps and sets are held only by the browser's own limit and by the clock: neither the page nor
  // the frame nor the worker can see how much a worker holds (performance.memory stays at 1 MB, and
  // measureUserAgentSpecificMemory is not there for a page that isn't cross-origin isolated).
  const MOST = 4 * 256 * 1024 * 1024
  let bytes = 0
  class Full extends Error {}
  const take = (n) => { if (n > 0 && (bytes += n) > MOST) throw new Full() }
  const Bytes = ArrayBuffer
  const counted = (Real, make) => {
    const Own = function (a, b, c) {
      if (!new.target) throw new TypeError(`Constructor ${Real.name} requires 'new'`)
      const x = make(a, b, c)
      return new.target === Own ? x : Object.setPrototypeOf(x, new.target.prototype)
    }
    Object.defineProperties(Own, { name: { value: Real.name }, prototype: { value: Real.prototype, writable: false } })
    Real.prototype.constructor = self[Real.name] = Object.setPrototypeOf(Own, Real) // slice, map and filter ask it too
  }
  counted(Bytes, (n, more) => { take(Math.max(+n, +more?.maxByteLength || 0)); return new Bytes(n, more) })
  for (const Real of [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array]) {
    const size = Real.BYTES_PER_ELEMENT
    counted(Real, (a, b, c) => {
      if (typeof a === 'number') { take(a * size); return new Real(a) }
      const x = new Real(a, b, c)
      if (!(a instanceof Bytes)) take(x.byteLength)
      return x
    })
  }
  const views = Object.getPrototypeOf(Int8Array.prototype)
  for (const k of ['toSorted', 'toReversed', 'with']) {
    const was = views[k]
    if (was) Object.defineProperty(views, k, { value: { [k](a, b) { const x = apply(was, this, [a, b]); take(x.byteLength); return x } }[k] })
  }

  // ── The check inside every loop ──
  let end = Infinity, rounds = 0
  Object.defineProperty(self, '__loop', { value: (at) => { if ((++rounds & 1023) === 0 && now() > end) throw new Late(at); return true } })

  const lineOf = (e, nth = 0) => { const at = [...(e?.stack ?? '').matchAll(/your-code\.js:(\d+)/g)]; return at.length ? +(at[nth] ?? at[0])[1] : undefined }
  const told = (e) => {
    if (e instanceof Loud) return { fault: 'loud' }
    if (e instanceof Late) return { fault: 'slow', line: e.at }
    if (e instanceof Full) return { fault: 'memory', line: lineOf(e) }
    // The top entry may be the head of the function, the one below it is the call.
    if (e instanceof RangeError && /call stack|recursion/i.test(e.message)) return { fault: 'deep', line: lineOf(e, 1) }
    if (e instanceof RangeError && /array length|buffer|allocation|string length|(map|set) maximum/i.test(e.message)) return { fault: 'memory', line: lineOf(e) }
    let text
    try { text = e instanceof Error ? `${e.name}: ${e.message}` : `Thrown: ${typeof e === 'string' ? e : stringify(e)}` } catch { text = 'An error that cannot be shown' }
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
    const { token, code, guard, support, call, inputs, limit, most, output, answer, careful, fine, submit } = apply(read, e, [])
    const say = (m) => send({ token, ...m })
    const global = eval
    let given, plain, it, again
    try {
      const kit = global(`(() => { ${support}\nreturn { TreeNode: typeof TreeNode === 'undefined' ? 0 : TreeNode, ListNode: typeof ListNode === 'undefined' ? 0 : ListNode, plain, tree: typeof treeOf === 'undefined' ? 0 : treeOf, list: typeof listOf === 'undefined' ? 0 : listOf, ring: typeof ringOf === 'undefined' ? 0 : ringOf } })()`)
      if (kit.TreeNode) self.TreeNode = kit.TreeNode
      if (kit.ListNode) self.ListNode = kit.ListNode
      plain = kit.plain
      given = (type, v) => { const base = type.replace(/(\[\])+$/, ''); return base === 'ring' ? kit.ring(v.cells, v.back) : base !== 'tree' && base !== 'list' ? v : type === base ? kit[base](v) : v.map((x) => given(type.slice(0, -2), x)) }
      const text = careful ? global(`(() => { ${guard}\nreturn guard })()`)(code, {}) : code
      room = output
      say({ kind: 'start', i: -1 })
      end = now() + limit
      it = global(`${text}\n;typeof ${call.name} === "undefined" ? undefined : ${call.name}\n//# sourceURL=your-code.js`)
      if (typeof it !== 'function') return say({ kind: 'whole', fault: 'missing', printed })
    } catch (error) {
      if (error instanceof SyntaxError && !lineOf(error)) return say({ kind: 'whole', fault: 'spelling', text: `${error.message}`.slice(0, 300), line: await whereIsIt(code), printed })
      return say({ kind: 'whole', ...told(error), printed })
    }
    // Everything the call needs is made before the clock starts.
    const ready = (input) => {
      const args = call.takes.map(([k, type]) => given(type, input[k]))
      if (!call.calls) return { args, run: () => it(...args) }
      const steps = input[call.calls].map(([verb, ...rest]) => [verb, rest])
      return { args, run: () => { const made = new it(...args), got = []; for (const [verb, rest] of steps) got.push(made[verb](...rest)); return got } }
    }
    let spent = 0
    const timed = (run) => { const start = now(); end = start + limit; bytes = 0; try { return run() } finally { spent = now() - start; end = Infinity } }

    for (let i = 0, copy; i < inputs.length; i++) {
      if (i) printed = '' // what was printed while the code was read belongs to the first test
      room = output
      spent = 0
      let out
      try {
        copy = stringify(inputs[i])
        again = () => ready(parse(copy))
        const one = ready(inputs[i]), held = call.calls ? [] : call.stays.map((key) => { const x = one.args[call.takes.findIndex(([k]) => k === key)]; return [key, x, stringify(plain(x))] })
        say({ kind: 'start', i })
        const got = timed(one.run), text = stringify(call.calls ? got.map(plain) : plain(got)) ?? 'null'
        const ms = spent, changed = held.find(([, x, was]) => stringify(plain(x)) !== was)?.[0]
        out = text.length > answer ? { fault: 'loud', ms } : { text, changed, ms }
      } catch (error) { out = { ms: spent, ...told(error) } }
      const first = { kind: 'done', i, printed, ...out }, { ms } = out
      if (ms > limit && ms <= most && !careful) {
        // Just over the limit: something else on this computer may have been in the way. The better one counts.
        say({ kind: 'start', i, again: ms })
        try { room = output; timed(again().run); first.ms = Math.min(ms, spent) } catch { /* it was too slow the first time */ }
      }
      if (first.ms > limit && first.fault !== 'deep') { say({ kind: 'done', i, printed: first.printed, line: first.line, ms: first.ms, fault: 'slow' }); break }
      // A Submit ends here, as on our server: the tests behind it are larger.
      if (submit && /^(memory|loud)$/.test(out.fault)) { say(first); break }
      if (!fine || out.fault || ms >= FINE) { say(first); continue }
      say({ ...first, more: true })
      // Browsers round their clock to a tenth of a millisecond, so what is shorter is timed many at once.
      const all = [], until = now() + FINE * 4, many = ms < 0.5 ? Math.min(500, 1 + Math.floor(2e5 / copy.length)) : 1
      try {
        while (all.length < 200 && now() < until) {
          const some = Array.from({ length: many }, again)
          room = output
          timed(() => { for (const { run } of some) { bytes = 0; run() } })
          all.push(spent / many)
        }
      } catch { /* the first time is the one that counts */ }
      say({ kind: 'time', i, ms: many > 1 && all.length ? middle(all) : all.length > 2 ? Math.min(ms, middle(all)) : ms })
    }
    return say({ kind: 'end' })
  }
  send({ kind: 'ready' })
}

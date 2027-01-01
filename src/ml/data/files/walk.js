// Bytes that are fed in and walked over as far as they go, for XML and JSON of any length.
// walk.step(buf, from, end, last) works through them and gives the place it got to: what is left waits for the next bytes. Of use for a walk:
//   walk.waits   set by it: something that has to come first. walk.over: nothing more is needed. walk.base: where in the file buf[0] stands
// After `end` come 16 zeros, so that a look at the next few letters never sees old ones. Yields after every part.
import { MB } from './source.js'

export async function* through(parts, walk, { most = 48 * MB, tooLong, first = null } = {}) {
  let buf = new Uint8Array(65536), from = 0, end = 0, begun = false
  walk.base ??= 0
  const go = async (last) => { for (;;) { from = walk.step(buf, from, end, last); if (!walk.waits) return; const wait = walk.waits; walk.waits = null; await wait() } }
  for await (const p of parts) {
    if (!begun) { begun = true; first?.(p) }
    const left = end - from
    if (end + p.length + 16 > buf.length) {
      if (left > most) throw tooLong()
      if (left + p.length + 16 > buf.length / 2) { const big = new Uint8Array(2 * (left + p.length + 16)); big.set(buf.subarray(from, end)); buf = big } else buf.copyWithin(0, from, end)
      walk.base += from
      from = 0; end = left
    }
    buf.set(p, end); end += p.length; buf.fill(0, end, end + 16)
    await go(false)
    yield
    if (walk.over) return
  }
  await go(true)
}

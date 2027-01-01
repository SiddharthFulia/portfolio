// Unpacks gzip and deflate as a stream: unpack(blob, 'gzip' | 'deflate-raw', { control, onRead }) gives the bytes, a few at a time.
// The browser does it itself, about twice as quickly as a script. What it can't do (several gzip parts in one file, as bgzip and `cat a.gz b.gz` make
// them, or an older browser) is done by fflate, which goes on where the browser gave up.
import { damaged, partsOf } from './source.js'

const own = (how) => { try { return new DecompressionStream(how) } catch { return null } }

export async function* unpack(blob, how, options = {}) {
  const box = own(how)
  let given = 0
  if (box) {
    const parts = partsOf(blob, options)
    const lane = new ReadableStream({ async pull(to) { const { done, value } = await parts.next(); if (done) to.close(); else to.enqueue(value) } }, { highWaterMark: 0 }).pipeThrough(box).getReader()
    try {
      for (;;) {
        const { done, value } = await lane.read()
        if (done) return
        given += value.length
        yield value
      }
    } catch (e) {
      if (e?.friendly || e?.code === 'stopped') throw e
      if (how !== 'gzip') throw damaged()
    } finally { lane.cancel().catch(() => {}) }
  }
  const { slowly } = await import('./inflate-slow.js')
  yield* slowly(blob, how, { ...options, onRead: given ? null : options.onRead, skip: given })
}

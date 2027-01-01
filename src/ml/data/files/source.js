// The bytes of a file, a part at a time, and what can go wrong with them.
import { friendly } from '../limits.js'

export const MB = 1048576
export const lost = (e) => (e?.friendly || e?.code === 'stopped' ? e : Object.assign(friendly('The file can\'t be read any more. It was changed, moved or taken away since it was chosen. Please choose it again.', 'FILE'), { cause: e }))
/**
 * A computer with a lot to do can fail to read a file for a moment: it is tried four times within a second before the file counts as gone.
 * A browser never reads a file again whose date has moved since it was opened, even if nothing else is different. A text of store.js can be opened anew (`again`), a file of the visitor can't.
 */
export async function bytesOf(blob, from, to) {
  for (let wait = 50; ; wait *= 4) try { return new Uint8Array(await (blob.fresh ?? blob).slice(from, to).arrayBuffer()) } catch (e) {
    if (wait > 800) throw lost(e)
    await new Promise((go) => setTimeout(go, wait))
    if (blob.again) blob.fresh = await blob.again().catch(() => null)
  }
}
export const damaged = (what = 'packed file') => friendly(`This ${what} is damaged or not complete. Try to get it once more.`, 'DAMAGED')
/** What a wrong byte does to a reader: it looks for something outside of the file. */
export const understood = (e) => (e instanceof RangeError ? Object.assign(/alloc|array length/i.test(e.message) ? friendly('There is not enough memory for this file on this device.', 'MEMORY') : damaged('file'), { cause: e }) : e)
const stopped = () => Object.assign(new Error('Reading was stopped.'), { friendly: true, code: 'stopped' })
/** Between two parts: may it go on? control: { stopped, wait() } */
export async function goOn(control) {
  if (control?.stopped) throw stopped()
  const hold = control?.wait?.()
  if (hold) { await hold; if (control.stopped) throw stopped() }
}
/** The bytes one part after the other. */
export async function* partsOf(blob, { control, onRead, size = MB } = {}) {
  for (let at = 0; at < blob.size; at += size) {
    await goOn(control)
    const part = await bytesOf(blob, at, Math.min(blob.size, at + size))
    onRead?.(part.length)
    yield part
  }
}

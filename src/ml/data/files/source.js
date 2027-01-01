// The bytes of a file, a part at a time, and what can go wrong with them.
import { friendly } from '../limits.js'

export const MB = 1048576
export const lost = (e) => (e?.friendly || e?.code === 'stopped' ? e : friendly('The file can\'t be read any more. It was changed, moved or taken away since it was chosen. Please choose it again.', 'FILE'))
export const bytesOf = async (blob, from, to) => { try { return new Uint8Array(await blob.slice(from, to).arrayBuffer()) } catch (e) { throw lost(e) } }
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

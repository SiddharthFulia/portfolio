// A place for bytes that come one part after the other and are read again from anywhere: makeStore() → { size, write(bytes), done() → Blob, drop() }.
// Up to ROOM they stay in memory. More goes into a file of the browser that only this page can see. It is deleted when the next but two files
// has come, when the page is closed (pieces-client.js), and at the latest the next time something is unpacked here.
import { friendly } from '../limits.js'
import { MB } from './source.js'

const ROOM = 48 * MB, FOLDER = 'ml-files'
const canFile = () => typeof FileSystemFileHandle !== 'undefined' && 'createSyncAccessHandle' in FileSystemFileHandle.prototype && Boolean(navigator.storage?.getDirectory && navigator.locks)
const full = () => friendly('There is not enough free space on this device to unpack this file. Make some room, or import a smaller part of it.', 'SPACE')

/** As long as the lock is held somebody needs the file. */
const hold = (name) => new Promise((yes, no) => { navigator.locks.request(name, () => new Promise((free) => { yes(free) })).catch(no) })
let folder = null, tidied = null
const openFolder = async (create) => (await navigator.storage.getDirectory()).getDirectoryHandle(FOLDER, { create })
/** Files that a page left behind when it was closed without a word. */
async function tidy() {
  try {
    const dir = await openFolder(false)
    for await (const name of dir.keys()) await navigator.locks.request(`${FOLDER}/${name}`, { ifAvailable: true }, (lock) => lock && dir.removeEntry(name)).catch(() => {})
  } catch { /* there is none, or this browser keeps no files in a private window */ }
}
if (canFile()) tidied = tidy()

async function openFile() {
  if (!canFile()) return null
  try {
    await tidied
    folder ??= await openFolder(true)
    const name = crypto.randomUUID(), free = await hold(`${FOLDER}/${name}`)
    try {
      const handle = await folder.getFileHandle(name, { create: true }), to = await handle.createSyncAccessHandle()
      let size = 0
      const gone = async () => { await folder.removeEntry(name).catch(() => {}); free() }
      return {
        folder, name,
        write(bytes) { let n = 0; try { n = to.write(bytes, { at: size }) } catch { /* full */ } if (n !== bytes.length) throw full(); size += n },
        async done() { to.flush(); to.close(); return Object.assign(await handle.getFile(), { again: () => handle.getFile() }) },
        async drop() { try { to.close() } catch { /* it is closed */ } await gone() },
      }
    } catch (e) { free(); throw e }
  } catch { return null }
}

/** disk: false keeps everything out of files: for a table that is small enough to be held, and that outlives its worker. */
export function makeStore({ room = ROOM, disk = false } = {}) {
  let parts = [], held = 0, size = 0, file = null, asked = false
  return {
    get size() { return size },
    /** Where the file lies, for the page that deletes it when it is closed. */
    get place() { return file && { folder: file.folder, name: file.name } },
    /** Takes a copy. */
    async write(bytes) {
      size += bytes.length
      if (file) { file.write(bytes); return }
      parts.push(bytes.slice()); held += bytes.length
      if (held <= room) return
      if (disk && !asked) { asked = true; file = await openFile() }
      if (file) for (const p of parts) file.write(p)
      parts = file ? [] : [new Blob(parts)]                                       // without files: handed to the browser, which puts large ones on the disk by itself
      held = 0
    },
    async done() { if (file) return file.done(); const blob = new Blob(parts); parts = []; return blob },
    async drop() { parts = []; await file?.drop() },
  }
}

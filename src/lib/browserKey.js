// Some things on the server belong to a browser, without an account: what it made (films,
// pictures, sounds, downloads) and its chess games. For each of the two parts the browser
// makes one random key and sends it as X-Client-Key; the server keeps its hash next to the
// thing, and gives the rest of a job (the photo that was sent in, the words) and the buttons
// that change it to this browser and to the owner only.

const WORK = 'ytdl'   // named after the first pages that had it: downloads are found with it
const KNOWN_BY_IT = /^\/api\/(audio|cinema|image-enhance|job-logs|lipsync|mesh|room|sentinel|yt-dl)(\/|$)/
const GOOD = /^[\w-]{24,100}$/          // what the server takes
const slot = (part) => `sid-${part}-key`
const held = {}   // when nothing can be stored, it lasts until the page is reloaded

export function browserKey(part = WORK) {
  if (held[part]) return held[part]
  let key = null
  try { key = localStorage.getItem(slot(part)) } catch { /* storage refused */ }
  if (!GOOD.test(key ?? '')) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('')
    try { localStorage.setItem(slot(part), key) } catch { /* switched off or full */ }
  }
  return (held[part] = key)
}

/** False where the browser refuses storage: what belongs to the key is out of reach after a reload. */
export function keyStays(part = WORK) {
  try { return localStorage.getItem(slot(part)) === browserKey(part) } catch { return false }
}

/** Has this browser made a key before? Whoever has none has nothing on the server, so there is nothing to ask for. */
export function hasKey(part = WORK) {
  if (held[part]) return true
  try { return GOOD.test(localStorage.getItem(slot(part)) ?? '') } catch { return false }
}

/** The headers of a request to this path: the key where the server asks for it, else none. */
export const keyFor = (path) => (KNOWN_BY_IT.test(path) ? { 'X-Client-Key': browserKey() } : {})

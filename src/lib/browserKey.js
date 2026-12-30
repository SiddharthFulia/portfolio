// Some things on the server belong to a browser, without an account: downloads,
// saved chess games. For each part the browser makes one random key and sends it as
// X-Client-Key; the server stores a hash of it. A key is only good for its part.

const GOOD = /^[\w-]{24,100}$/          // what the server takes
const slot = (part) => `sid-${part}-key`
const held = {}

export function browserKey(part) {
  if (held[part]) return held[part]
  let key = null
  try { key = localStorage.getItem(slot(part)) } catch { /* storage refused */ }
  if (!GOOD.test(key ?? '')) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('')
    try { localStorage.setItem(slot(part), key) } catch { /* lasts until reload */ }
  }
  return (held[part] = key)
}

/** False where the browser refuses storage: what belongs to the key is out of reach after a reload. */
export function keyStays(part) {
  try { return localStorage.getItem(slot(part)) === browserKey(part) } catch { return false }
}

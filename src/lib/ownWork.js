// What this browser made, lane by lane. The server lists everybody's work only with
// the Vault open; without it a page shows these, each one asked for by its id.
const KEPT = 36          // per lane, the newest
const AT_ONCE = 6        // questions to the server at a time
const FRESH = 5 * 60_000
const place = (lane) => `sid-own-${lane}`
const idOf = (entry) => entry?.id ?? entry
const memory = {}        // when the storage is full or switched off: until the page is left

export const vaultOpen = () => { try { return !!localStorage.getItem('sid-vault-token') } catch { return false } }

/** Ids, newest first, or whatever keepOwn() was given for this lane. */
export function ownWork(lane) {
  if (memory[lane]) return memory[lane]
  try {
    const kept = JSON.parse(localStorage.getItem(place(lane)) || '[]')
    return Array.isArray(kept) ? kept : []
  } catch { return [] }
}
function write(lane, entries) {
  try { localStorage.setItem(place(lane), JSON.stringify(entries)); delete memory[lane] } catch { memory[lane] = entries }
}
const without = (lane, id) => ownWork(lane).filter((entry) => idOf(entry) !== id)
export function keepOwn(lane, entry) {
  if (idOf(entry)) write(lane, [entry, ...without(lane, idOf(entry))].slice(0, KEPT))
}

// What is over is not asked for again when only the filter changes.
const OVER = ['completed', 'failed']
const over = new Map()
async function one(lane, id, ask) {
  const key = `${lane} ${id}`
  const was = over.get(key)
  if (was && Date.now() - was.at < FRESH) return { data: was.data }
  const answer = await ask(id)
  if (OVER.includes(answer.data?.status)) over.set(key, { data: answer.data, at: Date.now() })
  if (!answer.data && /not found$/i.test(answer.error)) write(lane, without(lane, id))   // deleted
  return answer
}

/** The same answer as a list of the server. `ask(id)` gives { data, error } of one.
 *  It asks for no more than this page needs. */
export async function listOwn(lane, ask, { status, page = 1, limit = 24 } = {}) {
  const ids = ownWork(lane)
  const found = []
  let asked = 0, wrong
  while (asked < ids.length && found.length < page * limit) {
    const some = ids.slice(asked, asked += AT_ONCE)
    for (const { data, error } of await Promise.all(some.map((id) => one(lane, id, ask)))) {
      if (!data) wrong ||= !/not found$/i.test(error) && error
      else if (!status || status === 'all' || data.status === status) found.push(data)
    }
    if (wrong && !found.length) return { data: null, error: wrong }
  }
  return { data: { items: found.slice((page - 1) * limit, page * limit), total: found.length + Math.max(0, ids.length - asked), page }, error: null }
}

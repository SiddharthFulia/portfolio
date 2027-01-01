// Machine learning as the owner of the site sees it: Settings, Machine learning. All of it is behind the vault.
// Contract: the top of sid-be/controllers/admin/ml.js. Names, sizes, times and whose it is; for rows, columns, recipes
// and results the server has no route.
//
// A name or a search travels in a body and never in an address: web servers write every address into their logs.
import { createFrameParser } from '../components/swarm/lib/sse'
import { ENDPOINTS } from './endpoints'
import { pauseOf } from './ml'
import { del, get, post, vaultHeaders, withVaultRetry } from './request'

const AT = ENDPOINTS.ADMIN_ML, BASE = `${import.meta.env.VITE_BE_URL || 'http://localhost:4001'}${AT}`
const SHORT = { timeout: 10_000 }, LOOK = { ...SHORT, lookup: true }, LONG = { timeout: 120_000 } // two hundred at once, or everything of somebody, take their time
const settled = async (asked) => { try { return { data: (await asked).data, error: null, status: 200 } } catch (err) { return { data: null, error: err.message, status: err.status ?? 0 } } }

/** What was trained in the last days, by model, place and end. */
export const mlDays = (days) => settled(get(AT, { days }, SHORT))
/** kind: runs, datasets, models or people -> { items, next, total } */
export const mlList = (kind, { q, ...list }) => settled(q ? post(`${AT}/search`, { kind, q, ...list }, LOOK) : get(`${AT}/${kind}`, list, SHORT))
/** How these stand now. What is gone isn't among them. */
export const mlThese = (kind, ids) => settled(post(`${AT}/search`, { kind, ids }, LOOK))
export const mlStop = (id) => settled(post(`${AT}/runs/${id}/stop`, {}, SHORT))
/** One or up to 200 at once -> { deleted: { runs, datasets, models, bytes }, missing } */
export const mlDelete = (kind, ids) => settled(ids.length === 1 ? del(`${AT}/${kind}/${ids[0]}`, LONG) : post(`${AT}/delete`, { kind, ids }, LONG))
/** on: false takes no new runs there. why: a note that only the owner sees. */
export const mlPlace = (where, on, why) => settled(post(`${AT}/places/${where}`, { on, ...(why && { why }) }, SHORT))
export const mlPressed = () => settled(get(`${AT}/log`, {}, SHORT))

const SILENCE = 12_000 // a picture comes every second

/**
 * What goes on right now, until stop(). A line that drops is opened again, with pauses that grow.
 *   onEvent({ type: 'live.now' | 'live.line' | 'live.failed', at, … })
 *   onLink('open' | 'lost' | 'locked' | 'off', words)     locked: the vault was not opened. off: the server has no such page, or it is not ready
 */
export function watchMl({ onEvent, onLink }) {
  let over = false, turn = 0, open = null, wake = null
  const wait = (ms) => new Promise((go) => {
    const done = () => { clearTimeout(t); window.removeEventListener('online', done); wake = null; go() }, t = setTimeout(done, ms)
    window.addEventListener('online', done)
    wake = done
  })
  async function read() {
    open = new AbortController()
    const hush = () => setTimeout(() => open.abort(), SILENCE)
    let quiet = null
    try {
      // The window of the vault may stand open for as long as it takes: only the line itself has a clock.
      const res = await withVaultRetry(async () => { clearTimeout(quiet); quiet = hush(); const got = await fetch(`${BASE}/live`, { cache: 'no-store', signal: open.signal, headers: { Accept: 'text/event-stream', ...vaultHeaders() } }); clearTimeout(quiet); return got }, `GET ${AT}/live`)
      if (!res.ok) { const body = await res.json().catch(() => null); throw Object.assign(new Error(body?.message ?? ''), { status: res.status, rest: body?.retryAfterMs }) }
      quiet = hush()
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader(), parse = createFrameParser()
      for (;;) {
        const { value, done } = await reader.read()
        if (done || over) return
        clearTimeout(quiet); quiet = hush()
        for (const event of parse(value)) { turn = 0; onLink('open'); onEvent(event) }
      }
    } finally { clearTimeout(quiet) }
  }
  (async () => {
    while (!over) {
      let more = 0, said = 'lost', words = ''
      try { await read() } catch (e) {
        if (over) return
        if (e.status === 401 || e.status === 403) { over = true; onLink('locked'); return }
        if (e.status >= 400) { said = 'off'; words = e.message }
        more = e.rest ?? 0
      }
      if (over) return
      turn += 1
      if (turn > 1 || said === 'off') onLink(said, words) // once it may drop without a word: the server ends each line after an hour
      await wait(Math.max(more, pauseOf(turn - 1, { first: 500, most: 15_000 })))
    }
  })()
  return { stop() { over = true; open?.abort(); wake?.() } }
}

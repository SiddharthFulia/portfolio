// How an answer of /admin/care is read (src/api/care.js). Nothing of the browser in here, so
// that node can test it (scripts/test-care.mjs).

/** What went wrong, or null. When an answer takes long, the server begins to send before it knows how it ends:
    then a failure comes with status 200, and only its body says so. */
export function failureIn(body) {
  if (body === null || typeof body !== 'object') return { code: 'UNKNOWN', message: '' }
  if (!body.error && body.status !== false && body.data !== undefined) return null
  const text = (x) => (typeof x === 'string' ? x : '')
  return { code: text(body.code) || 'UNKNOWN', message: text(body.message) || text(body.error), data: body.data ?? null, retryAfterMs: body.retryAfterMs ?? null }
}

/** Asks with the vault's key of this moment, `keyNow()`. A question that was still under way when the vault was opened again is
    refused for its old key. That says nothing about the vault of now, so it is asked again with the new one. Was refused
    means that nothing was done, so this is right for orders, too. */
export async function withKeyOfNow(keyNow, ask) {
  for (;;) {
    const mine = keyNow()
    try { return await ask() } catch (e) {
      const next = keyNow()
      if (e?.code !== 'VAULT' || !next || next === mine) throw e
    }
  }
}

const rest = (ms) => new Promise((go) => setTimeout(go, ms))
/** For an answer the server works on for long. Something on the way may cut it off before, while the server goes on and gives
    the same answer to whoever asks next. So it is asked for once more, quietly, until `most` ms are over. A server that
    gives no sign of life `quick` times in a row, each time at once, isn't at work: that isn't waited for. */
export async function patiently(ask, { most, quick = 4, now = Date.now, pause = rest }) {
  const end = now() + most
  for (let row = 0; ;) {
    const from = now()
    try { return await ask(end - from) } catch (e) {
      row = now() - from < 2500 ? row + 1 : 0
      if (e?.code !== 'AWAY' || row >= quick || now() + 2000 >= end) throw e
      await pause(2000)
    }
  }
}

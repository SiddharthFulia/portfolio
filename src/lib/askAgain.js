// A lookup that got no answer is asked again, quietly. When the API restarts it is away for under a second
// as a rule, and nobody has to see an error for that. Only for lookups: what is sent is never repeated.
// Nothing of the browser in here, so that node can test it (scripts/test-ask-again.mjs).

export const WAITS = [700, 1500]  // ms before the second and the third time
const QUICK = 3000                // what took longer to fail wasn't a server that is away for a moment
const AWAY = [502, 503, 504]      // the web server in front says so while nobody is behind it

/** Did our own server say it? Then it is there, and it means what it says. Only RESTARTED are the last words of one
    that goes this very moment, to whoever still waited for an answer. */
async function inOwnWords(res) {
  const body = await res.clone().json().catch(() => null)
  if (body?.code === 'RESTARTED') return false
  return !!(res.headers.get('Retry-After') || body?.message || body?.code || body?.error || body?.retryAfterMs)
}

const ended = (signal) => signal.reason ?? new DOMException('The call was ended', 'AbortError')
const rest = (ms, signal) => new Promise((go, stop) => {
  const end = () => { clearTimeout(timer); stop(ended(signal)) }
  const timer = setTimeout(() => { signal?.removeEventListener('abort', end); go() }, ms)
  signal?.addEventListener('abort', end, { once: true })
})

/** `ask` makes the request afresh each time. `useless()`: nobody waits for it any more, or there is no connection.
    A little is added to or taken from each wait, so that many pages don't come back in the same moment. */
export async function askAgain(ask, { signal, useless = () => false, waits = WAITS, now = Date.now, chance = Math.random } = {}) {
  for (let turn = 0; ; turn += 1) {
    const from = now()
    let res, lost
    try {
      res = await ask()
      if (!AWAY.includes(res.status) || await inOwnWords(res)) return res
    } catch (e) {
      if (!(e instanceof TypeError)) throw e // ended, or its time was up
      lost = e
    }
    if (turn === waits.length || now() - from >= QUICK || signal?.aborted || useless()) {
      if (lost) throw lost
      return res
    }
    await rest(waits[turn] * (0.9 + chance() * 0.2), signal)
  }
}

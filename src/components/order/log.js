// The log of an order: how its lines are put together, followed and said. Nothing of the browser in here,
// so that node can test it (scripts/test-queues-owner.mjs).
//
//   Line   { n, at, step, say, before, part }   step: received, line, taken, work, again, finished, failed, stopped
//          before: how many are before it in the line     part: how far it is, 0 to 1
//   Frame  { lines: [Line], state, end }   a line comes again with the same n and newer words, as long as it goes on

const OVER = new Set(['finished', 'failed', 'stopped'])
const SAME = { completed: 'finished', done: 'finished', ready: 'finished', error: 'failed', cancelled: 'stopped', canceled: 'stopped', pending: 'queued', rendering: 'processing', running: 'processing', live: 'processing', analyzing: 'processing' }
/** The five states, whatever the page that ordered calls them. */
export const stateOf = (word) => SAME[word] ?? (['queued', 'processing', 'finished', 'failed', 'stopped'].includes(word) ? word : null)
export const isOver = (state) => OVER.has(stateOf(state))

/** Lines that come twice are there once, in their newest words. */
export function addLines(was, more) {
  const all = new Map(was.map((l) => [l.n, l]))
  for (const l of more ?? []) if (Number.isFinite(l?.n)) all.set(l.n, l)
  return [...all.values()].sort((a, b) => a.n - b.n)
}

const WORD = { queued: 'Waiting in line', processing: 'Being made', finished: 'Done', failed: 'Didn\'t work out', stopped: 'Stopped' }
/** The one line that always stands there: { word, tone }. `lines`: what the log says, if somebody has opened it. */
export function nowSays(state, lines = []) {
  const last = lines.at(-1), s = stateOf(state) ?? 'queued', tone = { queued: 'wait', processing: 'now', finished: 'good', failed: 'bad', stopped: 'none' }[s]
  if (s === 'queued' && last?.step === 'line' && last.before > 0) return { word: `${WORD.queued}, ${last.before} before it`, tone }
  if (s === 'processing' && last?.step === 'work' && last.part > 0 && last.part < 1) return { word: `${WORD.processing}, ${Math.round(last.part * 100)}%`, tone }
  return { word: WORD[s], tone }
}

const FOR_GOOD = new Set(['OLD', 'NO_ORDER', 'NO_SUCH', 'VAULT']), LOOK = 4000
/**
 * Follows the log to its end, also through a restart of the server.
 *   read(since, { signal, onOpen, onEvent })   one connection, with every line from number `since` on
 *   ask(since) → frame   the same once. Used while the server has too many streams open
 *   onFrame(frame)   onAway(true | false)   nobody answers, or somebody does again   onGone(error)   there is no log to read
 * → stop()
 */
export function followLog({ read, ask, onFrame, onAway, onGone, pause = (ms) => new Promise((go) => setTimeout(go, ms)) }) {
  let n = 0, over = false, open = null
  const take = (frame) => {
    if (over) return
    for (const l of frame.lines ?? []) if (l.n > n) n = l.n
    onFrame(frame)
    if (frame.end) { over = true; open.abort() }
  }
  async function run() {
    for (let silent = 0; !over;) {
      let answered = false, later = 1000
      const there = () => { answered = true; if (silent && !over) onAway?.(false); silent = 0 }
      open = new AbortController()
      try {
        // From the last line on, and with it: it may have gone on meanwhile.
        await read(n, { signal: open.signal, onOpen: there, onEvent: take })
      } catch (error) {
        if (over) return
        let e = error
        if (e?.status === 429 && ask) try { const frame = await ask(n); if (over) return; there(); take(frame); later = Math.max(LOOK, e.retryAfterMs ?? 0); e = null } catch (next) { e = next }
        if (over) return
        if (FOR_GOOD.has(e?.code) || e?.status === 404 || e?.status === 403) { over = true; onGone?.(e); return }
      }
      if (over) return
      if (!answered && (silent += 1) === 1) onAway?.(true)
      await pause(answered ? later : Math.min(15_000, 2000 * silent))
    }
  }
  run()
  return () => { over = true; open?.abort() }
}

// Follows a job to its end, also through a restart of the server that tells of it. A stream
// that drops is taken up again at the line it had reached. Nobody has to hear of that,
// unless the next try gets no answer either: then the server is away, from that moment on.
//
//   read(after, { signal, onOpen, onEvent })   one connection. Ends when it ends, throws a
//                                              CareError (src/api/care.js) without an answer
//   onLine(line)    each line once, in order
//   onAway(since)   the server is away since then, null: it is back
//   onHeld(error)   the server answers, but not with the lines (too many are listening). null: it does again
//   onEnd(line)     { end: 'done' | 'failed', freedBytes, code }
//   onGone(error)   it can't be followed any more: the vault is closed, or nobody knows the job
// → { stop(), now() }   now(): try again at once
const FOR_GOOD = new Set(['VAULT', 'OLD', 'NO_JOB'])
const PAUSE = (tries) => (tries < 60 ? 2000 : 5000), SOON = 300

export function follow({ read, after = 0, onLine, onAway, onHeld, onEnd, onGone, now = Date.now, pause = setTimeout, unpause = clearTimeout }) {
  let n = after, over = false, tries = 0, since = null, held = false, wake = null, open = null
  const rest = (ms) => new Promise((go) => { const t = pause(() => { wake = null; go() }, ms); wake = () => { unpause(t); wake = null; go() } })
  const back = () => { tries = 0; if (since !== null) { since = null; onAway?.(null) } }
  const hold = (e) => { if (held || e) { held = !!e; onHeld?.(e) } }

  async function run() {
    while (!over) {
      let answered = false, heard = false, later = null
      open = new AbortController()
      try {
        await read(n, {
          signal: open.signal,
          onOpen: () => { answered = true; if (!over) { back(); hold(null) } },
          onEvent: (line) => {
            if (over || !(line.n > n)) return
            n = line.n; heard = true
            if (line.end) { over = true; onEnd?.(line); open.abort() } else onLine?.(line)
          },
        })
      } catch (e) {
        if (over) return
        if (FOR_GOOD.has(e?.code)) { over = true; onGone?.(e); return }
        if (!answered && e?.status && e.code !== 'AWAY') { back(); hold(e); later = e.retryAfterMs ?? 5000 } else if (!answered && since === null) { since = now(); onAway?.(since) }
      }
      if (over) return
      await rest(later ?? (heard ? SOON : PAUSE(answered ? 0 : ++tries)))
    }
  }
  run()
  return { stop() { over = true; open?.abort(); wake?.() }, now() { wake?.() } }
}

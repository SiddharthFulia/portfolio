// How long somebody really plays, without a page around it (usePlayed.js has that).
// Time runs from the first move on, and stands while the game rests, is not to be seen,
// or nobody has touched anything for some minutes.
//
//   run(on)   the game is running, or not
//   sign()    a move, or `move: false` for a sign that somebody is there
//   end()     the round is over, the next one is another play
//   flush()   hand over what has come together: keep(seconds) for this browser,
//             send({ round, seconds }) for the counters
//
// The first report of a round needs ten seconds. A shorter one is no play; its time goes
// on into the next round, so that ten rounds of six seconds are not lost.

export const LEAST = 10, QUIET = 5 * 60_000, MOST = 4 * 3600
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')

export default function playClock({ keep, send, now = () => performance.now(), id = newId }) {
  let on = false, begun = false, since = null, seen = 0
  let own = 0, open = 0 // ms not yet kept, not yet sent
  let round = id(), told = false

  const add = () => {
    if (since === null) return
    const t = now(), ms = Math.max(0, Math.min(t, seen + QUIET) - since)
    own += ms; open += ms; since = t
  }
  const go = () => {
    if (on && begun) since ??= now()
    else { add(); since = null }
  }
  return {
    run(is) { on = is; if (is) seen = now(); go() },
    sign({ move = true } = {}) { add(); seen = now(); begun ||= move; go() },
    end() {
      this.flush()
      if (told) { round = id(); told = false }
      begun = false
      go()
    },
    flush() {
      add()
      const mine = Math.floor(own / 1000), all = Math.floor(open / 1000)
      if (mine) { own -= mine * 1000; keep(mine) }
      if (all < (told ? 1 : LEAST)) return
      open -= all * 1000
      told = true
      send({ round, seconds: Math.min(all, MOST) })
    },
  }
}

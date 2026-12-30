// Somebody with ordinary eyes and hands, for the tests that ask whether a game
// can be won: they see the game a quarter of a second late, press five keys a
// second at most, are never exact, now and then far off, and overlook something
// one time in twenty.
//
//   const who = human(seed)
//   who.see(now, picture)     the picture of 250 ms ago; `now` in seconds
//   who.off(few, many)        how far off, this time
//   who.forgets()             true one time in twenty
//   who.press(now)            false while the last key is less than 200 ms ago
//
//   table(play, modes, rounds)   play(cfg, seed) → { won, seconds, more }; prints how often it was won
export const LATE = 0.25, APART = 0.2, FORGETS = 1 / 20

export const dice = (seed) => {
  let a = (Math.imul(seed + 1, 0x9E3779B1) ^ 0x5bd1e995) | 0
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function human(seed) {
  const any = dice(seed), seen = []
  let last = -1
  const bell = () => Math.sqrt(-2 * Math.log(1 - any())) * Math.cos(2 * Math.PI * any())
  return {
    any,
    see(now, picture) {
      seen.push([now, picture])
      while (seen.length > 1 && seen[1][0] <= now - LATE + 1e-9) seen.shift()
      return seen[0][1]
    },
    off: (few, many) => bell() * (any() < FORGETS ? many : few),
    forgets: () => any() < FORGETS,
    press(now) { if (now - last < APART) return false; last = now; return true },
  }
}

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1]
export function table(play, modes, rounds = 200) {
  const won = {}
  for (const [name, cfg] of Object.entries(modes)) {
    const all = Array.from({ length: rounds }, (_, i) => play(cfg, 7 + i * 13)), wins = all.filter((r) => r.won)
    won[name] = Math.round(wins.length / rounds * 100)
    console.log(`${name.padEnd(8)} won ${String(won[name]).padStart(3)} % of ${rounds}   a win takes ${wins.length ? Math.round(middle(wins.map((r) => r.seconds))) : '-'} s, a round lost ${wins.length < rounds ? Math.round(middle(all.filter((r) => !r.won).map((r) => r.seconds))) : '-'} s${all[0].more === undefined ? '' : `   in the middle ${middle(all.map((r) => r.more))}`}`)
  }
  return won
}

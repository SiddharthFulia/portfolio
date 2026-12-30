// The clock of Sudoku and Minesweeper around their pause, with a made-up time:
//   node scripts/test-play-clock.mjs
import playClock from '../src/components/arcade/puzzle/playClock.js'
import stopwatch from '../src/components/arcade/puzzle/stopwatch.js'
import { newGame, pack, unpack, generatePuzzle } from '../src/pages/arcade/sudoku/engine.js'

// A time that only moves when told to, a page that can be hidden, and a game
// that does with them what both games do.
function game({ part, hidden = false } = {}) {
  let t = 0, id = 0, bells = new Map(), ears = new Set(), stop = null
  const page = { hidden, addEventListener: (_, does) => ears.add(does), removeEventListener: (_, does) => ears.delete(does) }
  const g = {
    seconds: 0, paused: false,
    watch: stopwatch((n) => { g.seconds += n }, part, { now: () => t, later: (ring, ms) => { bells.set(++id, { at: t + ms, ring }); return id }, never: (key) => bells.delete(key) }),
    play() { g.paused = false; stop = playClock(g.watch, g.pause, page) },
    pause() { g.paused = true; stop?.(); stop = null },
    hide(yes) { page.hidden = yes; for (const does of [...ears]) does() },
    pass(ms) {
      const end = t + ms
      for (;;) {
        const [key, bell] = [...bells].sort((a, b) => a[1].at - b[1].at)[0] ?? []
        if (!bell || bell.at > end) break
        bells.delete(key); t = bell.at; bell.ring()
      }
      t = end
    },
    left: () => bells.size + ears.size,
  }
  return g
}

let bad = 0
const same = (what, is, should) => { if (is !== should) bad++; console.log(`${is === should ? 'ok  ' : 'FAIL'} ${what}: ${is}${is === should ? '' : `, should be ${should}`}`) }

let g = game()
g.play(); g.pass(10_000)
same('ten seconds of play', g.seconds, 10)
g.pass(400); g.pause(); g.pass(60_000)
same('a minute of pause, or of reading the rules', g.seconds, 10)
same('nothing is left running in the pause', g.left(), 0)
g.play(); g.pass(599)
same('0.999 s after the last full second', g.seconds, 10)
g.pass(1)
same('and the second is full', g.seconds, 11)

g = game()
for (let i = 0; i < 40; i++) { g.play(); g.pass(900); g.pause(); g.pass(3000) }
same('forty pauses, 0.9 s of play between them', g.seconds, 36)

g = game()
g.play(); g.pass(5300); g.hide(true)
same('a hidden tab is a pause', g.paused, true)
g.pass(3_600_000); g.hide(false); g.pass(5000)
same('an hour later nothing has counted, also not by looking at it again', g.seconds, 5)
g.play(); g.pass(700)
same('it goes on where it stood', g.seconds, 6)

g = game({ hidden: true })
g.play(); g.pass(600_000)
same('a page opened in the background does not count', g.seconds, 0)
g.hide(false); g.pass(3000)
same('but from the first look on, without a pause', `${g.seconds} ${g.paused}`, '3 false')

const wall = newGame(generatePuzzle(40)), again = (more) => unpack(JSON.parse(JSON.stringify({ ...pack(wall), ...more })))
g = game()
g.play(); g.pass(7300)
const kept = again({ seconds: g.seconds, part: g.watch.begun() })
g = game({ part: kept.part })
g.play(); g.pass(699)
same('Sudoku loaded again after 7.3 s: 0.699 s later', kept.seconds + g.seconds, 7)
g.pass(1)
same('and 0.7 s later', kept.seconds + g.seconds, 8)
const old = again({ seconds: 77, part: undefined })
same('a game saved before keeps its time and begins with a full second', `${old.seconds} ${old.part}`, '77 0')
same('a part that cannot be is none', [-5, 1e9, 'a', null].map((part) => again({ part }).part).join(), '0,0,0,0')

g = game()
g.play(); g.pass(800); g.watch.reset(); g.pause(); g.play(); g.pass(999)
same('a new game starts at nothing', g.seconds, 0)

console.log(bad ? `${bad} wrong` : 'all right')
process.exit(bad ? 1 : 0)

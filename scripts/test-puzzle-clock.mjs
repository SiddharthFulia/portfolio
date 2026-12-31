// The clock of the logic puzzles, tested with a made-up time:
//   node scripts/test-puzzle-clock.mjs
import stopwatch from '../src/components/arcade/puzzle/stopwatch.js'

// A time that only moves when told to. `late` is how late every timer rings.
const world = (late = 0) => {
  let t = 0, id = 0
  const bells = new Map()
  const pass = (ms) => {
    const end = t + ms
    for (;;) {
      const [key, bell] = [...bells].sort((a, b) => a[1].at - b[1].at)[0] ?? []
      if (!bell || bell.at > end) break
      bells.delete(key)
      t = Math.max(t, bell.at)
      bell.ring()
    }
    t = end
  }
  const times = { now: () => t, later: (ring, ms) => { bells.set(++id, { at: t + ms + late, ring }); return id }, never: (key) => bells.delete(key) }
  return { pass, times, sleep: (ms) => { t += ms }, bells }
}
const begin = (part, late) => {
  const w = world(late), got = { ...w, seconds: 0 }
  got.watch = stopwatch((n) => { got.seconds += n }, part, w.times)
  return got
}

let bad = 0
const same = (what, is, should) => {
  if (is !== should) bad++
  console.log(`${is === should ? 'ok  ' : 'FAIL'} ${what}: ${is}${is === should ? '' : `, should be ${should}`}`)
}

let c = begin()
c.pass(5000)
same('stands still before the first move', c.seconds, 0)
c.watch.go(); c.pass(10_000)
same('ten seconds of play', c.seconds, 10)
c.pass(400); c.watch.rest(); c.pass(5000)
same('rules open for five seconds', c.seconds, 10)
same('no timer left while it rests', c.bells.size, 0)
c.watch.go(); c.pass(599)
same('0.999 s after the last full second', c.seconds, 10)
c.pass(1)
same('and the second is full', c.seconds, 11)

c = begin()
for (let i = 0; i < 40; i++) { c.watch.go(); c.pass(250); c.watch.rest(); c.pass(3000) }
same('forty looks at the rules, a quarter second of play between them', c.seconds, 10)

c = begin()
c.watch.go(); c.watch.go(); c.pass(3000)
same('started twice, counts once', c.seconds, 3)

c = begin()
c.watch.go(); c.pass(7300)
const saved = c.watch.begun()
c = begin(saved)
c.watch.go(); c.pass(699)
same('loaded again after 7.3 s: 0.699 s later', c.seconds, 0)
c.pass(1)
same('loaded again after 7.3 s: 0.7 s later', c.seconds, 1)

c = begin(0, 15)
c.watch.go(); c.pass(600_100)
same('ten minutes with timers that ring 15 ms late', c.seconds, 600)

c = begin()
c.watch.go(); c.pass(500); c.sleep(3_600_000); c.pass(0)
same('an hour of sleep counts as two seconds at most', c.seconds, 2)

c = begin()
c.watch.go(); c.pass(800); c.watch.reset(); c.watch.go(); c.pass(999)
same('a new puzzle starts at nothing', c.seconds, 0)

console.log(bad ? `${bad} wrong` : 'all right')
process.exit(bad ? 1 : 0)

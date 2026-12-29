import { useCallback, useEffect, useRef, useState } from 'react'
import { JUMPS, board, count } from './engine'
import { ask } from './solver'

const SLICE = 10 // ms of work at a time, so the page keeps moving
const LOOK_BACK = 12e5 // how hard to try each earlier position

// Asks the solver about the player's position without holding up the page.
// `look(done)` calls done with { path } when it can still be won (and, late in
// the game, `ways` of `all`: how many of the jumps here still win), or with
// { back, sure }: how many jumps to take back until it can, and whether the
// position is proven lost. `solve(jumps, done)` gives the way on from an earlier
// position. Any move in the meantime drops the question.
export default function useSolver(puzzle, jumps) {
  const [busy, setBusy] = useState(false)
  const run = useRef(0)
  const stop = useCallback(() => { run.current++; setBusy(false) }, [])
  useEffect(() => stop, [puzzle, jumps, stop])

  // Works through one question in short turns, unless something newer starts.
  const query = useCallback((mine, at, limit, then) => {
    const q = ask(at, limit)
    const go = () => {
      if (run.current !== mine) return
      if (q.work(SLICE)) then(q.path)
      else setTimeout(go)
    }
    go()
  }, [])

  const look = useCallback((done) => {
    const mine = ++run.current
    const finish = (r) => { setBusy(false); done(r) }
    const on = board(puzzle, jumps)

    // Which of the jumps from here win? Quick once few pegs are left.
    const compare = (path) => {
      const all = JUMPS.filter(([from, over, to]) => on[from] && on[over] && !on[to])
      if (count(on) > 14 || all.length < 2) { finish({ path }); return }
      let ways = 0
      const next = (i) => {
        if (i === all.length) { finish({ path, ways, all: all.length }); return }
        query(mine, board(puzzle, [...jumps, [all[i][0], all[i][2]]]), undefined, (p) => { if (p) ways++; next(i + 1) })
      }
      next(0)
    }
    const earlier = (k, sure) => query(mine, board(puzzle, jumps.slice(0, k)), LOOK_BACK, (path) => {
      if (path || !k) finish({ back: jumps.length - k, sure })
      else earlier(k - 1, sure)
    })
    setBusy(true)
    query(mine, on, undefined, (path) => {
      if (path) compare(path)
      else earlier(jumps.length - 1, path === false)
    })
  }, [puzzle, jumps, query])

  const solve = useCallback((from, then) => query(++run.current, board(puzzle, from), undefined, then), [puzzle, query])
  return { busy, look, solve }
}

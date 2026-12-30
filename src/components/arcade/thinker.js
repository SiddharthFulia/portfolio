// The computer's move, worked out beside the page: nothing on the board stands
// still while it thinks. Both sides call the same function, so the answer is
// the same as on the page, and without a worker the page works it out itself.
//
//   think.worker.js   import { answer } from '../../../components/arcade/thinker'
//                     answer(pickMove)
//   the game          const think = makeThinker(() => new Worker(new URL('./think.worker.js', import.meta.url), { type: 'module' }), pickMove)
//                     think.ask([board, depth], (col) => …looks at col…).then((move) => …)
//                     think.drop()    the question no longer counts: a new game, an undo
//                     think.close()   the page is left
//
// pickMove(...question, seen) may call seen(x) as often as it likes on its way.

export function answer(work) {
  self.onmessage = ({ data: { id, question } }) => {
    const done = work(...question, (seen) => self.postMessage({ id, seen }))
    self.postMessage({ id, done })
  }
}

export default function makeThinker(start, work) {
  let worker = null, broken = false, open = null, count = 0

  const here = ({ question, seen, done }) => done(work(...question, seen))
  const fail = () => {
    broken = true
    worker?.terminate()
    worker = null
    if (open) { const asked = open; open = null; here(asked) }
  }
  const wake = () => {
    if (worker || broken) return
    try {
      worker = start()
      worker.onerror = fail
      worker.onmessage = ({ data }) => {
        if (data.id !== open?.id) return
        if ('done' in data) { const { done } = open; open = null; done(data.done) } else open.seen?.(data.seen)
      }
    } catch { fail() }
  }
  const drop = () => {
    if (!open) return
    // It cannot be interrupted, only ended.
    open = null
    worker?.terminate()
    worker = null
  }

  return {
    wake,
    drop,
    close: () => { open = null; worker?.terminate(); worker = null },
    ask: (question, seen) => new Promise((done) => {
      drop()
      wake()
      const asked = { id: ++count, question, seen, done }
      if (!worker) { here(asked); return }
      open = asked
      worker.postMessage({ id: asked.id, question })
    }),
  }
}

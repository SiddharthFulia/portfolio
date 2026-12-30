// Counts which code of the Lab is taken: demo and framework, nothing about the
// visitor. The page doesn't wait for it and doesn't mind when nobody answers.
import { ENDPOINTS } from './endpoints'

const URL_ = `${import.meta.env.VITE_BE_URL || 'http://localhost:4001'}${ENDPOINTS.LAB_COPIES}`

const counted = new Set() // once per demo and framework, however often it is copied

// One after the other. After the first failure nothing more is sent on this
// visit: a server without the counter leaves one line in the console, not many.
let working = Promise.resolve(true)

const send = (demo, kit) =>
  fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ demo, kit }), keepalive: true })
    .then((res) => res.ok, () => false)

export function countCopy(demo, kit) {
  const what = `${demo} ${kit}`
  if (counted.has(what)) return
  counted.add(what)
  working = working.then((ok) => ok && send(demo, kit))
}

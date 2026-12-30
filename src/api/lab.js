// Counts which code of the Lab is taken: demo and framework, nothing about the
// visitor. The page doesn't wait for it and doesn't mind when nobody answers.
import { ENDPOINTS } from './endpoints'

const URL_ = `${import.meta.env.VITE_BE_URL || 'http://localhost:4001'}${ENDPOINTS.LAB_COPIES}`

const counted = new Set() // once per demo and framework, however often it is copied

export function countCopy(demo, kit) {
  const what = `${demo} ${kit}`
  if (counted.has(what)) return
  counted.add(what)
  fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ demo, kit }), keepalive: true }).catch(() => {})
}

// The languages and versions to choose from: at once what the browser can do by itself,
// a moment later what our server has. Everybody who asks gets the same list.
import { useEffect, useSyncExternalStore } from 'react'
import { languagesNow, loadLanguages } from '../run/languages.js'

let list = languagesNow()
const heard = new Set()
const listen = (f) => { heard.add(f); return () => heard.delete(f) }
/** After a press: the server may have gone, or come back. */
export const lookAgain = () => {
  const next = languagesNow()
  if (JSON.stringify(next) === JSON.stringify(list)) return
  list = next
  heard.forEach((f) => f())
}

export function useLanguages() {
  useEffect(() => { loadLanguages().then(lookAgain, () => {}) }, [])
  return useSyncExternalStore(listen, () => list)
}

import { useSyncExternalStore } from 'react'

// True from the width where GameShell puts its rail beside the board (`lg`),
// for a puzzle whose tools sit beside the board there and under it on a phone.
const query = window.matchMedia('(min-width: 1024px)')
const watch = (onChange) => { query.addEventListener('change', onChange); return () => query.removeEventListener('change', onChange) }

export default function useWide() {
  return useSyncExternalStore(watch, () => query.matches)
}

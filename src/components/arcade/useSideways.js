import { useSyncExternalStore } from 'react'

// True on a phone held sideways, where GameShell puts a narrow column of numbers
// and levels beside the board: the same words as in game-shell.css.
const query = window.matchMedia('(max-height: 540px) and (orientation: landscape)')
const watch = (onChange) => { query.addEventListener('change', onChange); return () => query.removeEventListener('change', onChange) }

export default function useSideways() {
  return useSyncExternalStore(watch, () => query.matches)
}

import { useSyncExternalStore } from 'react'

// True in a wide window that is too low for a long rail: tools of a game then stand
// in the stage beside the board (`.tool-stage` with data-beside), all in sight.
const query = window.matchMedia('(min-width: 64em) and (max-height: 879px)')
const watch = (onChange) => { query.addEventListener('change', onChange); return () => query.removeEventListener('change', onChange) }

export default function useBeside() {
  return useSyncExternalStore(watch, () => query.matches)
}

// Board colours. One choice for the whole section, kept in localStorage, and
// every board on the page follows it at once.
import { useSyncExternalStore } from 'react'

export const BOARDS = [
  { id: 'walnut', label: 'Walnut', light: '#dcc39c', dark: '#91694a' },
  { id: 'slate',  label: 'Slate',  light: '#aeb9c1', dark: '#56707c' },
  { id: 'green',  label: 'Green',  light: '#e2e4c8', dark: '#6c8c56' },
  { id: 'violet', label: 'Violet', light: '#c9c3e0', dark: '#746a9e' },
]
const KEY = 'sid-chess-board'
const listeners = new Set()
let current = (() => {
  try {
    const id = localStorage.getItem(KEY)
    return BOARDS.some(b => b.id === id) ? id : 'walnut'
  } catch { return 'walnut' }
})()

export function setBoardLook(id) {
  current = id
  try { localStorage.setItem(KEY, id) } catch { /* private window */ }
  listeners.forEach(fn => fn())
}

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
export default function useBoardLook() {
  return useSyncExternalStore(subscribe, () => current, () => 'walnut')
}

// The key "/" opens the search of the library. Never while somebody types, and not
// while a dialog is open.
import { useEffect, useRef } from 'react'

const types = (el) => el?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName ?? '') || el?.getAttribute?.('role') === 'textbox'

export default function useSlash(open) {
  const now = useRef(open)
  now.current = open
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented || types(e.target) || types(document.activeElement) || document.querySelector('dialog[open]')) return
      e.preventDefault() // the search of Firefox has the same key
      now.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

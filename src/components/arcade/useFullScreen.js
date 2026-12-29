import { useCallback, useEffect, useState } from 'react'

// Full screen for a game. The whole page goes full screen and not only the
// frame, because dialogs and notices are drawn next to the page's root.
// Esc leaves it (the browser does that), and so does walking away to another page.
export default function useFullScreen() {
  const [on, setOn] = useState(() => Boolean(document.fullscreenElement))
  useEffect(() => {
    const sync = () => setOn(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      // From one game to the next it stays. The next page is known a moment later.
      setTimeout(() => { if (document.fullscreenElement && !/^\/codex\/./.test(window.location.pathname)) document.exitFullscreen().catch(() => {}) }, 0)
    }
  }, [])
  const toggle = useCallback(() => {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    p?.catch?.(() => {})
  }, [])
  return { on, toggle: document.fullscreenEnabled ? toggle : null }
}

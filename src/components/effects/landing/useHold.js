// Holds the page still while a menu or dialog is open, so the film behind it
// doesn't play when somebody scrolls inside. Lenis does the holding.
import { useEffect } from 'react'
import { covered } from './covered'

export default function useHold(lenis) {
  useEffect(() => {
    if (!lenis) return undefined
    let raf = 0, later = 0
    const check = () => { if (covered()) lenis.stop(); else lenis.start() }
    // Dialogs open and close on a press or a key, some with a short fade.
    const soon = () => {
      cancelAnimationFrame(raf); clearTimeout(later)
      raf = requestAnimationFrame(check)
      later = setTimeout(check, 400)
    }
    const body = new MutationObserver(check)
    body.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    const on = [['click', soon], ['keydown', soon], ['focusin', soon], ['wheel', check], ['touchstart', check]]
    on.forEach(([type, fn]) => window.addEventListener(type, fn, { capture: true, passive: true }))
    return () => {
      cancelAnimationFrame(raf); clearTimeout(later)
      body.disconnect()
      on.forEach(([type, fn]) => window.removeEventListener(type, fn, { capture: true }))
      lenis.start()
    }
  }, [lenis])
}

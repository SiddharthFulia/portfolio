// Lights out: the page is black and the pointer is a flashlight. Never on by
// itself. It lasts from page to page until the switch, Escape, or a page with work
// to do on it (see canDarken). The dark itself is in lamp.js, loaded when needed.
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { BulbFilled } from '@ant-design/icons'
import { Button } from '../../ui'
import { canDarken, lightsOn, useDark } from './lights'

export default function Flashlight() {
  const dark = useDark()
  const location = useLocation()
  useEffect(() => { if (!canDarken(location)) lightsOn() }, [location])

  useEffect(() => {
    if (!dark) return undefined
    const from = document.activeElement // the switch that was used: focus goes back there
    let stop = null, over = false
    import('./lamp').then((m) => { if (!over) stop = m.startLamp() }, lightsOn)
    // An open menu or dialog takes this Escape for itself.
    const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('[data-nav-menu], [role="dialog"]')) lightsOn() }
    window.addEventListener('keydown', onKey, true)
    return () => {
      over = true
      stop?.()
      window.removeEventListener('keydown', onKey, true)
      if (document.activeElement === document.body && from?.isConnected) from.focus({ preventScroll: true })
    }
  }, [dark])

  if (!dark) return null
  return createPortal(
    <div data-lamp data-theme="dark" className="fixed inset-x-0 z-[9991] mx-auto w-fit" style={{ bottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
      <Button variant="primary" icon={<BulbFilled />} onClick={lightsOn} className="!h-12 !rounded-full !px-5 !text-[15px] !font-semibold !shadow-[0_0_90px_18px_color-mix(in_srgb,var(--accent)_42%,transparent)]">
        Lights on <kbd className="ml-1 hidden rounded-md border border-current px-1.5 py-0.5 text-[12px] font-medium leading-none [@media(hover:hover)]:inline">Esc</kbd>
      </Button>
      <p role="status" className="sr-only">The lights are out. The page is still here; only the picture is dark.</p>
    </div>,
    document.body,
  )
}

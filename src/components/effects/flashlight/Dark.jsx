// While the lights are out: the lamp, and two ways to end it, Escape and a lit button.
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { BulbFilled } from '@ant-design/icons'
import { Button } from '../../ui'
import { startLamp } from './lamp'
import { lightsOn } from './lights'

export default function Dark() {
  useEffect(() => {
    const from = document.activeElement // the switch that was used: focus goes back there
    const stop = startLamp()
    // An open menu or dialog takes this Escape for itself.
    const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('[data-nav-menu], [role="dialog"]')) lightsOn() }
    window.addEventListener('keydown', onKey, true)
    return () => {
      stop()
      window.removeEventListener('keydown', onKey, true)
      if (document.activeElement === document.body && from.isConnected) from.focus({ preventScroll: true })
    }
  }, [])

  return createPortal(
    <div data-lamp data-theme="dark" className="fixed inset-x-0 z-[9991] mx-auto w-fit" style={{ bottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
      <Button variant="primary" icon={<BulbFilled />} onClick={lightsOn} className="!min-h-[48px] !rounded-full !px-5 !text-[15px] !font-semibold !shadow-[0_0_90px_18px_color-mix(in_srgb,var(--accent)_42%,transparent)]">
        Lights on <kbd className="ml-1 hidden rounded-md border border-current px-1.5 py-0.5 text-[12px] font-medium leading-none [@media(hover:hover)]:inline">Esc</kbd>
      </Button>
      <p role="status" className="sr-only">The lights are out. The page is still here; only the picture is dark.</p>
    </div>,
    document.body,
  )
}

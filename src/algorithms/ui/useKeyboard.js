// The part of the screen that is really free on a phone: what the keyboard leaves of it.
// Written as variables onto an element, without React, because it changes with every
// frame while the keyboard comes up.
//
//   --vv-top, --vv-high   where the free part begins, and how high it is
import { useEffect } from 'react'

export function useKeyboard(box, on) {
  useEffect(() => {
    const el = box.current, view = window.visualViewport
    if (!on || !el || !view) return undefined
    const put = () => {
      el.style.setProperty('--vv-top', `${Math.round(view.offsetTop)}px`)
      el.style.setProperty('--vv-high', `${Math.round(view.height)}px`)
    }
    put()
    view.addEventListener('resize', put)
    view.addEventListener('scroll', put)
    return () => {
      view.removeEventListener('resize', put); view.removeEventListener('scroll', put)
      el.style.removeProperty('--vv-top'); el.style.removeProperty('--vv-high')
    }
  }, [box, on])
}

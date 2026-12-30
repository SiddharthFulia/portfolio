// "Your move" in the title of the tab, as long as it is your turn and you look at another one.
import { useEffect } from 'react'
import { getSfx } from '../../arcade/sfx'

export default function useTurnTitle(on) {
  useEffect(() => {
    if (!on) return undefined
    let was = null
    const look = () => {
      if (document.hidden && was === null) { was = document.title; document.title = `Your move · ${was}` }
      if (!document.hidden && was !== null) { document.title = was; was = null }
    }
    look()
    if (document.hidden) getSfx().level()
    document.addEventListener('visibilitychange', look)
    return () => { document.removeEventListener('visibilitychange', look); if (was !== null) document.title = was }
  }, [on])
}

// "Your move" in the title of the tab, as long as it is your turn and you look at another one.
import { useEffect } from 'react'
import { getSfx } from '../../arcade/sfx'

const MARK = 'Your move · '

export default function useTurnTitle(on) {
  useEffect(() => {
    if (!on) return undefined
    const look = () => {
      const { title } = document, marked = title.startsWith(MARK)
      if (document.hidden && !marked) document.title = MARK + title
      if (!document.hidden && marked) document.title = title.slice(MARK.length)
    }
    look()
    if (document.hidden) getSfx().level()
    // The page may set a title of its own meanwhile: the mark goes before that one too.
    const watch = new MutationObserver(look)
    watch.observe(document.head, { childList: true, characterData: true, subtree: true })
    document.addEventListener('visibilitychange', look)
    return () => { watch.disconnect(); document.removeEventListener('visibilitychange', look); if (document.title.startsWith(MARK)) document.title = document.title.slice(MARK.length) }
  }, [on])
}

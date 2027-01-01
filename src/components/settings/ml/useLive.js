// What goes on in machine learning, second by second, while the tab is on screen. In a hidden tab
// or behind another one of the settings nothing is asked and no line is open.
import { useCallback, useEffect, useState } from 'react'
import { watchMl } from '../../../api/mlOwner'

const NOTHING = { now: null, line: null, failed: null }
const shown = () => !document.hidden

/** -> { now, line, failed, link: 'wait' | 'open' | 'lost' | 'locked' | 'off', words, again } */
export default function useLive(seen) {
  const [got, setGot] = useState(NOTHING), [link, setLink] = useState(['wait', '']), [turn, setTurn] = useState(0), [there, setThere] = useState(shown)
  useEffect(() => {
    const look = () => setThere(shown())
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [])
  const on = seen && there
  useEffect(() => {
    if (!on) return undefined
    const line = watchMl({
      onEvent: (e) => setGot((was) => ({ ...was, [e.type.slice(5)]: e })),
      onLink: (to, words = '') => setLink((was) => (was[0] === to && was[1] === words ? was : [to, words])),
    })
    return () => { line.stop(); setLink((was) => (was[0] === 'open' ? ['wait', ''] : was)) }
  }, [on, turn])
  return { ...got, link: link[0], words: link[1], again: useCallback(() => { setLink(['wait', '']); setTurn((n) => n + 1) }, []) }
}

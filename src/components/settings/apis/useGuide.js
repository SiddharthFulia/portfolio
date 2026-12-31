// Asks for the guide once and for the live figures every few seconds, but only while somebody looks:
// the tab of Settings is on screen and the browser's tab in front. Nothing is asked twice at once.
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiCatalog, apiGuide, apiLive, apiUsage } from '../../../api/ai'

export const EVERY = 4000 // ms between two questions; the page says it too
const SLOWEST = 32000 // without an answer twice as long each time, up to this
const HOURS = 60000 // hours change slowly

/** Is it looked at? An inactive tab of Settings stays in the page, but takes no room. */
export function useLookedAt(ref) {
  const [on, setOn] = useState(true)
  useEffect(() => {
    let there = true
    const tell = () => setOn(there && !document.hidden)
    const sight = new IntersectionObserver((entries) => { there = entries.at(-1).isIntersecting; tell() }, { rootMargin: '120px' })
    sight.observe(ref.current)
    document.addEventListener('visibilitychange', tell)
    return () => { sight.disconnect(); document.removeEventListener('visibilitychange', tell) }
  }, [ref])
  return on
}

/**
 * guide  { data, state }          state: 'asking' | 'here' | 'away' | 'locked'
 * live   { data, state, at }      state: 'asking' | 'here' | 'away' (the last figures stay) | 'none' (an older server) | 'locked'
 * usage  { data, state, at }      of `hours`, null while no hours are shown; `at`: when the figures came
 */
export default function useGuide(looked, hours) {
  const [guide, setGuide] = useState({ data: null, state: 'asking' })
  const [live, setLive] = useState({ data: null, state: 'asking', at: 0 })
  const [usage, setUsage] = useState({})
  const [turn, setTurn] = useState(0)

  useEffect(() => {
    if (guide.data || !looked) return undefined
    let on = true, timer
    const ask = async () => {
      let got = await apiGuide()
      if (got.status === 404) got = await apiCatalog()
      if (!on) return
      const fine = Array.isArray(got.data?.entries)
      setGuide(fine ? { data: got.data, state: 'here' } : { data: null, state: got.status === 401 ? 'locked' : 'away' })
      if (!fine && got.status !== 401) timer = setTimeout(ask, 10000)
    }
    ask()
    return () => { on = false; clearTimeout(timer) }
  }, [turn, looked, !guide.data]) // eslint-disable-line react-hooks/exhaustive-deps

  const pause = useRef(EVERY), stopped = live.state === 'none' || live.state === 'locked'
  useEffect(() => {
    if (!looked || stopped) return undefined
    let on = true, timer
    const ask = async () => {
      const { data, status } = await apiLive()
      if (!on) return
      if (Array.isArray(data?.minutes)) { pause.current = EVERY; setLive({ data, state: 'here', at: Date.now() }) } else {
        pause.current = Math.min(SLOWEST, pause.current * 2)
        const state = status === 404 || status === 200 ? 'none' : status === 401 ? 'locked' : 'away'
        setLive((was) => ({ ...was, state }))
        if (state !== 'away') return
      }
      timer = setTimeout(ask, pause.current)
    }
    ask()
    return () => { on = false; clearTimeout(timer) }
  }, [looked, stopped, turn])

  useEffect(() => {
    if (!hours || !looked) return undefined
    let on = true, timer
    const ask = async () => {
      const { data } = await apiUsage(hours)
      if (!on) return
      setUsage((was) => ({ ...was, [hours]: data?.endpoints ? { data, state: 'here', at: Date.now() } : { ...was[hours], state: 'away' } }))
      timer = setTimeout(ask, HOURS)
    }
    ask()
    return () => { on = false; clearTimeout(timer) }
  }, [hours, looked, turn])

  const again = useCallback(() => {
    pause.current = EVERY
    setGuide((was) => (was.data ? was : { data: null, state: 'asking' }))
    setLive((was) => (was.state === 'here' ? was : { ...was, state: was.data ? 'away' : 'asking' }))
    setTurn((n) => n + 1)
  }, [])
  return { guide, live, usage: usage[hours] ?? { data: null, state: 'asking', at: 0 }, again }
}

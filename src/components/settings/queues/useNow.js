// The time, for "waits for 7 min": a new one every ten seconds while the tab is looked at.
import { useEffect, useState } from 'react'

export default function useNow(every = 10_000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const look = () => { if (!document.hidden) setNow(Date.now()) }, t = setInterval(look, every)
    document.addEventListener('visibilitychange', look)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', look) }
  }, [every])
  return now
}

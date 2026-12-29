import { lazy, Suspense, useState, useEffect, useRef } from 'react'

// Konami Code: ↑ ↑ ↓ ↓ ← → ← → B A
const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA']

const EasterEggShow = lazy(() => import('./EasterEggShow'))

const EasterEgg = () => {
  const [active, setActive] = useState(false)
  const typed = useRef([])

  useEffect(() => {
    let timer
    const onKey = (e) => {
      typed.current = [...typed.current, e.code].slice(-KONAMI.length)
      if (!KONAMI.every((k, i) => k === typed.current[i])) return
      typed.current = []
      setActive(true)
      clearTimeout(timer)
      timer = setTimeout(() => setActive(false), 5000)
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(timer) }
  }, [])

  if (!active) return null

  return <Suspense fallback={null}><EasterEggShow /></Suspense>
}

export default EasterEgg

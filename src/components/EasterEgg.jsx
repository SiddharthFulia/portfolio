import { lazy, Suspense, useState, useEffect, useCallback } from 'react'

// Konami Code: ↑ ↑ ↓ ↓ ← → ← → B A
const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA']

const EasterEggShow = lazy(() => import('./EasterEggShow'))

const EasterEgg = () => {
  const [active, setActive] = useState(false)
  const [seq, setSeq] = useState([])

  const handleKey = useCallback((e) => {
    setSeq(prev => {
      const next = [...prev, e.code].slice(-10)
      if (next.length === 10 && next.every((k, i) => k === KONAMI[i])) {
        setActive(true)
        setTimeout(() => setActive(false), 5000)
        return []
      }
      return next
    })
  }, [])

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])

  if (!active) return null

  return <Suspense fallback={null}><EasterEggShow /></Suspense>
}

export default EasterEgg

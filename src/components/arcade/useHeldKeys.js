import { useEffect, useRef } from 'react'

// The keys that are down right now, for games where holding a key means something:
//   const keys = useHeldKeys((key) => { … once per press … })
//   if (keys.current.ArrowLeft) …   if (keys.current[' ']) fire()
// Letters are lower case. The keyboard's own repeat is left out: it starts late and
// ends when another key is pressed. Leaving the window lets go of every key.
export default function useHeldKeys(onPress) {
  const keys = useRef({})
  const press = useRef(onPress)
  press.current = onPress
  useEffect(() => {
    const nameOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key)
    const down = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]')) return
      if (e.repeat || /^(INPUT|TEXTAREA)$/.test(e.target?.tagName)) return
      const key = nameOf(e)
      keys.current[key] = true
      press.current?.(key)
    }
    const up = (e) => { keys.current[nameOf(e)] = false }
    const letGo = () => { keys.current = {} }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', letGo)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', letGo)
    }
  }, [])
  return keys
}

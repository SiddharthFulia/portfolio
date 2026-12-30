// Sound on or off, the same choice for every game and after a reload.
//   const [soundOn, toggleSound] = useSound()
import { useCallback, useEffect, useState } from 'react'
import { getSfx } from './sfx'

const KEY = 'codex.sound'
const read = () => { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }

export default function useSound() {
  const [on, setOn] = useState(read)
  useEffect(() => { getSfx().setEnabled(on) }, [on])
  const toggle = useCallback(() => setOn((was) => {
    try { localStorage.setItem(KEY, was ? 'off' : 'on') } catch { /* private window */ }
    return !was
  }), [])
  return [on, toggle]
}

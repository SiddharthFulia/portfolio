// A seat needs a name. The first time somebody opens a table or sits down, the
// dressing room asks for one, then goes on with what they wanted.
//
//   const [named, dressing, dress] = useName()
//   named((me) => rooms.join(code))      dress() opens the dressing room      {dressing}
import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { cleanName } from '../shared/names.js'
import { useMine } from '../characters/mine'

const Maker = lazy(() => import('../characters/Maker'))

export default function useName() {
  const { me } = useMine(), next = useRef(null), who = useRef(me), [open, setOpen] = useState(null)
  who.current = me
  const named = useCallback((go) => { if (cleanName(who.current.name).name) go(who.current); else { next.current = go; setOpen('name') } }, [])
  const dress = useCallback(() => setOpen('dress'), [])
  const close = () => {
    setOpen(null)
    const go = next.current
    next.current = null
    if (go && cleanName(who.current.name).name) go(who.current)
  }
  const dressing = open && <Suspense fallback={null}><Maker open needName={open === 'name'} onClose={close} /></Suspense>
  return [named, dressing, dress]
}

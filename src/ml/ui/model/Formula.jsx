// A formula of the page on a line of its own. Its statements stand beside each other, and
// below each other where there is less room.
import { useEffect, useMemo, useRef } from 'react'
import { fitted, onLetters, onRoom } from '../../stage/fitting.js'
import Tex from '../parts/Tex'
import { fit, piecesOf } from './pieces'

export default function Formula({ children, className = '' }) {
  const box = useRef(null), pieces = useMemo(() => piecesOf(children), [children])
  useEffect(() => {
    const el = box.current
    let known = ''
    const now = (width) => `${Math.round(width)} ${el.querySelectorAll('.katex').length}`
    const again = () => fitted(el, () => fit(el, (room) => { known = now(room) }))
    again()
    const blind = onRoom(el, (width) => { if (now(width) !== known) again() })
    const deaf = onLetters(again) // its letters come later than the formula
    return () => { blind(); deaf() }
  }, [pieces])
  return <div ref={box} className={`ml-tex mlm-lines ${className}`} data-block>{pieces.map((p, i) => <span key={i} className="mlm-piece" data-close={p.gap === 1 || undefined}><Tex>{`\\displaystyle ${p.tex}`}</Tex></span>)}</div>
}

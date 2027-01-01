// A formula of the page on a line of its own. Its statements stand beside each other, and
// below each other where there is less room.
import { useEffect, useMemo, useRef } from 'react'
import Tex from '../parts/Tex'
import { fit, piecesOf } from './pieces'

export default function Formula({ children, className = '' }) {
  const box = useRef(null), pieces = useMemo(() => piecesOf(children), [children])
  useEffect(() => {
    const el = box.current
    let known = ''
    const look = () => { const now = `${el.clientWidth} ${el.querySelectorAll('.katex').length}`; if (now !== known) { known = now; fit(el) } }
    const ro = new ResizeObserver(look)
    const again = () => { known = ''; look() } // its letters come later than the formula
    ro.observe(el); look(); document.fonts?.addEventListener('loadingdone', again)
    return () => { ro.disconnect(); document.fonts?.removeEventListener('loadingdone', again) }
  }, [pieces])
  return <div ref={box} className={`ml-tex mlm-lines ${className}`} data-block>{pieces.map((p, i) => <span key={i} className="mlm-piece" data-close={p.gap === 1 || undefined}><Tex>{`\\displaystyle ${p.tex}`}</Tex></span>)}</div>
}

// The canvas of drawing.js, with the sample that is under the pointer.
import { useEffect, useRef } from 'react'
import { still } from '../../../components/redesign/motion'
import { readTheme } from '../../stage/theme.js'
import { Living, previewOf } from './drawing.js'

export default function LivingPicture({ id, task, label }) {
  const box = useRef(null), kit = useRef(null)
  useEffect(() => {
    const el = box.current, living = new Living(el.firstChild, { still: still() }), paint = () => living.paint(readTheme(el))
    kit.current = living
    const size = new ResizeObserver(() => living.size(el.clientWidth, el.clientHeight)), theme = new MutationObserver(paint)
    const io = new IntersectionObserver((list) => living.on(list.at(-1).isIntersecting))
    size.observe(el); io.observe(el); paint()
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    document.fonts?.ready.then(paint)
    return () => { size.disconnect(); theme.disconnect(); io.disconnect(); living.end() }
  }, [])
  useEffect(() => {
    let here = true
    const t = setTimeout(() => previewOf(id, task).then((p) => { if (here) kit.current?.show(p) }, () => {}), kit.current?.begun ? 110 : 0) // a pointer that only passes changes nothing
    if (kit.current) kit.current.begun = true
    return () => { here = false; clearTimeout(t) }
  }, [id, task])
  return <div className="mlst-living" ref={box} role="img" aria-label={label}><canvas aria-hidden /></div>
}

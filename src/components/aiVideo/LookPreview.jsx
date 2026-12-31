// A still with a film look on it: lens, light, grain, colour and camera move,
// drawn by the browser. It is a rough idea of a preset, not a render.
//
//   <LookPreview src={picture} look={{ lens: 'macro', lighting: 'neon-noir', … }} live />
//
// Any part may be missing: the tiles show one preset each on the plain picture.
import { useEffect, useRef, useState } from 'react'
import { still } from '../redesign/motion'
import '../../styles/look.css'

export default function LookPreview({ src, look, live = false, alt = '' }) {
  const box = useRef(null)
  const [run, setRun] = useState(false)
  const moves = live && look.motion && look.motion !== 'static'

  // The camera only moves while someone can see it.
  useEffect(() => {
    if (!moves || still()) { setRun(false); return undefined }
    const io = new IntersectionObserver((entries) => setRun(entries.at(-1).isIntersecting))
    io.observe(box.current)
    return () => io.disconnect()
  }, [moves])

  return (
    <div ref={box} className="look" data-lens={look.lens} data-light={look.lighting} data-grain={look.grain}
      data-tone={look.tone} data-move={run ? look.motion : undefined}>
      <div className="look-cam"><img src={src} alt={alt} draggable="false" /></div>
      <i aria-hidden className="look-soft" />
      <i aria-hidden className="look-grade" />
      <i aria-hidden className="look-light" />
      <i aria-hidden className="look-flare" />
      <i aria-hidden className="look-grain" />
    </div>
  )
}

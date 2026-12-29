// Two states of one picture with a line between them. The line follows the
// mouse, a finger that is moved sideways, or the arrow keys, and passes over the
// picture once when it is first seen.
//
//   <Compare before={photo} after={result} alt="…" />       sits inside .st-room
//   <Compare cover before="small.webp" after="large.webp" tags={['204 × 192', '816 × 768']} />
//
// Both pictures get the shape of the second one, `cover` fills the whole stage
// instead. Without `tags` the corners show the size of each file.
import { useEffect, useRef, useState } from 'react'
import { onScreen, play } from '../redesign/motion'

const LIMIT = (n) => Math.max(0, Math.min(100, n))

const size = (el) => `${el.naturalWidth} × ${el.naturalHeight}`

export default function Compare({ before, after, cover = false, tags, alt = '' }) {
  const root = useRef(null)
  const range = useRef(null)
  const touched = useRef(false)
  const [shape, setShape] = useState(1)
  const [sizes, setSizes] = useState(['', ''])
  const names = tags || ['Before', 'After'].map((t, i) => (sizes[i] ? `${t}, ${sizes[i]}` : t))

  const cut = (at) => {
    root.current.getAnimations().forEach((a) => a.cancel())
    root.current.style.setProperty('--cut', `${at}%`)
    range.current.value = at
    range.current.setAttribute('aria-valuetext', `${Math.round(at)}% ${names[0]}`)
  }
  const follow = (e) => {
    if (e.pointerType !== 'mouse' && !e.buttons) return
    touched.current = true
    const r = root.current.getBoundingClientRect()
    cut(LIMIT(((e.clientX - r.left) / r.width) * 100))
  }

  useEffect(() => {
    touched.current = false
    return onScreen(root.current, () => {
      if (!touched.current) play(root.current, [{ '--cut': '96%' }, { '--cut': '14%', offset: 0.62 }, { '--cut': '50%' }], { duration: 1700, delay: 250, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', id: 'cut' })
    })
  }, [before, after])

  return (
    <div ref={root} className="st-fit st-compare" data-cover={cover || undefined} style={{ '--ratio': shape }} onPointerDown={follow} onPointerMove={follow}>
      <img src={after} alt={alt} draggable="false"
        onLoad={({ currentTarget: el }) => { setShape(el.naturalWidth / el.naturalHeight || 1); setSizes((was) => [was[0], size(el)]) }} />
      <img src={before} alt="" draggable="false" onLoad={({ currentTarget: el }) => setSizes((was) => [size(el), was[1]])} />
      <i aria-hidden>
        <b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5" /></svg></b>
      </i>
      <span className="st-tag" data-side="left">{names[0]}</span>
      <span className="st-tag" data-side="right">{names[1]}</span>
      <input ref={range} type="range" min="0" max="100" step="5" defaultValue="50" aria-label="Move the line between before and after"
        onChange={(e) => { touched.current = true; cut(+e.target.value) }} />
    </div>
  )
}

// A clip on a card in a long list. Browsers only keep a few dozen players at a
// time, so a clip gets its file when it comes near the screen and gives the
// player back when it is far away again. One that plays is left alone.
import { useEffect, useRef, useState } from 'react'

const seen = new WeakMap()
let io = null
function watch(el, fn) {
  io ??= new IntersectionObserver((entries) => entries.forEach((e) => seen.get(e.target)?.(e.isIntersecting)),
    { rootMargin: '50% 0px', scrollMargin: '50% 0px' })
  seen.set(el, fn)
  io.observe(el)
  return () => io.unobserve(el)
}

export default function NearVideo({ src, ...rest }) {
  const video = useRef(null)
  const [near, setNear] = useState(false)
  useEffect(() => watch(video.current, (hit) => setNear((was) => hit || (was && !video.current.paused))), [])
  useEffect(() => {
    if (!near) return undefined
    const el = video.current
    return () => { if (el.isConnected) requestAnimationFrame(() => { if (!el.hasAttribute('src')) el.load() }) }
  }, [near])
  return <video ref={video} src={near ? src : undefined} {...rest} />
}

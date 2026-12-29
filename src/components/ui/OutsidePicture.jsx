// A picture from another site. Such a picture can fail, or worse, never answer
// at all, so something fitting stands in its place from the first moment and
// the picture fades in over it once it is really here.
//
//   <OutsidePicture src={url} alt="A corgi" className="aspect-square w-full object-cover" fallback={<Dog />} />
//
// className and style are for the box, which needs a size: a class, or width and
// height, which give its shape. object-fit and object-position pass on to the
// picture. A ref and every other prop go to the <img>.
//
// fallback  a drawing or colours that fill the box. Never read out: `alt` is.
// wait      after so many ms the box counts as "gone" (data-op), which ends the
//           waiting light. A picture that comes later than that still fades in.
// onGone    called then, or after an error: for a page that has something to say.
import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import './outsidePicture.css'

const seen = new Set() // was shown once already: no second fade
const AT_ONCE = 90 // ms: out of the browser's cache, not over the network

const OutsidePicture = forwardRef(function OutsidePicture({ src, alt = '', fallback = null, wait = 5000, className = '', style, width, height, onLoad, onError, onGone, ...img }, ref) {
  const pic = useRef(null)
  const asked = useRef(0)
  const [last, setLast] = useState({})
  const { state, now } = last.src === src ? last : { state: src ? 'wait' : 'gone' }

  const tell = useRef(null)
  tell.current = onGone

  const hold = useCallback((el) => {
    pic.current = el
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }, [ref])

  useLayoutEffect(() => {
    asked.current = performance.now()
    if (pic.current?.complete && pic.current.naturalWidth) setLast({ src, state: 'up', now: true })
  }, [src])
  useEffect(() => {
    if (!src) return undefined
    const t = setTimeout(() => setLast((was) => (was.src === src ? was : { src, state: 'gone' })), wait)
    return () => clearTimeout(t)
  }, [src, wait])
  useEffect(() => { if (state === 'gone') tell.current?.() }, [src, state])

  return (
    <span
      className={`op ${className}`} data-op={state} data-now={now || undefined}
      style={width && height ? { '--op-shape': `${width} / ${height}`, ...style } : style}
      {...(!src && alt && { role: 'img', 'aria-label': alt })}
    >
      <span aria-hidden className="op-under">{fallback}</span>
      {src && (
        <img
          {...img} key={src} ref={hold} src={src} alt={alt} width={width} height={height}
          onLoad={(e) => {
            setLast({ src, state: 'up', now: seen.has(src) || performance.now() - asked.current < AT_ONCE })
            seen.add(src)
            onLoad?.(e)
          }}
          onError={(e) => { setLast({ src, state: 'gone' }); onError?.(e) }}
        />
      )}
    </span>
  )
})

export default OutsidePicture

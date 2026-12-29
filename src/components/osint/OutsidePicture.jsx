// A picture from somebody else's server. Something fitting stands in its place
// from the start and the picture fades in over it. A server that says no, or says
// nothing for `wait` ms, leaves that standing; without a fallback the box closes.
//
//   <OutsidePicture src={url} alt="" fallback={<Initials name="Ada Lovelace" />} className="h-20 w-20 rounded-full" />
import { useEffect, useRef, useState } from 'react'
import { Image } from 'lucide-react'

// A new address starts over.
export default function OutsidePicture(props) { return <Picture key={props.src || ''} {...props} /> }

function Picture({ src, alt = '', fallback = null, wait = 5000, className = '', imgClassName = 'object-cover', style, loading, onGiveUp }) {
  const box = useRef(null)
  const [state, setState] = useState(src ? 'wait' : 'gone')   // 'here'
  const giveUp = () => setState((s) => (s === 'wait' ? 'gone' : s))

  useEffect(() => {
    const el = box.current
    if (!el || !src) return undefined
    const img = el.querySelector('img')
    if (img.complete && img.naturalWidth) { setState('here'); return undefined }
    // A lazy picture far down has not been asked for yet: the clock starts when it comes near.
    let clock
    if (loading !== 'lazy') { clock = setTimeout(giveUp, wait); return () => clearTimeout(clock) }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); clock = setTimeout(giveUp, wait) } }, { rootMargin: '200px' })
    io.observe(el)
    return () => { io.disconnect(); clearTimeout(clock) }
  }, [src, wait, loading])
  useEffect(() => { if (state === 'gone') onGiveUp?.() }, [state]) // eslint-disable-line react-hooks/exhaustive-deps

  if (state === 'gone' && !fallback) return null
  const here = state === 'here'
  return (
    <span ref={box} className={`${/\babsolute\b/.test(className) ? '' : 'relative'} isolate block overflow-hidden ${className}`} style={style}>
      {fallback
        ? <span className={`absolute inset-0 grid transition-opacity duration-300 motion-reduce:transition-none ${here ? 'opacity-0 delay-300' : ''}`}>{fallback}</span>
        : !here && <span aria-hidden className="mo-sweep !absolute inset-0 bg-ink-1/[0.06]" />}
      {/* It stays when time is up: with something under it, it may still come late. */}
      {src && (
        <img
          src={src} alt={here ? alt : ''} loading={loading} draggable={false} onLoad={() => setState('here')} onError={giveUp}
          className={`absolute inset-0 h-full w-full transition-opacity duration-300 motion-reduce:transition-none ${imgClassName} ${here ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </span>
  )
}

/** AL on a coloured ground, the same colour for the same name. */
export function Initials({ name = '' }) {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean)
  const letters = (parts.length > 1 ? parts[0][0] + parts.at(-1)[0] : name.trim().slice(0, 2)).toUpperCase()
  const hue = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7)
  return <span aria-hidden className="osint-initials" style={{ background: `linear-gradient(150deg, hsl(${hue} 46% 42%), hsl(${(hue + 40) % 360} 50% 26%))` }}><span>{letters}</span></span>
}

/** A book without a cover picture: cloth, a spine, its title. */
export function Spine({ title, by }) {
  return <span aria-hidden className="osint-spine"><b>{title}</b>{by && <span>{by}</span>}</span>
}

/** A photo that did not come. */
export function NoPhoto() { return <span aria-hidden className="osint-nophoto"><Image size={32} strokeWidth={1.5} /></span> }

// What stands in for a picture from another site while it is awaited or missing.
import { useState } from 'react'
import { Image } from 'lucide-react'
import { OutsidePicture } from '../ui'

/** A picture that is only an extra: when it does not come, its box closes. */
export function Extra(props) { return props.src ? <Closing key={props.src} {...props} /> : null }
function Closing({ onGone, ...props }) {
  const [gone, setGone] = useState(false)
  return gone ? null : <OutsidePicture {...props} fallback={<span className="mo-sweep block h-full bg-ink-1/[0.06]" />} onGone={() => { setGone(true); onGone?.() }} />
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

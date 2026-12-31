// A camera monitor: whatever is shown in it is masked to the shape that is
// chosen, by four black mattes that slide in and out like on a real one.
//
//   <Monitor aspect="9:16" left="Reel 9:16" right="5 s, 720p" media={<MonitorClip … />}>
//     …laid over the picture (progress, a button)…
//   </Monitor>
//
// The stage always has the same size, so nothing around it moves.
import { useEffect, useRef, useState } from 'react'
import { still } from '../redesign/motion'
import '../../styles/video-studio.css'

const ratio = (aspect) => {
  const [w, h] = String(aspect || '16:9').split(':').map(Number)
  return w > 0 && h > 0 ? w / h : 16 / 9
}

/** stage: the shape of the screen itself, as a number (width / height). */
export default function Monitor({ aspect, stage = 4 / 5, left, right, media, marks = true, className = '', children }) {
  const a = ratio(aspect)
  const frame = { '--fw': Math.min(1, a / stage), '--fh': Math.min(1, stage / a) }
  return (
    <div data-theme="dark" className={`mon ${className}`} style={frame}>
      <div className="mon-stage" style={{ aspectRatio: stage }}>
        {media && <div className="mon-media">{media}</div>}
        {['t', 'b', 'l', 'r'].map((side) => <i key={side} aria-hidden className="mon-matte" data-side={side} />)}
        {marks && ['tl', 'tr', 'bl', 'br'].map((at) => <i key={at} aria-hidden className="mon-mark" data-at={at} />)}
        {children}
      </div>
      {(left || right) && (
        <div className="mon-strip">
          <span>{left}</span>
          <span className="tabular-nums">{right}</span>
        </div>
      )}
    </div>
  )
}

/** A muted clip that runs only while it is on screen; with reduced motion its poster stands still. */
export function MonitorClip({ src, poster }) {
  const box = useRef(null)
  const [run] = useState(() => !still() && !navigator.connection?.saveData)
  useEffect(() => {
    const el = box.current
    if (!el || !run) return undefined
    const io = new IntersectionObserver((entries) => { if (entries.at(-1).isIntersecting) el.play().catch(() => {}); else el.pause() }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [src, run])
  if (!run) return poster ? <img src={poster} alt="" /> : <video src={src} preload="metadata" muted playsInline aria-hidden tabIndex={-1} />
  return <video ref={box} src={src} poster={poster} muted loop playsInline preload="metadata" aria-hidden tabIndex={-1} />
}

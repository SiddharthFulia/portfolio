// A sound with its own shape: play button, waveform, time. The shape is read from
// the file; with `peaks` (samples) it is there at once, with `lazy` (long lists)
// a plain line stands in until the sound is played, so nothing is loaded before.
//
//   <Player src={url} />
//   <Player size="lg" src="/cards/audio/rain.mp3" peaks={[…]} seconds={10} label="Rain"
//     onTime={(done) => …} onLevel={(loud) => …}> <Button>Download</Button> </Player>
//
// onTime follows the position (0 to 1) and onLevel the loudness (0 to 1), both
// only while it plays. Buttons given as children stand next to the time.
import { useEffect, useRef, useState } from 'react'
import { Button } from '../ui'
import Wave from '../redesign/motion/Wave'
import './sound.css'

let playing = null // one at a time on the whole page

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export default function Player({
  src, peaks, seconds, lazy = false, autoPlay = false, size = 'sm', label = 'sound',
  primary = size === 'lg', onTime, onLevel, className = '', children,
}) {
  const root = useRef(null)
  const range = useRef(null)
  const frame = useRef(0)
  const [on, setOn] = useState(false)
  const [heard, setHeard] = useState(false)
  const [time, setTime] = useState(0)
  const [length, setLength] = useState(seconds || 0)
  const tell = useRef({})
  tell.current = { onTime, onLevel }
  const audio = () => root.current.querySelector('audio')

  useEffect(() => { setTime(0); setOn(false); setHeard(false); setLength(seconds || 0) }, [src, seconds])
  useEffect(() => {
    const el = root.current
    if (autoPlay) audio().play().catch(() => {}) // the browser may want a click first
    return () => { cancelAnimationFrame(frame.current); if (playing && el.contains(playing)) playing = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => { const a = audio(); if (a.paused) a.play().catch(() => {}); else a.pause() }
  const at = (a) => {
    const done = a.duration ? a.currentTime / a.duration : 0
    root.current?.style.setProperty('--at', done.toFixed(4))
    tell.current.onTime?.(done)
    return done
  }
  const follow = (a) => { at(a); if (!a.paused) frame.current = requestAnimationFrame(() => follow(a)) }
  const moved = (e) => {
    const a = e.currentTarget
    setTime(a.currentTime)
    if (range.current) range.current.value = at(a) * 100
  }
  const seek = (e) => { const a = audio(); if (a.duration) a.currentTime = (e.target.value / 100) * a.duration }
  // A fresh recording does not know its own length until its end was looked for.
  const measured = (e) => {
    const a = e.currentTarget
    if (Number.isFinite(a.duration)) { setLength(a.duration); if (a.currentTime > a.duration - 0.1 && a.paused) a.currentTime = 0 }
    else if (e.type === 'loadedmetadata') a.currentTime = 1e7
  }
  const shown = Math.round(length)
  const known = !lazy || heard

  return (
    <div ref={root} data-size={size} data-on={on || undefined} className={`st-sound ${className}`}>
      <div className="st-track">
        <span aria-hidden className="st-line" />
        <Wave src={known ? src : undefined} peaks={peaks} className="" onLevel={(v) => tell.current.onLevel?.(v)}>
          <audio src={src} preload={peaks || lazy ? 'none' : 'metadata'} className="hidden"
            onPlay={(e) => {
              if (playing && playing !== e.currentTarget) playing.pause()
              playing = e.currentTarget
              cancelAnimationFrame(frame.current)
              follow(e.currentTarget)
              setOn(true); setHeard(true)
            }}
            onPause={() => setOn(false)} onEnded={() => setOn(false)}
            onTimeUpdate={moved} onSeeked={moved}
            onLoadedMetadata={measured} onDurationChange={measured} />
        </Wave>
        <input ref={range} type="range" min="0" max="100" step="1" defaultValue="0" onChange={seek}
          aria-label={`Position in ${label}`} aria-valuetext={`${clock(time)} of ${clock(shown)}`} />
      </div>
      <Button variant={primary ? 'primary' : 'secondary'} className={`st-play mo-loud ${size === 'lg' ? '' : 'order-first'}`} aria-label={`${on ? 'Pause' : 'Play'} ${label}`} onClick={toggle}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          {on ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z" />}
        </svg>
      </Button>
      <span className="st-clock">{clock(time)}{shown > 0 && ` / ${clock(shown)}`}</span>
      {children && <div className="st-sound-more">{children}</div>}
    </div>
  )
}

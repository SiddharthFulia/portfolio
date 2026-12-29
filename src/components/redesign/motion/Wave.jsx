// The sound itself, drawn above its player. The bars are measured from the
// file: they grow out of the middle once it is read, each one lights up as it
// is played, and a click jumps to that place.
//
//   <Wave src={url}><audio src={url} controls className="w-full" /></Wave>
//
// `onLevel(0…1)` follows the loudness while it plays (0 when it stops).
// Files that cannot be read or are very long simply keep their plain player.
// `peaks` (80 heights, 0 to 100) draws a known sound without reading its file;
// `lazy` keeps a flat line until the sound is played, for long lists.
import { Children, cloneElement, useEffect, useRef, useState } from 'react'
import { inView, play, still } from './play'

const BARS = 80
const MAX_BYTES = 16e6
let turn = Promise.resolve() // one file at a time, four stems would be a lot at once

async function measure(src, signal) {
  const res = await fetch(src, { signal })
  if (!res.ok || Number(res.headers.get('content-length')) > MAX_BYTES) throw new Error('not measured')
  const file = await res.arrayBuffer()
  if (signal.aborted) throw new Error('left')
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext
  const sound = (await new Offline(1, 1, 8000).decodeAudioData(file)).getChannelData(0)
  const span = sound.length / BARS
  const skip = Math.max(1, Math.floor(span / 400))
  const peaks = Array.from({ length: BARS }, (_, i) => {
    let sum = 0
    let n = 0
    for (let k = Math.floor(i * span); k < (i + 1) * span; k += skip) { sum += sound[k] ** 2; n++ }
    return Math.sqrt(sum / Math.max(1, n))
  })
  const top = Math.max(...peaks)
  if (!(top > 0)) throw new Error('silence')
  return peaks.map((p) => (p / top) ** 0.8)
}

export default function Wave({ src, onLevel, peaks: given, lazy = false, className = 'h-14 mb-2', children }) {
  const [peaks, setPeaks] = useState(null) // null: reading, false: no wave
  const box = useRef(null)
  const audio = useRef(null)
  const level = useRef(onLevel)
  level.current = onLevel

  useEffect(() => {
    if (given) { setPeaks(given.map((p) => p / 100)); return undefined }
    setPeaks(null)
    if (!src || navigator.connection?.saveData) { setPeaks(false); return undefined }
    const stop = new AbortController()
    const read = () => {
      turn = turn.then(async () => {
        if (stop.signal.aborted) return
        try {
          const found = await measure(src, stop.signal)
          if (!stop.signal.aborted) setPeaks(found)
        } catch { if (!stop.signal.aborted) setPeaks(false) }
      })
    }
    if (lazy) audio.current?.addEventListener('play', read, { once: true, signal: stop.signal })
    else read()
    return () => stop.abort()
  }, [src, given, lazy])

  useEffect(() => {
    const el = box.current
    if (!el || !peaks || still() || !inView(el.getBoundingClientRect())) return
    ;[...el.children].forEach((bar, i) => play(bar, [{ scale: '1 0.06' }, { scale: '1 1' }], { duration: 420, delay: Math.abs(i - BARS / 2) * 4, easing: 'cubic-bezier(0.34, 1.3, 0.64, 1)' }))
  }, [peaks])

  useEffect(() => {
    const player = audio.current
    const el = box.current
    if (!player || !el || !peaks) return undefined
    let frame = 0
    let lit = 0
    const show = () => {
      const at = player.duration ? (player.currentTime / player.duration) * BARS : 0
      const to = player.currentTime > 0 ? Math.min(BARS, Math.ceil(at)) : 0
      for (; lit < to; lit++) el.children[lit].dataset.on = ''
      for (; lit > to; lit--) delete el.children[lit - 1].dataset.on
      level.current?.(player.paused ? 0 : peaks[Math.min(BARS - 1, Math.floor(at))])
    }
    const loop = () => { show(); frame = player.paused ? 0 : requestAnimationFrame(loop) }
    const go = () => { cancelAnimationFrame(frame); loop() }
    const events = ['play', 'pause', 'ended', 'seeked', 'timeupdate']
    const on = (e) => (e.type === 'play' ? go() : show())
    events.forEach((name) => player.addEventListener(name, on))
    go()
    return () => {
      cancelAnimationFrame(frame)
      events.forEach((name) => player.removeEventListener(name, on))
      level.current?.(0)
    }
  }, [peaks])

  const jump = (e) => {
    const player = audio.current
    const r = box.current.getBoundingClientRect()
    if (player?.duration) player.currentTime = ((e.clientX - r.left) / r.width) * player.duration
  }

  return (
    <>
      {peaks !== false && (
        // The player below does the same for keyboards and screen readers.
        <div ref={box} aria-hidden onClick={jump} className={`mo-wave ${className}`}>
          {Array.from({ length: BARS }, (_, i) => <i key={i} style={{ height: `${peaks ? Math.max(6, peaks[i] * 100) : 6}%` }} />)}
        </div>
      )}
      {cloneElement(Children.only(children), { ref: audio })}
    </>
  )
}

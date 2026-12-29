// The video of the link, drawn as sharp as the chosen quality: a third of the
// dots for 360p that 1080p gets. Without a picture (MP3) its sound as bars.
import { useEffect, useRef } from 'react'
import { SPRING, play, still } from '../redesign/motion/play'
import './ytdl.css'

/** The id in a link: watch?v=…, youtu.be/…, /shorts/…, /live/…, /embed/… */
export const videoId = (url = '') =>
  (url.match(/[?&]v=([\w-]{11})/) || url.match(/(?:youtu\.be|\/shorts|\/live|\/embed)\/([\w-]{11})/))?.[1] || null

const DOTS = { 360: 160, 720: 320, 1080: 480, best: 1280 }
const SIZE = { 360: '640 × 360', 720: '1280 × 720', 1080: '1920 × 1080', best: 'up to 4K, when YouTube has it' }
const BARS = { 128: 26, 192: 42, 320: 68 }
const SAMPLE = '/cards/image/mountain.webp'

function draw(canvas, image, dots) {
  const w = Math.min(dots, image.naturalWidth)
  const h = Math.round((w * 9) / 16)
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  // Cover: the older thumbnails are 4:3 with black bars above and below.
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight)
  const iw = image.naturalWidth * scale
  const ih = image.naturalHeight * scale
  ctx.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih)
}

export default function Screen({ id, format, quality }) {
  const canvas = useRef(null)
  const bars = useRef(null)
  const image = useRef(null)
  const dots = useRef(320)
  const sound = format === 'mp3'
  dots.current = sound ? 320 : DOTS[quality]

  // Coarse first, then as sharp as it gets.
  const show = () => {
    if (!image.current || !canvas.current) return undefined
    const steps = still() ? [dots.current] : [20, 48, 96, dots.current].filter((d) => d <= dots.current)
    const timers = steps.map((d, i) => setTimeout(() => { if (canvas.current) draw(canvas.current, image.current, d) }, i * 90))
    return () => timers.forEach(clearTimeout)
  }

  useEffect(() => {
    let left = false
    let stop
    const rest = id ? [`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, SAMPLE] : [SAMPLE]
    const next = () => {
      const src = rest.shift()
      if (!src || left) return
      const img = new Image()
      // YouTube answers with a tiny grey picture when it has none.
      img.onload = () => { if (left) return; if (img.naturalWidth < 200) { next(); return } image.current = img; stop = show() }
      img.onerror = next
      img.src = src
    }
    next()
    return () => { left = true; stop?.() }
  }, [id])
  useEffect(() => show(), [quality, sound])

  useEffect(() => {
    if (!sound) return
    ;[...bars.current.children].forEach((bar, i) => play(bar, [{ scale: '1 0.05' }, { scale: '1 1' }], { duration: 420, delay: i * 7, easing: SPRING }))
  }, [sound, quality])

  return (
    <div className="yt-screen" data-format={format} aria-hidden>
      <canvas ref={canvas} width="16" height="9" />
      <span className="yt-shade" />
      {sound && (
        <div ref={bars} className="yt-bars">
          {Array.from({ length: BARS[quality] }, (_, i) => {
            const x = i / BARS[quality]
            return <i key={i} style={{ height: `${Math.round(18 + 80 * Math.abs(Math.sin(x * 9.4) * Math.cos(x * 23.7 + 0.6)))}%` }} />
          })}
        </div>
      )}
      <p key={`${format}${quality}`} className="yt-reads mo-rise">
        <b>{sound ? quality : quality === 'best' ? 'Best' : `${quality}p`}</b>
        <span>{sound ? 'kbps, only the sound' : SIZE[quality]}</span>
      </p>
    </div>
  )
}

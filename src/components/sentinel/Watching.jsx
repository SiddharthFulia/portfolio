// The opening picture of Sentinel: the Lumière brothers' factory gate, filmed
// in 1895, with the boxes a detector drew on every tenth of a second of it
// (film.json: [id, kind, x, y, w, h] per person or thing, kind 0 person,
// 1 bicycle, 2 dog). It follows the settings: people always, the bicycle and
// the dog only when they are asked for.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PauseOutlined, CaretRightOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import { cssVar } from '../redesign/theme'
import { still } from '../redesign/motion'
import { cover, fit } from '../vision/drawFace'
import FILM from './film.json'

const NAMES = ['person', 'bicycle', 'dog']
const LAST = FILM.frames.length - 1
const LENGTH = LAST / FILM.fps
const COUNTS = FILM.frames.map((f) => f.filter((b) => b[1] === 0).length)
const MOST = Math.max(...COUNTS)
const REST = 3.3                     // the moment shown when nothing may move: dog and bicycle in view

const CURVE = COUNTS.map((n, i) => `${(i / LAST) * 1000},${96 - (n / MOST) * 84}`).join(' L')

export function wanted(custom, preset) {
  if (preset === 'fast') return []
  const words = (custom?.labels || []).map((l) => l.toLowerCase())
  return NAMES.slice(1).filter((n) => custom?.everything || words.includes(n))
}

export default function Watching({ custom, preset, children }) {
  const video = useRef(null)
  const overlay = useRef(null)
  const head = useRef(null)
  const strip = useRef(null)
  const paint = useRef(() => {})
  const hold = useRef(still())        // the visitor paused it, or wants no motion
  const [running, setRunning] = useState(false)
  const [count, setCount] = useState(COUNTS[0])
  const extra = useMemo(() => wanted(custom, preset), [custom, preset])
  const extras = useRef(extra)
  extras.current = extra

  useEffect(() => {
    const v = video.current
    // The film is dark in both themes, and so is its strip (data-theme below).
    const colours = { person: cssVar('--accent', strip.current), other: cssVar('--cat-sim', strip.current) }

    paint.current = () => {
      const canvas = overlay.current
      if (!canvas) return
      const at = Math.min(LAST, Math.max(0, v.currentTime * FILM.fps))
      const i = Math.floor(at), k = at - i
      const now = FILM.frames[i], next = FILM.frames[Math.min(LAST, i + 1)]
      const { ctx, w, h } = fit(canvas)
      const to = cover(FILM.w, FILM.h, w, h)
      const size = w > 620 ? 14 : 12
      ctx.font = `600 ${size}px "Work Sans", system-ui, sans-serif`
      ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'

      for (const [id, kind, x, y, bw, bh] of now) {
        if (kind && !extras.current.includes(NAMES[kind])) continue
        const later = next.find((b) => b[0] === id) || [id, kind, x, y, bw, bh]
        const box = [x, y, bw, bh].map((n, j) => n + (later[j + 2] - n) * k)
        const colour = kind ? colours.other : colours.person
        const left = to.x(box[0]), top = to.y(box[1])
        const bx = Math.max(2, left), by = Math.max(2, top)
        const ow = Math.min(w - 2, to.x(box[0] + box[2])) - bx, oh = Math.min(h - 2, to.y(box[1] + box[3])) - by
        if (ow < 6 || oh < 6) continue

        // where they came from: the last second and a half, under the feet
        ctx.beginPath()
        for (let j = Math.max(0, i - 15); j <= i; j++) {
          const b = FILM.frames[j].find((q) => q[0] === id)
          if (b) ctx.lineTo(to.x(b[2] + b[4] / 2), to.y(b[3] + b[5]) - 3)
        }
        ctx.lineTo(to.x(box[0] + box[2] / 2), to.y(box[1] + box[3]) - 3)
        ctx.strokeStyle = colour; ctx.globalAlpha = 0.55; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1

        // the frame: four corners and a faint side
        const c = Math.min(ow, oh) * 0.24
        ctx.lineWidth = 1; ctx.globalAlpha = 0.45; ctx.strokeRect(bx, by, ow, oh); ctx.globalAlpha = 1
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.moveTo(bx, by + c); ctx.lineTo(bx, by); ctx.lineTo(bx + c, by)
        ctx.moveTo(bx + ow - c, by); ctx.lineTo(bx + ow, by); ctx.lineTo(bx + ow, by + c)
        ctx.moveTo(bx + ow, by + oh - c); ctx.lineTo(bx + ow, by + oh); ctx.lineTo(bx + ow - c, by + oh)
        ctx.moveTo(bx + c, by + oh); ctx.lineTo(bx, by + oh); ctx.lineTo(bx, by + oh - c)
        ctx.stroke()

        const word = kind ? NAMES[kind] : String(id)
        const tw = ctx.measureText(word).width + 12
        ctx.fillStyle = colour
        ctx.beginPath(); ctx.roundRect(bx, by, tw, size + 8, [0, 0, 7, 0]); ctx.fill()
        ctx.fillStyle = '#0b0b0f'
        ctx.fillText(word, bx + 6, by + (size + 8) / 2 + 1)
      }
      setCount(COUNTS[i])
      if (head.current) head.current.style.transform = `translateX(${(at / LAST) * strip.current.clientWidth}px)`
    }

    let id = 0
    const loop = () => { paint.current(); if (!v.paused) id = requestAnimationFrame(loop) }
    const begin = () => { setRunning(true); cancelAnimationFrame(id); loop() }
    const end = () => { setRunning(false); cancelAnimationFrame(id); paint.current() }
    const once = () => paint.current()
    v.addEventListener('play', begin)
    v.addEventListener('pause', end)
    v.addEventListener('seeked', once)
    if (hold.current) v.currentTime = REST

    // Plays only while it can be seen.
    const seen = new IntersectionObserver((entries) => { const e = entries.at(-1); if (e.isIntersecting && !hold.current) v.play().catch(() => {}); else if (!e.isIntersecting) v.pause() })
    seen.observe(v)
    const sizes = new ResizeObserver(once)
    sizes.observe(overlay.current)
    once()
    return () => {
      seen.disconnect(); sizes.disconnect(); cancelAnimationFrame(id)
      v.removeEventListener('play', begin); v.removeEventListener('pause', end); v.removeEventListener('seeked', once)
      v.pause()
    }
  }, [])

  useEffect(() => { paint.current() }, [extra])

  const toggle = () => {
    const v = video.current
    hold.current = !v.paused
    if (v.paused) v.play().catch(() => {}); else v.pause()
  }

  const scrub = useCallback((e) => {
    if (e.type === 'pointermove' && !e.buttons) return
    const box = strip.current.getBoundingClientRect()
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    video.current.currentTime = Math.min(0.999, Math.max(0, (e.clientX - box.left) / box.width)) * LENGTH
  }, [])

  return (
    <>
      <video ref={video} src="/samples/factory.webm" poster="/samples/factory.webp" muted loop playsInline preload="auto"
        className="object-cover" aria-label="Workers leave a factory gate in Lyon, filmed in 1895" />
      <canvas ref={overlay} aria-hidden className="sight-fill" />

      <div className="film-count">
        <b>{count}</b>
        <span>people in the picture{extra.length > 0 && `, looking for ${extra.length > 1 ? 'bicycles and dogs' : `${extra[0]}s`} too`}</span>
      </div>
      <Button className="film-play" onClick={toggle} aria-label={running ? 'Pause the film' : 'Play the film'} icon={running ? <PauseOutlined /> : <CaretRightOutlined />} />
      {children}

      <div className="film-strip" onPointerDown={scrub} onPointerMove={scrub}>
        <p>The Lumière brothers&apos; factory gate, 1895</p>
        <div ref={strip} data-theme="dark" aria-hidden className="film-curve">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
            <path d={`M0,100 L${CURVE} L1000,100 Z`} fill="var(--accent)" fillOpacity=".26" />
            <path d={`M${CURVE}`} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          <i ref={head} />
        </div>
      </div>
    </>
  )
}

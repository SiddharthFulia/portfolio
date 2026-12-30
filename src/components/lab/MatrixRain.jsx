import { useEffect, useRef, useState } from 'react'
import { still } from '../redesign/motion'
import { Choice, Dial, useSettings } from './kit'

const CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const COLOURS = [['Green', '#00ff41'], ['Cyan', '#22d3ee'], ['Amber', '#f59e0b'], ['Fuchsia', '#d946ef']]
  .map(([label, key]) => ({ key, label, swatch: key }))

const MatrixRain = () => {
  const canvasRef = useRef()
  const [color, setColor] = useState(COLOURS[0].key)
  const [size, setSize] = useState(14)
  const [speed, setSpeed] = useState(20) // rows a second
  useSettings({ color, size, speed })
  const live = useRef()
  live.current = { color, speed } // these two change while it rains

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let animId, drops = []

    const fall = () => {
      ctx.fillStyle = 'rgba(0,0,0,0.06)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.font = `${size}px monospace`

      for (let i = 0; i < drops.length; i++) {
        const char = CHARS[Math.floor(Math.random() * CHARS.length)]
        const y = drops[i] * size
        // bright leading char
        ctx.fillStyle = '#fff'
        ctx.fillText(char, i * size, y)
        // trail
        ctx.fillStyle = live.current.color
        ctx.fillText(CHARS[Math.floor(Math.random() * CHARS.length)], i * size, y - size)

        if (y > canvas.height && Math.random() > 0.975) drops[i] = 0
        drops[i] += 1
      }
    }

    const init = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
      drops = Array.from({ length: Math.ceil(canvas.width / size) }, () => Math.random() * -50)
      if (still()) for (let i = 0; i < 60; i++) fall()
    }
    init()

    const observer = new ResizeObserver(init)
    observer.observe(canvas)

    let last = 0, due = 0
    const draw = ts => {
      animId = requestAnimationFrame(draw)
      due += Math.min((ts - last) / 1000, 0.1) * live.current.speed
      last = ts
      for (; due >= 1; due--) fall()
    }
    if (!still()) animId = requestAnimationFrame(draw)

    return () => { cancelAnimationFrame(animId); observer.disconnect() }
  }, [size])

  return (
    <>
    <div className='relative h-[62svh] min-h-[420px] overflow-hidden rounded-2xl bg-bg'>
      <canvas ref={canvasRef} className='w-full h-full' />
      <div className='absolute inset-0 flex items-center justify-center pointer-events-none'>
        <div className='text-center rounded-2xl bg-black/60 px-10 py-6 backdrop-blur-sm'>
          <p className='text-green-400 font-mono text-xl font-bold tracking-widest'>Wake up, Neo…</p>
          <p className='mt-1 font-mono text-base text-green-300'>The Matrix has you.</p>
        </div>
      </div>
    </div>
    <div className='mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2'>
      <Choice className='sm:col-span-2' label='Colour' options={COLOURS} value={color} onChange={setColor} cell={84} />
      <Dial label='Glyph size' say={`${size} px`} min={10} max={26} step={2} value={size} onChange={setSize} />
      <Dial label='Fall speed' say={`${speed} rows a second`} min={5} max={40} value={speed} onChange={setSpeed} />
    </div>
    </>
  )
}

export default MatrixRain

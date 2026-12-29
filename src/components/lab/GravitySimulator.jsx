import { useEffect, useRef, useState } from 'react'
import GestureHint from '../ui/GestureHint'
import { CaretRightFilled, PauseOutlined } from '@ant-design/icons'
import { Act, Facts } from './kit'

const G = 500
const MAX_BODIES = 12

const randColor = () => `hsl(${Math.random() * 360},80%,60%)`

const GravitySimulator = () => {
  const canvasRef = useRef()
  const stateRef = useRef({ bodies: [], trails: [] })
  const seedRef = useRef(() => {})
  const spawnRef = useRef(null) // adds a body at a share of the width and height
  const animRef = useRef()
  const [bodyCount, setBodyCount] = useState(0)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight }
    resize()
    window.addEventListener('resize', resize)

    // Seed with a few bodies
    const { bodies, trails } = stateRef.current
    const W = () => canvas.width, H = () => canvas.height
    const spawnBody = (x, y, mass) => {
      if (bodies.length >= MAX_BODIES) return
      bodies.push({ x, y, vx: (Math.random()-0.5)*60, vy: (Math.random()-0.5)*60, mass: mass || Math.random()*30+10, color: randColor() })
      trails.push([])
      setBodyCount(bodies.length)
    }

    // Start (and restart) with the same 4 bodies
    const seed = () => {
      bodies.length = 0
      trails.length = 0
      spawnBody(canvas.width*0.3, canvas.height*0.4, 40)
      spawnBody(canvas.width*0.7, canvas.height*0.6, 35)
      spawnBody(canvas.width*0.5, canvas.height*0.25, 20)
      spawnBody(canvas.width*0.4, canvas.height*0.7, 25)
    }
    seedRef.current = seed
    seed()

    const spawnFromEvent = e => {
      const rect = canvas.getBoundingClientRect()
      spawnBody(e.clientX - rect.left, e.clientY - rect.top)
    }
    canvas.addEventListener('click', spawnFromEvent)
    spawnRef.current = (x, y) => spawnBody(canvas.width * x, canvas.height * y, 22)

    let last = performance.now()
    const draw = now => {
      animRef.current = requestAnimationFrame(draw)
      const dt = Math.min((now - last) / 1000, 0.03)
      last = now

      if (!pausedRef.current) {
        // Gravity + collision
        for (let i = 0; i < bodies.length; i++) {
          let fx = 0, fy = 0
          for (let j = 0; j < bodies.length; j++) {
            if (i === j) continue
            const dx = bodies[j].x - bodies[i].x
            const dy = bodies[j].y - bodies[i].y
            const dist = Math.sqrt(dx*dx + dy*dy)
            if (dist < 5) continue
            const force = G * bodies[i].mass * bodies[j].mass / (dist * dist)
            fx += force * dx / dist
            fy += force * dy / dist
          }
          bodies[i].vx += (fx / bodies[i].mass) * dt
          bodies[i].vy += (fy / bodies[i].mass) * dt
        }

        for (let i = 0; i < bodies.length; i++) {
          bodies[i].x += bodies[i].vx * dt
          bodies[i].y += bodies[i].vy * dt
          // Bounce off walls
          if (bodies[i].x < 0 || bodies[i].x > canvas.width) bodies[i].vx *= -0.8
          if (bodies[i].y < 0 || bodies[i].y > canvas.height) bodies[i].vy *= -0.8
          bodies[i].x = Math.max(0, Math.min(canvas.width, bodies[i].x))
          bodies[i].y = Math.max(0, Math.min(canvas.height, bodies[i].y))

          // Trail
          trails[i].push({ x: bodies[i].x, y: bodies[i].y })
          if (trails[i].length > 120) trails[i].shift()
        }
      }

      // Render
      ctx.fillStyle = 'rgba(3,7,18,0.25)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Trails
      for (let i = 0; i < bodies.length; i++) {
        const trail = trails[i]
        if (trail.length < 2) continue
        for (let t = 1; t < trail.length; t++) {
          const alpha = t / trail.length * 0.5
          ctx.strokeStyle = bodies[i].color.replace('60%)', `${Math.floor(alpha * 100)}%)`)
          ctx.lineWidth = Math.max(0.5, (t / trail.length) * 2)
          ctx.beginPath()
          ctx.moveTo(trail[t-1].x, trail[t-1].y)
          ctx.lineTo(trail[t].x, trail[t].y)
          ctx.stroke()
        }
      }

      // Bodies
      for (const body of bodies) {
        const r = Math.sqrt(body.mass) * 1.5
        // glow
        const grd = ctx.createRadialGradient(body.x, body.y, 0, body.x, body.y, r * 2.5)
        grd.addColorStop(0, body.color)
        grd.addColorStop(1, 'transparent')
        ctx.beginPath(); ctx.arc(body.x, body.y, r * 2.5, 0, Math.PI*2)
        ctx.fillStyle = grd; ctx.fill()
        // body
        ctx.beginPath(); ctx.arc(body.x, body.y, r, 0, Math.PI*2)
        ctx.fillStyle = body.color; ctx.fill()
      }

      // Gravity field lines (subtle)
      if (bodies.length > 0) {
        for (let gx = 0; gx < canvas.width; gx += 60) {
          for (let gy = 0; gy < canvas.height; gy += 60) {
            let fx = 0, fy = 0
            for (const b of bodies) {
              const dx = b.x - gx, dy = b.y - gy
              const d = Math.sqrt(dx*dx + dy*dy)
              if (d < 10) continue
              const f = b.mass / (d * d) * 3000
              fx += f * dx/d; fy += f * dy/d
            }
            const len = Math.sqrt(fx*fx + fy*fy)
            if (len < 0.1) continue
            const scale = Math.min(20, len) / len
            ctx.strokeStyle = `rgba(100,180,255,0.08)`
            ctx.lineWidth = 0.5
            ctx.beginPath(); ctx.moveTo(gx, gy)
            ctx.lineTo(gx + fx*scale, gy + fy*scale)
            ctx.stroke()
          }
        }
      }
    }
    animRef.current = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(animRef.current)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('click', spawnFromEvent)
    }
  }, [])

  const togglePause = () => {
    pausedRef.current = !paused
    setPaused(!paused)
  }

  const reset = () => seedRef.current()

  return (
    <div>
      <div className='relative overflow-hidden rounded-2xl'>
        <canvas ref={canvasRef} className='block h-[62svh] min-h-[420px] w-full cursor-crosshair' style={{ background: '#03070c' }} />
        {/* It clicks at 60% / 60%, and its first click really adds a body there. */}
        <GestureHint
          id='lab-gravity' of={canvasRef} steps={['tap']} over bare className='!bottom-auto !left-[60%] !right-auto !top-[60%] -translate-x-1/2 -translate-y-1/2'
          say='Click anywhere to add a body.' sayTouch='Tap anywhere to add a body.'
          act={() => { spawnRef.current?.(0.6, 0.6); spawnRef.current = null }}
        />
      </div>
      <div className='mt-6 flex flex-wrap items-center justify-between gap-x-10 gap-y-5'>
        <Facts items={[[`bodies, ${MAX_BODIES} at most`, bodyCount]]} />
        <p className='max-w-[48ch] flex-1 text-[15px] leading-relaxed text-ink-2' aria-live='polite'>
          {bodyCount >= MAX_BODIES ? 'The sky is full. Start again to add more.' : 'Every body pulls on every other one, and the pull fades with the square of the distance.'}
        </p>
        <div className='flex gap-3'>
          <Act variant='primary' icon={paused ? <CaretRightFilled /> : <PauseOutlined />} onClick={togglePause}>{paused ? 'Go on' : 'Pause'}</Act>
          <Act onClick={reset}>Start again</Act>
        </div>
      </div>
    </div>
  )
}

export default GravitySimulator

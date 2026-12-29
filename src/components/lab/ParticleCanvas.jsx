import { useEffect, useRef } from 'react'
import GestureHint from '../ui/GestureHint'

const SWEEP = [130, 110] // px the hint's hand moves from the middle

const ParticleCanvas = () => {
  const canvasRef = useRef()
  const stirRef = useRef(null) // the hint's hand among the particles

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let animId
    const mouse = { x: -9999, y: -9999 }

    const resize = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const N = 140
    const particles = Array.from({ length: N }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.8,
      r: Math.random() * 2 + 1,
      hue: Math.random() * 60 + 180, // cyan–purple range
    }))

    const onMove = e => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
    }
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999 }
    stirRef.current = (_, x, y) => {
      if (!x && !y) { onLeave(); return }
      mouse.x = canvas.width / 2 + x * SWEEP[0]
      mouse.y = canvas.height / 2 + y * SWEEP[1]
    }
    canvas.addEventListener('pointerdown', onMove)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('pointercancel', onLeave)

    const draw = () => {
      ctx.fillStyle = 'rgba(3,7,18,0.18)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      for (const p of particles) {
        const dx = p.x - mouse.x
        const dy = p.y - mouse.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < 120 && dist > 0) {
          p.vx += (dx / dist) * (1 - dist / 120) * 1.2
          p.vy += (dy / dist) * (1 - dist / 120) * 1.2
        }
        p.vx *= 0.97
        p.vy *= 0.97
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0) { p.x = 0; p.vx *= -1 }
        if (p.x > canvas.width) { p.x = canvas.width; p.vx *= -1 }
        if (p.y < 0) { p.y = 0; p.vy *= -1 }
        if (p.y > canvas.height) { p.y = canvas.height; p.vy *= -1 }

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `hsl(${p.hue}, 90%, 65%)`
        ctx.fill()
      }

      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const dx = particles[i].x - particles[j].x
          const dy = particles[i].y - particles[j].y
          const d = Math.sqrt(dx * dx + dy * dy)
          if (d < 130) {
            const alpha = 1 - d / 130
            ctx.beginPath()
            ctx.moveTo(particles[i].x, particles[i].y)
            ctx.lineTo(particles[j].x, particles[j].y)
            ctx.strokeStyle = `rgba(100,210,255,${alpha * 0.6})`
            ctx.lineWidth = alpha * 1.2
            ctx.stroke()
          }
        }
      }

      animId = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', onMove)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('pointercancel', onLeave)
    }
  }, [])

  return (
    <div className='relative h-[62svh] min-h-[420px] overflow-hidden rounded-2xl' style={{ '--sweep-x': `${SWEEP[0]}px`, '--sweep-y': `${SWEEP[1]}px` }}>
      <GestureHint
        id='lab-particles' of={canvasRef} steps={['sweep']} over bare className='inset-0 items-center'
        say='Move the cursor over the particles to push them away.' sayTouch='Move a finger over the particles to push them away.'
        act={(...at) => stirRef.current?.(...at)}
      />
      <canvas ref={canvasRef} className='w-full h-full bg-bg' style={{ touchAction: 'pan-y' }} />
    </div>
  )
}

export default ParticleCanvas

import { useEffect, useRef, useState } from 'react'
import { still } from '../redesign/motion'
import { Act } from './kit'

const CRUISE = 4, WARP = 50

const WarpSpeed = () => {
  const canvasRef = useRef()
  const speedRef = useRef(null)
  const rampRef = useRef(null)
  const [warping, setWarping] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let animId

    const init = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
    }
    init()
    // It drops out of warp as you arrive.
    speedRef.current = still() ? 1 : WARP
    if (!still()) rampRef.current = ramp(false, 60)
    window.addEventListener('resize', init)

    const N = 1000
    const stars = Array.from({ length: N }, () => ({
      x: (Math.random() - 0.5) * 2000,
      y: (Math.random() - 0.5) * 2000,
      z: Math.random() * 2000,
      pz: 0,
    }))

    const draw = () => {
      animId = requestAnimationFrame(draw)
      const W = canvas.width, H = canvas.height
      const spd = speedRef.current

      ctx.fillStyle = '#000010'
      ctx.fillRect(0, 0, W, H)

      for (const s of stars) {
        s.pz = s.z
        s.z -= spd
        if (s.z <= 0) {
          s.x = (Math.random() - 0.5) * 2000
          s.y = (Math.random() - 0.5) * 2000
          s.z = 2000
          s.pz = 2000
        }

        const sx = (s.x / s.z) * W + W / 2
        const sy = (s.y / s.z) * H + H / 2
        const px = (s.x / s.pz) * W + W / 2
        const py = (s.y / s.pz) * H + H / 2
        const bright = 1 - s.z / 2000
        const size = Math.max(0.6, bright * 2.8)

        // colour: white → blue → cyan at high speed
        const r = Math.floor(bright * (spd > 15 ? 100 : 255))
        const g = Math.floor(bright * (spd > 15 ? 150 : 255))
        const b = 255

        ctx.strokeStyle = `rgba(${r},${g},${b},${Math.min(1, 0.25 + bright)})`
        ctx.lineWidth = size
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(sx, sy)
        ctx.stroke()
      }

      // warp vignette glow
      if (spd > 10) {
        const grad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, W * 0.6)
        grad.addColorStop(0, 'rgba(0,0,0,0)')
        grad.addColorStop(1, `rgba(0,50,100,${Math.min(0.4, (spd - 10) / 40)})`)
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, W, H)
      }
    }
    draw()

    return () => {
      cancelAnimationFrame(animId)
      clearInterval(rampRef.current)
      window.removeEventListener('resize', init)
    }
  }, [])

  const ramp = (up, every = 30) => {
    clearInterval(rampRef.current) // replaces one that is still going the other way
    const target = up ? WARP : CRUISE
    const id = setInterval(() => {
      speedRef.current += up ? 2 : -2
      if (up ? speedRef.current >= target : speedRef.current <= target) {
        speedRef.current = target
        clearInterval(id)
      }
    }, every)
    return id
  }
  const toggleWarp = () => {
    rampRef.current = ramp(!warping)
    setWarping(!warping)
  }

  return (
    <div className='relative h-[62svh] min-h-[420px] overflow-hidden rounded-2xl bg-bg'>
      <canvas ref={canvasRef} className='h-full w-full' />
      <Act variant='primary' onClick={toggleWarp} className='!absolute bottom-6 left-1/2 !min-h-[52px] -translate-x-1/2 !px-8 !text-base'>
        {warping ? 'Drop out of warp' : 'Engage warp drive'}
      </Act>
    </div>
  )
}

export default WarpSpeed

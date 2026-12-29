import { useEffect, useRef, useState } from 'react'
import { Button } from '../ui'
import GestureHint from '../ui/GestureHint'

const W = 800, H = 500

const renderMandelbrot = (canvas, vx, vy, vw, vh, maxIter) => {
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(W, H)
  for (let px = 0; px < W; px++) {
    for (let py = 0; py < H; py++) {
      const cx = vx + (px / W) * vw
      const cy = vy + (py / H) * vh
      let zx = 0, zy = 0, i = 0
      while (zx * zx + zy * zy < 4 && i < maxIter) {
        const tmp = zx * zx - zy * zy + cx
        zy = 2 * zx * zy + cy
        zx = tmp
        i++
      }
      const idx = (py * W + px) * 4
      if (i === maxIter) {
        img.data[idx] = img.data[idx+1] = img.data[idx+2] = 0
      } else {
        const t = i / maxIter
        // psychedelic electric palette
        img.data[idx]   = Math.floor(Math.sin(t * Math.PI * 3) * 127 + 128)
        img.data[idx+1] = Math.floor(Math.sin(t * Math.PI * 5 + 2) * 127 + 128)
        img.data[idx+2] = Math.floor(Math.sin(t * Math.PI * 7 + 4) * 127 + 128)
      }
      img.data[idx+3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
}

const INIT = { vx: -2.5, vy: -1.25, vw: 3.5, vh: 2.5 }
const ZOOM = 0.35
const MAX_DEPTH = 28 // past this, doubles run out of digits and the image turns to blocks

const FractalExplorer = () => {
  const canvasRef = useRef()
  const [view, setView] = useState(INIT)
  const [maxIter, setMaxIter] = useState(80)
  const [loading, setLoading] = useState(false)
  const [depth, setDepth] = useState(0)
  const dragRef = useRef(null)
  const [drag, setDrag] = useState(null) // { dx, dy } in CSS pixels while panning

  useEffect(() => {
    setLoading(true)
    const id = setTimeout(() => {
      renderMandelbrot(canvasRef.current, view.vx, view.vy, view.vw, view.vh, maxIter)
      setLoading(false)
    }, 20)
    return () => clearTimeout(id)
  }, [view, maxIter])

  const zoomInAt = e => {
    if (loading || depth >= MAX_DEPTH) return
    const rect = canvasRef.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const cx = view.vx + px * view.vw
    const cy = view.vy + py * view.vh
    const nw = view.vw * ZOOM
    const nh = view.vh * ZOOM
    setView({ vx: cx - nw / 2, vy: cy - nh / 2, vw: nw, vh: nh })
    setMaxIter(i => Math.min(i + 40, 600))
    setDepth(d => d + 1)
  }

  const zoomOut = () => {
    if (depth <= 1) return reset()
    const nw = view.vw / ZOOM
    const nh = view.vh / ZOOM
    setView({ vx: view.vx + (view.vw - nw) / 2, vy: view.vy + (view.vh - nh) / 2, vw: nw, vh: nh })
    setMaxIter(Math.min(80 + (depth - 1) * 40, 600))
    setDepth(depth - 1)
  }

  // Drag pans, a plain click zooms in on that point.
  const handleDown = e => {
    if (loading) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const handleMove = e => {
    const d = dragRef.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    d.moved = true
    setDrag({ dx, dy })
  }
  const handleUp = e => {
    const d = dragRef.current
    dragRef.current = null
    setDrag(null)
    if (!d) return
    if (!d.moved) return zoomInAt(e)
    const rect = canvasRef.current.getBoundingClientRect()
    const dx = (e.clientX - d.x) / rect.width
    const dy = (e.clientY - d.y) / rect.height
    setView(v => ({ ...v, vx: v.vx - dx * v.vw, vy: v.vy - dy * v.vh }))
  }
  const handleCancel = () => { dragRef.current = null; setDrag(null) }

  const reset = () => { setView(INIT); setMaxIter(80); setDepth(0) }

  // The hint: a click comes closer, a drag moves the picture. Both fall back.
  const nudge = (step, x, y) => {
    const el = canvasRef.current
    if (!el) return
    if (step === 'tap') el.animate([{ transform: 'none' }, { transform: 'scale(1.09)' }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' })
    else el.style.transform = x || y ? `translate(${x * 70}px, ${y * 70}px)` : ''
  }

  return (
    <div className='bg-surface-1 rounded-xl p-5'>
      <div className='flex flex-wrap gap-3 mb-4 items-center'>
        {depth >= MAX_DEPTH && <div className='text-sm text-ink-2'>Deepest level: numeric precision ends here</div>}
        <span className='text-xs text-ink-3'>Depth: <span className='text-purple-400'>{depth}×</span></span>
        <span className='text-xs text-ink-3'>Iterations: <span className='text-ink-1'>{maxIter}</span></span>
        <div className='ml-auto flex gap-2'>
          <Button onClick={zoomOut} disabled={loading || depth === 0}>Zoom out</Button>
          <Button onClick={reset} disabled={loading}>Reset</Button>
        </div>
      </div>

      <div className='relative rounded-xl overflow-hidden' style={{ aspectRatio: `${W}/${H}` }}>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className={`w-full h-full ${drag ? 'cursor-grabbing' : 'cursor-zoom-in'}`}
          style={{ touchAction: 'none', transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined }}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleCancel}
        />
        <GestureHint
          id='lab-fractal' of={canvasRef} steps={['tap', 'drag']} over
          className='origin-bottom max-sm:!bottom-1.5 max-sm:scale-[.7]'
          say='Click a point to zoom in on it. Drag to move the picture.'
          sayTouch='Tap a point to zoom in on it. Drag to move the picture.'
          ready={!loading}
          act={nudge}
        />
        {loading && (
          <div className='absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm'>
            <div className='text-center'>
              <div className='w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-2' />
              <p className='text-cyan-400 text-xs font-mono'>Rendering {W * H / 1000}K pixels…</p>
            </div>
          </div>
        )}
      </div>

      <p className='text-xs text-ink-3 mt-3'>
        Mandelbrot set — z(n+1) = z(n)² + c · Each colour = escape speed · Black = never escapes (part of the set)
      </p>
    </div>
  )
}

export default FractalExplorer

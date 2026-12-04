// Customize & Export panel for the Wave Visualizer demo (canvas).
// Live canvas preview + generated React / HTML+JS / Python (matplotlib)
// code from the current amplitude, frequency, speed, waveform and color.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Slider } from '../ui'
import { CustomizerShell, Field, SwatchRow, hexToRgba } from './CodeExportPanel'

const COLORS = [
  { name: 'Cyan',    value: '#22d3ee' },
  { name: 'Amber',   value: '#f59e0b' },
  { name: 'Rose',    value: '#fb7185' },
  { name: 'Fuchsia', value: '#d946ef' },
  { name: 'Emerald', value: '#34d399' },
]

const WAVE_TYPES = ['sine', 'triangle', 'square']

const JS_SAMPLE = {
  sine:     'Math.sin(phase)',
  triangle: '(2 / Math.PI) * Math.asin(Math.sin(phase))',
  square:   'Math.sign(Math.sin(phase))',
}

const PY_SAMPLE = {
  sine:     (f) => `np.sin(${f} * x)`,
  triangle: (f) => `(2 / np.pi) * np.arcsin(np.sin(${f} * x))`,
  square:   (f) => `np.sign(np.sin(${f} * x))`,
}

const sampleWave = (type, phase) => {
  if (type === 'triangle') return (2 / Math.PI) * Math.asin(Math.sin(phase))
  if (type === 'square') return Math.sign(Math.sin(phase))
  return Math.sin(phase)
}

const genDrawBody = (p) => `      const w = canvas.width
      const h = canvas.height
      ctx.fillStyle = '#0a0a0e'
      ctx.fillRect(0, 0, w, h)
      ctx.beginPath()
      for (let x = 0; x <= w; x++) {
        const phase = x * ${p.frequency} * 0.02 + t
        const y = h / 2 + ${p.amplitude} * ${JS_SAMPLE[p.type]}
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = '${p.color}'
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.closePath()
      ctx.fillStyle = '${hexToRgba(p.color, 0.12)}'
      ctx.fill()
      t += ${(0.02 * p.speed).toFixed(3)}`

const genReact = (p) => `import { useEffect, useRef } from 'react'

export default function Wave() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let t = 0
    let raf
    const draw = () => {
${genDrawBody(p)}
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} width={800} height={240} style={{ width: '100%', borderRadius: 12 }} />
}`

const genHtml = (p) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Wave</title>
<style>
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0a0a0e; }
canvas { width: min(90vw, 800px); border-radius: 12px; }
</style>
</head>
<body>
<canvas id="wave" width="800" height="240"></canvas>
<script>
const canvas = document.getElementById('wave')
const ctx = canvas.getContext('2d')
let t = 0
function draw() {
${genDrawBody(p).replace(/^ {6}/gm, '  ')}
  requestAnimationFrame(draw)
}
draw()
</script>
</body>
</html>`

const genPython = (p) => `import numpy as np
import matplotlib.pyplot as plt

AMPLITUDE = ${p.amplitude}
COLOR = "${p.color}"

x = np.linspace(0, 4 * np.pi, 1200)
y = AMPLITUDE * ${PY_SAMPLE[p.type](p.frequency)}

fig, ax = plt.subplots(figsize=(10, 4), facecolor="#0a0a0e")
ax.set_facecolor("#0a0a0e")
ax.plot(x, y, color=COLOR, linewidth=2.5)
ax.fill_between(x, y, 0, color=COLOR, alpha=0.12)
ax.axis("off")
plt.tight_layout()
plt.show()`

const WaveCustomizer = () => {
  const canvasRef = useRef(null)
  const [amplitude, setAmplitude] = useState(50)
  const [frequency, setFrequency] = useState(2)
  const [speed, setSpeed] = useState(1.5)
  const [type, setType] = useState('sine')
  const [color, setColor] = useState('#22d3ee')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let t = 0
    let raf
    const draw = () => {
      const w = canvas.width
      const h = canvas.height
      ctx.fillStyle = '#0a0a0e'
      ctx.fillRect(0, 0, w, h)
      ctx.beginPath()
      for (let x = 0; x <= w; x++) {
        const y = h / 2 + amplitude * sampleWave(type, x * frequency * 0.02 + t)
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = color
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.closePath()
      ctx.fillStyle = hexToRgba(color, 0.12)
      ctx.fill()
      if (reduced) return
      t += 0.02 * speed
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [amplitude, frequency, speed, type, color])

  const params = { amplitude, frequency, speed, type, color }

  const files = useMemo(() => ([
    { id: 'react',  label: 'React', filename: 'Wave.jsx', code: genReact(params) },
    { id: 'html',   label: 'HTML + JS', filename: 'wave.html', code: genHtml(params) },
    { id: 'python', label: 'Python', filename: 'wave.py', code: genPython(params) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ]), [amplitude, frequency, speed, type, color])

  return (
    <CustomizerShell
      preview={
        <div className='flex h-full min-h-[240px] items-center overflow-hidden rounded-[12px] border border-line bg-[#0a0a0e] p-3'>
          <canvas ref={canvasRef} width={640} height={200} className='w-full rounded-[8px]' />
        </div>
      }
      controls={
        <>
          <Field label='Waveform' value={type}>
            <div className='flex flex-wrap gap-2'>
              {WAVE_TYPES.map(w => (
                <Button
                  key={w}
                  size='small'
                  variant={type === w ? 'tonal' : 'ghost'}
                  onClick={() => setType(w)}
                  className='!min-h-[44px] capitalize'
                >
                  {w}
                </Button>
              ))}
            </div>
          </Field>
          <SwatchRow label='Stroke color' options={COLORS} value={color} onChange={setColor} />
          <Field label='Amplitude' value={`${amplitude}px`}>
            <Slider accent='amber' min={10} max={80} step={5} value={amplitude} onChange={setAmplitude} />
          </Field>
          <Field label='Frequency' value={`${frequency}×`}>
            <Slider accent='rose' min={1} max={8} step={1} value={frequency} onChange={setFrequency} />
          </Field>
          <Field label='Speed' value={`${speed.toFixed(1)}×`}>
            <Slider accent='cyan' min={0.5} max={4} step={0.5} value={speed} onChange={setSpeed} />
          </Field>
        </>
      }
      files={files}
      note='The Python tab renders the same waveform as a static matplotlib plot — pip install numpy matplotlib.'
    />
  )
}

export default WaveCustomizer

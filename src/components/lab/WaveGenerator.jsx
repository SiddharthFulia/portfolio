import { useState, useRef, useEffect, useCallback } from 'react'
import { Act, Choice, Deck, Dial, Screen, fit, useSettings } from './kit'

const WAVE_TYPES = ['sine', 'triangle', 'square', 'sawtooth']
const COLOR_SCHEMES = [
  { name: 'Cyan', stroke: '#22d3ee', fill: 'rgba(34,211,238,0.15)', bg: '#0a0a1a' },
  { name: 'Sunset', stroke: '#f97316', fill: 'rgba(249,115,22,0.15)', bg: '#1a0a0a' },
  { name: 'Purple', stroke: '#a855f7', fill: 'rgba(168,85,247,0.15)', bg: '#0f0a1a' },
  { name: 'Emerald', stroke: '#10b981', fill: 'rgba(16,185,129,0.15)', bg: '#0a1a10' },
  { name: 'Pink', stroke: '#ec4899', fill: 'rgba(236,72,153,0.15)', bg: '#1a0a12' },
]

const WaveGenerator = () => {
  const canvasRef = useRef(null)
  const animRef = useRef(null)
  const timeRef = useRef(0)

  const [amplitude, setAmplitude] = useState(90)
  const [frequency, setFrequency] = useState(2)
  const [speed, setSpeed] = useState(1.5)
  const [waveType, setWaveType] = useState('sine')
  const [layers, setLayers] = useState(3)
  const [scheme, setScheme] = useState(0)
  const [paused, setPaused] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const { stroke: color, bg: background } = COLOR_SCHEMES[scheme]
  useSettings({ shape: waveType, amplitude, frequency, speed, layers, color, background, grid: showGrid })

  const getWaveY = useCallback((x, t, type, amp, freq) => {
    const phase = x * freq * 0.02 + t
    switch (type) {
      case 'triangle': {
        const p = ((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
        return amp * (2 * Math.abs(2 * (p / (Math.PI * 2)) - 1) - 1)
      }
      case 'square':
        return amp * (Math.sin(phase) >= 0 ? 1 : -1) * 0.8
      case 'sawtooth': {
        const p = ((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
        return amp * (2 * (p / (Math.PI * 2)) - 1)
      }
      default:
        return amp * Math.sin(phase)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const colors = COLOR_SCHEMES[scheme]

    const draw = () => {
      if (!paused) timeRef.current += 0.02 * speed
      const t = timeRef.current
      const w = canvas.width
      const h = canvas.height
      const midY = h / 2

      ctx.fillStyle = colors.bg
      ctx.fillRect(0, 0, w, h)

      // Grid
      if (showGrid) {
        ctx.strokeStyle = 'rgba(255,255,255,0.04)'
        ctx.lineWidth = 1
        for (let x = 0; x < w; x += 40) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke()
        }
        for (let y = 0; y < h; y += 40) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
        }
        // Center line
        ctx.strokeStyle = 'rgba(255,255,255,0.1)'
        ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(w, midY); ctx.stroke()
      }

      // Draw wave layers
      for (let layer = 0; layer < layers; layer++) {
        const layerOpacity = 1 - layer * 0.18
        const layerAmp = amplitude * (1 - layer * 0.2)
        const layerFreq = frequency * (1 + layer * 0.3)
        const layerOffset = layer * 0.5

        // Fill
        ctx.beginPath()
        ctx.moveTo(0, h)
        for (let x = 0; x <= w; x += 2) {
          const y = midY + getWaveY(x, t + layerOffset, waveType, layerAmp, layerFreq)
          ctx.lineTo(x, y)
        }
        ctx.lineTo(w, h)
        ctx.closePath()
        ctx.fillStyle = colors.fill.replace(/[\d.]+\)$/, `${0.1 * layerOpacity})`)
        ctx.fill()

        // Stroke
        ctx.beginPath()
        for (let x = 0; x <= w; x += 2) {
          const y = midY + getWaveY(x, t + layerOffset, waveType, layerAmp, layerFreq)
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = colors.stroke + Math.round(layerOpacity * 255).toString(16).padStart(2, '0')
        ctx.lineWidth = 2.5 - layer * 0.5
        ctx.stroke()

        // Glow
        ctx.shadowColor = colors.stroke
        ctx.shadowBlur = 12 * layerOpacity
        ctx.stroke()
        ctx.shadowBlur = 0
      }

      animRef.current = requestAnimationFrame(draw)
    }

    const resize = () => fit(canvas)
    resize()
    window.addEventListener('resize', resize)
    animRef.current = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(animRef.current)
      window.removeEventListener('resize', resize)
    }
  }, [amplitude, frequency, speed, waveType, layers, scheme, paused, showGrid, getWaveY])

  return (
    <Deck
      side={
        <>
          <Choice label="Shape" options={WAVE_TYPES.map((k) => ({ key: k, label: k.charAt(0).toUpperCase() + k.slice(1) }))} value={waveType} onChange={setWaveType} cell={110} />
          <Choice label="Colour" options={COLOR_SCHEMES.map((c, i) => ({ key: i, label: c.name, swatch: c.stroke }))} value={scheme} onChange={setScheme} cell={84} />
          <Dial label="Height" say={`${amplitude} px`} min={10} max={200} value={amplitude} onChange={setAmplitude} />
          <Dial label="Frequency" say={`${frequency} Hz`} min={0.5} max={8} step={0.5} value={frequency} onChange={setFrequency} />
          <Dial label="Speed" say={`${speed}x`} min={0.1} max={5} step={0.1} value={speed} onChange={setSpeed} />
          <Dial label="Layers" min={1} max={5} value={layers} onChange={setLayers} />
          <div className="grid grid-cols-2 gap-3">
            <Act variant="primary" onClick={() => setPaused((v) => !v)}>{paused ? 'Play' : 'Pause'}</Act>
            <Act aria-pressed={showGrid} onClick={() => setShowGrid((g) => !g)}>{showGrid ? 'Hide grid' : 'Show grid'}</Act>
          </div>
        </>
      }
    >
      <Screen>
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      </Screen>
    </Deck>
  )
}

export default WaveGenerator

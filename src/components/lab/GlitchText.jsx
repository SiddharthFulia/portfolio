import { useState, useEffect, useRef, useCallback } from 'react'
import { Act, Choice, Deck, Dial, Screen, Words, fit, useSettings } from './kit'

const FONT_OPTIONS = [
  { name: 'Mono', value: "'Courier New', monospace" },
  { name: 'Sans', value: "'Arial Black', sans-serif" },
  { name: 'Serif', value: "'Georgia', serif" },
  { name: 'Impact', value: "'Impact', sans-serif" },
]

const THEMES = [
  { name: 'Cyberpunk', bg: '#0a0a0a', color: '#ffffff', glitch1: '#ff0040', glitch2: '#00ffff', scanline: true },
  { name: 'Matrix', bg: '#000800', color: '#00ff41', glitch1: '#00ff41', glitch2: '#00aa28', scanline: true },
  { name: 'Vaporwave', bg: '#1a0030', color: '#ff71ce', glitch1: '#01cdfe', glitch2: '#b967ff', scanline: false },
  { name: 'Terminal', bg: '#0c0c0c', color: '#f0a000', glitch1: '#f0a000', glitch2: '#805500', scanline: true },
]

const GlitchText = () => {
  const [text, setText] = useState('GLITCH')
  const [intensity, setIntensity] = useState(50)
  const [fontSize, setFontSize] = useState(120)
  const [fontIdx, setFontIdx] = useState(0)
  const [themeIdx, setThemeIdx] = useState(0)
  const [glitching, setGlitching] = useState(true)
  const canvasRef = useRef(null)
  const animRef = useRef(null)
  const timeRef = useRef(0)

  const theme = THEMES[themeIdx]
  const font = FONT_OPTIONS[fontIdx]
  useSettings({
    text: text || 'TYPE...', damage: intensity, size: fontSize, font: font.value.replaceAll("'", ''),
    color: theme.color, split: [theme.glitch1, theme.glitch2], background: theme.bg,
  })

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width
    const h = canvas.height
    timeRef.current++
    const t = timeRef.current
    const intFactor = intensity / 100

    // Clear
    ctx.fillStyle = theme.bg
    ctx.fillRect(0, 0, w, h)

    // Scanlines
    if (theme.scanline) {
      ctx.fillStyle = 'rgba(0,0,0,0.15)'
      for (let y = 0; y < h; y += 3) {
        ctx.fillRect(0, y, w, 1)
      }
    }

    const displayText = text || 'TYPE...'
    ctx.font = `bold ${fontSize}px ${font.value}`
    // Long or large text shrinks to stay inside the frame
    const fit = (w - 32) / ctx.measureText(displayText).width
    if (fit < 1) ctx.font = `bold ${Math.floor(fontSize * fit)}px ${font.value}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    if (glitching && Math.random() < 0.1 * intFactor) {
      // Glitch frame — RGB split
      const offsetX = (Math.random() - 0.5) * 20 * intFactor
      const offsetY = (Math.random() - 0.5) * 10 * intFactor

      // Red channel
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = theme.glitch1 + '88'
      ctx.fillText(displayText, w / 2 + offsetX, h / 2 + offsetY)

      // Cyan channel
      ctx.fillStyle = theme.glitch2 + '88'
      ctx.fillText(displayText, w / 2 - offsetX, h / 2 - offsetY)

      ctx.globalCompositeOperation = 'source-over'

      // Slice effect
      if (Math.random() < 0.3 * intFactor) {
        const sliceY = Math.random() * h
        const sliceH = 5 + Math.random() * 30 * intFactor
        const sliceOffset = (Math.random() - 0.5) * 40 * intFactor
        const imageData = ctx.getImageData(0, sliceY, w, sliceH)
        ctx.putImageData(imageData, sliceOffset, sliceY)
      }
    }

    // Main text
    ctx.fillStyle = theme.color
    ctx.shadowColor = theme.glitch1
    ctx.shadowBlur = glitching ? 4 + Math.sin(t * 0.1) * 3 * intFactor : 4
    ctx.fillText(displayText, w / 2, h / 2)
    ctx.shadowBlur = 0

    // Flicker bar
    if (glitching && Math.random() < 0.05 * intFactor) {
      const barY = Math.random() * h
      ctx.fillStyle = theme.glitch1 + '20'
      ctx.fillRect(0, barY, w, 2 + Math.random() * 8)
    }

    // Static noise
    if (glitching && intFactor > 0.3) {
      const noiseAmount = Math.floor(50 * intFactor)
      for (let i = 0; i < noiseAmount; i++) {
        const x = Math.random() * w
        const y = Math.random() * h
        const brightness = Math.random() * 255
        ctx.fillStyle = `rgba(${brightness},${brightness},${brightness},${0.05 * intFactor})`
        ctx.fillRect(x, y, 1 + Math.random() * 2, 1)
      }
    }

    // VHS tracking lines
    if (glitching && intFactor > 0.5 && Math.random() < 0.02) {
      const trackY = (t * 2) % h
      ctx.fillStyle = 'rgba(255,255,255,0.03)'
      ctx.fillRect(0, trackY, w, 20)
    }

    animRef.current = requestAnimationFrame(draw)
  }, [text, intensity, fontSize, font, theme, glitching])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const handleResize = () => fit(canvas)
    handleResize()
    window.addEventListener('resize', handleResize)
    animRef.current = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(animRef.current)
      window.removeEventListener('resize', handleResize)
    }
  }, [draw])

  return (
    <Deck
      side={
        <>
          <Words label="Your word" say={`${text.length}/20`} value={text} onChange={(v) => setText(v.toUpperCase())} maxLength={20} placeholder="Type something" />
          <Choice label="Look" options={THEMES.map((th, i) => ({ key: i, label: th.name, swatch: `linear-gradient(120deg, ${th.color} 45%, ${th.glitch1} 55%)` }))} value={themeIdx} onChange={setThemeIdx} cell={124} />
          <Choice label="Typeface" options={FONT_OPTIONS.map((f, i) => ({ key: i, label: f.name }))} value={fontIdx} onChange={setFontIdx} cell={124} />
          <Dial label="Damage" say={`${intensity}%`} min={0} max={100} value={intensity} onChange={setIntensity} />
          <Dial label="Size" say={`${fontSize} px`} min={24} max={200} value={fontSize} onChange={setFontSize} />
          <Act variant={glitching ? 'secondary' : 'primary'} onClick={() => setGlitching((g) => !g)}>{glitching ? 'Hold still' : 'Glitch again'}</Act>
        </>
      }
    >
      <Screen>
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      </Screen>
    </Deck>
  )
}

export default GlitchText

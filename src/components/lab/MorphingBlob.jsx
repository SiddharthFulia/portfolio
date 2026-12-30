import { useEffect, useRef, useState, useCallback } from 'react'
import { Choice, Deck, Dial, useSettings } from './kit'

// hues: seconds for a walk through all hues, 0 keeps the colours. hsl: the same colours, to walk with.
const PALETTES = [
  { key: 'prism',  label: 'Prism',  colors: ['#25e2f4', '#8c2bee', '#e830ab', '#0d7ff2'], hues: 36, hsl: [[185, 90, 55], [270, 85, 55], [320, 80, 55], [210, 90, 50]] },
  { key: 'sunset', label: 'Sunset', colors: ['#f59e0b', '#ec4899', '#f97316', '#a855f7'], hues: 0 },
  { key: 'ocean',  label: 'Ocean',  colors: ['#22d3ee', '#6366f1', '#14b8a6', '#0ea5e9'], hues: 0 },
  { key: 'orchid', label: 'Orchid', colors: ['#d946ef', '#8b5cf6', '#f472b6', '#6d28d9'], hues: 0 },
  { key: 'forest', label: 'Forest', colors: ['#34d399', '#0ea5e9', '#a3e635', '#059669'], hues: 0 },
  { key: 'ember',  label: 'Ember',  colors: ['#f97316', '#e11d48', '#fbbf24', '#be123c'], hues: 0 },
]

const ORBIT_LABELS = [
  'creative', 'design', 'motion', 'fluid', 'organic', 'vivid', 'dream', 'flow'
]

const BORDER_RADIUS_KEYFRAMES = [
  '30% 70% 70% 30% / 30% 30% 70% 70%',
  '50% 50% 30% 70% / 60% 40% 60% 40%',
  '70% 30% 50% 50% / 40% 60% 30% 70%',
  '40% 60% 60% 40% / 70% 30% 50% 50%',
  '60% 40% 30% 70% / 50% 50% 70% 30%',
  '35% 65% 45% 55% / 55% 45% 65% 35%',
]

function lerp(a, b, t) {
  return a + (b - a) * t
}

function parseBorderRadius(str) {
  const [horiz, vert] = str.split('/').map(s => s.trim())
  const h = horiz.split(' ').map(parseFloat)
  const v = vert.split(' ').map(parseFloat)
  return [...h, ...v] // 8 values
}

function interpolateBorderRadius(from, to, t) {
  const f = parseBorderRadius(from)
  const tgt = parseBorderRadius(to)
  const result = f.map((v, i) => lerp(v, tgt[i], t))
  return `${result[0]}% ${result[1]}% ${result[2]}% ${result[3]}% / ${result[4]}% ${result[5]}% ${result[6]}% ${result[7]}%`
}

const MorphingBlob = () => {
  const containerRef = useRef(null)
  const blobRef = useRef(null)
  const mouseRef = useRef({ x: 0.5, y: 0.5 })
  const animRef = useRef(null)
  const blobPos = useRef({ x: 0, y: 0 })
  // Fixed once per mount: the component re-renders every frame.
  const [motes] = useState(() =>
    Array.from({ length: 20 }, () => ({
      width: 2 + Math.random() * 3,
      height: 2 + Math.random() * 3,
      background: `rgba(${150 + Math.random() * 100}, ${180 + Math.random() * 75}, 255, ${0.15 + Math.random() * 0.25})`,
      left: `${10 + Math.random() * 80}%`,
      top: `${10 + Math.random() * 80}%`,
      duration: 6 + Math.random() * 8,
      animationDelay: `${-Math.random() * 6}s`,
    }))
  )
  const [palette, setPalette] = useState('prism')
  const [size, setSize] = useState(300)
  const [seconds, setSeconds] = useState(15)
  const { colors, hues, hsl } = PALETTES.find((p) => p.key === palette)
  useSettings({ colors, hues, size, seconds })
  const set = useRef(null) // for the loop below, which runs from the start to the end
  set.current = { colors, hues, hsl, seconds }
  const [labels, setLabels] = useState(() =>
    ORBIT_LABELS.map((text, i) => ({
      text,
      angle: (i / ORBIT_LABELS.length) * Math.PI * 2,
      radius: 220 + Math.random() * 40,
      speed: 0.15 + Math.random() * 0.15,
      size: 11 + Math.random() * 4,
    }))
  )

  const handleMouseMove = useCallback((e) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    mouseRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    }
  }, [])

  useEffect(() => {
    const blob = blobRef.current
    if (!blob) return

    let startTime = performance.now()
    let before = startTime
    let t = 0 // the shape it has: 0 to 1 is from the first to the second

    const animate = (now) => {
      // The first frame's timestamp can be a little earlier than performance.now().
      const elapsed = Math.max(0, now - startTime)
      const { colors, hues, hsl, seconds } = set.current
      t += Math.max(0, now - before) / (seconds * 1000) * BORDER_RADIUS_KEYFRAMES.length
      before = now

      // Morph border-radius
      const totalFrames = BORDER_RADIUS_KEYFRAMES.length
      const segment = t % totalFrames
      const fromIdx = Math.floor(segment) % totalFrames
      const toIdx = (fromIdx + 1) % totalFrames
      const segT = segment - Math.floor(segment)
      // Smooth easing
      const eased = segT * segT * (3 - 2 * segT)
      const br = interpolateBorderRadius(
        BORDER_RADIUS_KEYFRAMES[fromIdx],
        BORDER_RADIUS_KEYFRAMES[toIdx],
        eased
      )
      blob.style.borderRadius = br

      // Gradient rotation
      const gradAngle = (elapsed * 0.02) % 360
      const hueShift = hues ? (elapsed / hues / 1000 * 360) % 360 : 0
      const now4 = hues ? hsl.map(([h, s, l]) => `hsl(${(h + hueShift) % 360}, ${s}%, ${l}%)`) : colors
      blob.style.background = `linear-gradient(${gradAngle}deg, ${now4.join(', ')})`

      // Mouse follow with smooth damping
      const mx = mouseRef.current.x
      const my = mouseRef.current.y
      const targetX = (mx - 0.5) * 60
      const targetY = (my - 0.5) * 60
      blobPos.current.x = lerp(blobPos.current.x, targetX, 0.03)
      blobPos.current.y = lerp(blobPos.current.y, targetY, 0.03)

      // Subtle breathing scale
      const scale = 1 + Math.sin(elapsed * 0.001) * 0.05

      blob.style.transform = `translate(${blobPos.current.x}px, ${blobPos.current.y}px) scale(${scale})`

      // Update orbit labels
      setLabels(prev =>
        prev.map(l => ({
          ...l,
          angle: l.angle + l.speed * 0.016,
        }))
      )

      animRef.current = requestAnimationFrame(animate)
    }

    animRef.current = requestAnimationFrame(animate)
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [])

  const [a, b, c] = hues ? ['#06b6d4', '#8b5cf6', '#ec4899'] : colors
  return (
    <Deck
      side={
        <>
          <Choice label='Colours' options={PALETTES.map(({ key, label, colors: [x, y, z] }) => ({ key, label, swatch: `linear-gradient(135deg, ${x}, ${y}, ${z})` }))} value={palette} onChange={setPalette} cell={96} />
          <Dial label='Size' say={`${size} px`} min={160} max={340} step={10} value={size} onChange={setSize} />
          <Dial label='One round of shapes' say={`${seconds} s`} min={4} max={30} value={seconds} onChange={setSeconds} />
        </>
      }
    >
    <div
      ref={containerRef}
      onPointerMove={handleMouseMove}
      onPointerDown={handleMouseMove}
      className="lab-blob relative w-full h-full min-h-[500px] flex items-center justify-center overflow-hidden rounded-2xl touch-pan-y"
      style={{ background: 'radial-gradient(ellipse at center, #0a0a1a 0%, #030308 100%)' }}
    >
      {/* Ambient glow behind blob */}
      <div
        className="absolute rounded-full blur-3xl opacity-30 pointer-events-none"
        style={{
          width: 420,
          height: 420,
          background: `radial-gradient(circle, ${a} 0%, ${hues ? '#a855f7' : b} 40%, ${c} 70%, transparent 100%)`,
          animation: 'pulse 4s ease-in-out infinite',
        }}
      />

      {/* The morphing blob */}
      <div
        ref={blobRef}
        className="relative z-10 pointer-events-none"
        style={{
          width: size,
          height: size,
          borderRadius: BORDER_RADIUS_KEYFRAMES[0],
          boxShadow: `
            0 0 60px ${a}66,
            0 0 120px ${b}40,
            0 0 200px ${c}26,
            inset 0 0 80px rgba(255,255,255,0.05)
          `,
          transition: 'box-shadow 0.3s ease',
          willChange: 'transform, border-radius, background',
        }}
      />

      {/* Frosted glass overlay */}
      <div
        className="absolute z-20 rounded-3xl border pointer-events-none"
        style={{
          width: size + 40,
          height: size + 40,
          backdropFilter: 'blur(8px) saturate(1.4)',
          WebkitBackdropFilter: 'blur(8px) saturate(1.4)',
          background: 'rgba(255,255,255,0.03)',
          borderColor: 'rgba(255,255,255,0.08)',
          boxShadow: 'inset 0 0 30px rgba(255,255,255,0.02)',
        }}
      />

      {/* Orbiting labels */}
      {labels.map((l, i) => {
        const x = Math.cos(l.angle) * l.radius
        const y = Math.sin(l.angle) * l.radius
        const opacity = 0.6 + 0.35 * (0.5 + 0.5 * Math.sin(l.angle * 2))
        return (
          <span
            key={i}
            className="pointer-events-none absolute z-30 select-none font-medium"
            style={{
              left: '50%',
              top: '50%',
              transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
              fontSize: l.size * 1.5,
              color: `rgba(200, 210, 255, ${opacity})`,
              textShadow: `0 0 12px rgba(139,92,246,${opacity * 0.6})`,
              willChange: 'transform',
            }}
          >
            {l.text}
          </span>
        )
      })}

      {/* Small floating particles for depth */}
      {motes.map(({ duration, animationDelay, ...style }, i) => (
        <div
          key={`p-${i}`}
          className="absolute rounded-full pointer-events-none z-10"
          style={{ ...style, animation: `float-particle-${i % 4} ${duration}s ease-in-out ${animationDelay} infinite` }}
        />
      ))}

      {/* Keyframes injected via style tag */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.25; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(1.08); }
        }
        @keyframes float-particle-0 {
          0%, 100% { transform: translate(0, 0); opacity: 0.2; }
          50% { transform: translate(15px, -20px); opacity: 0.5; }
        }
        @keyframes float-particle-1 {
          0%, 100% { transform: translate(0, 0); opacity: 0.3; }
          50% { transform: translate(-20px, 12px); opacity: 0.5; }
        }
        @keyframes float-particle-2 {
          0%, 100% { transform: translate(0, 0); opacity: 0.15; }
          50% { transform: translate(10px, 18px); opacity: 0.45; }
        }
        @keyframes float-particle-3 {
          0%, 100% { transform: translate(0, 0); opacity: 0.25; }
          50% { transform: translate(-12px, -15px); opacity: 0.55; }
        }
      `}</style>
    </div>
    </Deck>
  )
}

export default MorphingBlob

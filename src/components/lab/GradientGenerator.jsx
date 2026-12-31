import { useState, useCallback } from 'react'
import { CloseOutlined, PlusOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import CopyButton from './CopyButton'
import { Act, Choice, Deck, Dial, Label, useSettings } from './kit'

const PRESETS = [
  { name: 'Sunset', colors: ['#ff6b6b', '#feca57', '#ff9ff3'], angle: 135 },
  { name: 'Ocean', colors: ['#0abde3', '#10ac84', '#01a3a4'], angle: 90 },
  { name: 'Aurora', colors: ['#a29bfe', '#6c5ce7', '#fd79a8'], angle: 180 },
  { name: 'Fire', colors: ['#e17055', '#d63031', '#fdcb6e'], angle: 45 },
  { name: 'Neon', colors: ['#00ff87', '#60efff', '#ff00e5'], angle: 120 },
  { name: 'Midnight', colors: ['#0c0c1d', '#1a1a4e', '#3d3d93'], angle: 160 },
]

// The native colour input only accepts #rrggbb.
const hslToHex = (h, s, l) => {
  const a = (s * Math.min(l, 100 - l)) / 10000
  const channel = n => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

const GradientGenerator = () => {
  const [colors, setColors] = useState(['#6366f1', '#ec4899', '#f59e0b'])
  const [angle, setAngle] = useState(135)
  const [gradType, setGradType] = useState('linear') // linear | radial | conic

  const addColor = () => {
    if (colors.length >= 6) return
    const hue = Math.floor(Math.random() * 360)
    setColors(prev => [...prev, hslToHex(hue, 70, 55)])
  }

  const removeColor = (i) => {
    if (colors.length <= 2) return
    setColors(prev => prev.filter((_, idx) => idx !== i))
  }

  const updateColor = (i, val) => {
    setColors(prev => prev.map((c, idx) => idx === i ? val : c))
  }

  const getGradientCSS = useCallback(() => {
    const stops = colors.join(', ')
    if (gradType === 'radial') return `radial-gradient(circle, ${stops})`
    if (gradType === 'conic') return `conic-gradient(from ${angle}deg, ${stops})`
    return `linear-gradient(${angle}deg, ${stops})`
  }, [colors, angle, gradType])

  const applyPreset = (preset) => {
    setColors([...preset.colors])
    setAngle(preset.angle)
  }

  const randomize = () => {
    const count = 2 + Math.floor(Math.random() * 3)
    const newColors = Array.from({ length: count }, () => {
      const h = Math.floor(Math.random() * 360)
      const s = 50 + Math.floor(Math.random() * 40)
      const l = 40 + Math.floor(Math.random() * 30)
      return hslToHex(h, s, l)
    })
    setColors(newColors)
    setAngle(Math.floor(Math.random() * 360))
  }

  const css = `background: ${getGradientCSS()};`
  useSettings({ gradient: getGradientCSS() })
  return (
    <Deck
      side={
        <>
          <Choice label="Kind" options={['linear', 'radial', 'conic'].map((k) => ({ key: k, label: k.charAt(0).toUpperCase() + k.slice(1) }))} value={gradType} onChange={setGradType} cell={80} />
          {gradType !== 'radial' && <Dial label={gradType === 'conic' ? 'Starts at' : 'Direction'} say={`${angle}°`} min={0} max={360} value={angle} onChange={setAngle} />}
          <div>
            <Label say={`${colors.length} of 6`}>Colours</Label>
            <ul className="space-y-2">
              {colors.map((c, i) => (
                <li key={i} className="flex items-center gap-3">
                  <input type="color" aria-label={`Colour ${i + 1}`} value={/^#[0-9a-f]{6}$/i.test(c) ? c : '#6366f1'} onChange={(e) => updateColor(i, e.target.value)} className="lab-ink h-12 w-12 shrink-0 cursor-pointer" />
                  <input type="text" aria-label={`Colour ${i + 1} as text`} value={c} spellCheck={false} onChange={(e) => updateColor(i, e.target.value)} className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-line-strong bg-bg px-4 font-mono text-base text-ink-1 focus:border-accent focus:outline-none" />
                  {colors.length > 2 && <Act variant="ghost" className="!w-12 !shrink-0 !px-0" icon={<CloseOutlined />} aria-label={`Remove colour ${i + 1}`} onClick={() => removeColor(i)} />}
                </li>
              ))}
            </ul>
            <Act className="mt-3 w-full" icon={<PlusOutlined />} onClick={addColor} disabled={colors.length >= 6}>Add colour</Act>
          </div>
          <Act onClick={randomize}>Surprise me</Act>
        </>
      }
    >
      <div className="flex h-full flex-col gap-5">
        <div className="lab-shot min-h-[300px] flex-1 rounded-2xl lg:min-h-[380px]" style={{ background: getGradientCSS() }} />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6" role="group" aria-label="Ready-made gradients">
          {PRESETS.map((p) => (
            <Button key={p.name} variant="bare" onClick={() => applyPreset(p)} className="group rounded-xl text-center text-[15px] font-medium text-ink-1">
              <span aria-hidden className="mb-2 block h-14 rounded-xl transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transform-none" style={{ background: `linear-gradient(${p.angle}deg, ${p.colors.join(', ')})` }} />
              {p.name}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-bg p-5">
          <code className="min-w-0 flex-1 basis-60 break-words font-mono text-[15px] leading-relaxed text-ink-1">{css}</code>
          <CopyButton getText={() => css} label="Copy CSS" />
        </div>
      </div>
    </Deck>
  )
}

export default GradientGenerator

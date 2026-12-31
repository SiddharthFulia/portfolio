import { useState, useCallback } from 'react'
import { PlusOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import CopyButton from './CopyButton'
import { Act, Choice, Deck, Dial, Ink, useSettings } from './kit'

const PRESETS = [
  { name: 'Soft Lift', shadows: [{ x: 0, y: 10, blur: 30, spread: -5, color: '#00000040', inset: false }] },
  { name: 'Hard Drop', shadows: [{ x: 8, y: 8, blur: 0, spread: 0, color: '#00000060', inset: false }] },
  { name: 'Neon Glow', shadows: [
    { x: 0, y: 0, blur: 10, spread: 0, color: '#22d3ee80', inset: false },
    { x: 0, y: 0, blur: 30, spread: 5, color: '#22d3ee40', inset: false },
    { x: 0, y: 0, blur: 60, spread: 10, color: '#22d3ee20', inset: false },
  ]},
  { name: 'Neumorphism', shadows: [
    { x: 8, y: 8, blur: 16, spread: 0, color: '#00000060', inset: false },
    { x: -8, y: -8, blur: 16, spread: 0, color: '#ffffff08', inset: false },
  ]},
  { name: 'Inner Light', shadows: [
    { x: 0, y: 0, blur: 20, spread: -5, color: '#a855f760', inset: true },
  ]},
  { name: 'Layered', shadows: [
    { x: 0, y: 1, blur: 2, spread: 0, color: '#00000020', inset: false },
    { x: 0, y: 4, blur: 8, spread: 0, color: '#00000018', inset: false },
    { x: 0, y: 12, blur: 24, spread: 0, color: '#00000012', inset: false },
    { x: 0, y: 24, blur: 48, spread: 0, color: '#0000000a', inset: false },
  ]},
]

const layerOf = (s) => `${s.inset ? 'inset ' : ''}${s.x}px ${s.y}px ${s.blur}px ${s.spread}px ${s.color}`
const cssOf = (shadows) => shadows.map(layerOf).join(',\n    ')

const DEFAULT_SHADOW = { x: 0, y: 8, blur: 24, spread: 0, color: '#22d3ee60', inset: false }

const ShadowGenerator = () => {
  const [shadows, setShadows] = useState([{ ...DEFAULT_SHADOW }])
  const [bgColor, setBgColor] = useState('#111827')
  const [boxColor, setBoxColor] = useState('#1f2937')
  const [borderRadius, setBorderRadius] = useState(16)
  const [boxSize, setBoxSize] = useState(180)
  const [picked, setPicked] = useState(0)

  const addShadow = () => {
    if (shadows.length >= 6) return
    setShadows(prev => [...prev, { ...DEFAULT_SHADOW, color: '#a855f740' }])
    setPicked(shadows.length)
  }

  const removeShadow = (i) => {
    if (shadows.length <= 1) return
    setShadows(prev => prev.filter((_, idx) => idx !== i))
    setPicked(Math.max(0, i - 1))
  }

  const updateShadow = (i, key, val) => {
    setShadows(prev => prev.map((s, idx) => idx === i ? { ...s, [key]: val } : s))
  }

  const getCSS = useCallback(() => cssOf(shadows), [shadows])

  const applyPreset = (preset) => {
    setShadows(preset.shadows.map(s => ({ ...s })))
    setPicked(0)
  }

  const css = `box-shadow: ${getCSS()};`
  useSettings({ shadows: shadows.map(layerOf), card: boxColor, behind: bgColor, corners: borderRadius, size: boxSize })
  const s = shadows[picked] ?? shadows[0]
  const set = (key) => (val) => updateShadow(picked, key, val)
  return (
    <Deck
      side={
        <>
          <div>
            <Choice label="Shadow" options={shadows.map((_, i) => ({ key: i, label: `No. ${i + 1}` }))} value={picked} onChange={setPicked} cell={84} />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Act icon={<PlusOutlined />} onClick={addShadow} disabled={shadows.length >= 6}>Add</Act>
              <Act variant="ghost" onClick={() => removeShadow(picked)} disabled={shadows.length < 2}>Remove</Act>
            </div>
          </div>
          <Dial label="Sideways" say={`${s.x} px`} min={-50} max={50} value={s.x} onChange={set('x')} />
          <Dial label="Down" say={`${s.y} px`} min={-50} max={50} value={s.y} onChange={set('y')} />
          <Dial label="Blur" say={`${s.blur} px`} min={0} max={100} value={s.blur} onChange={set('blur')} />
          <Dial label="Spread" say={`${s.spread} px`} min={-30} max={30} value={s.spread} onChange={set('spread')} />
          <div className="grid grid-cols-2 items-center gap-3">
            <Ink label="Colour" value={s.color.slice(0, 7)} onChange={(v) => updateShadow(picked, 'color', v + s.color.slice(7))} />
            <Act aria-pressed={s.inset} onClick={() => updateShadow(picked, 'inset', !s.inset)}>{s.inset ? 'Inside' : 'Outside'}</Act>
          </div>
        </>
      }
    >
      <div className="flex h-full flex-col gap-5">
        <div className="lab-shot grid min-h-[340px] flex-1 place-items-center rounded-2xl transition-colors duration-300" style={{ background: bgColor }}>
          <div
            className="transition-[width,height,background,border-radius,box-shadow] duration-300"
            style={{ width: boxSize, height: boxSize, background: boxColor, borderRadius, boxShadow: getCSS() }}
          />
        </div>
        <div className="grid items-center gap-x-8 gap-y-4 sm:grid-cols-2">
          <Dial label="Box size" say={`${boxSize} px`} min={80} max={260} value={boxSize} onChange={setBoxSize} />
          <Dial label="Corners" say={`${borderRadius} px`} min={0} max={130} value={borderRadius} onChange={setBorderRadius} />
          <Ink label="Behind it" value={bgColor} onChange={setBgColor} />
          <Ink label="The box" value={boxColor} onChange={setBoxColor} />
        </div>
        <div className="grid grid-cols-3 gap-3 min-[820px]:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6" role="group" aria-label="Ready-made shadows">
          {PRESETS.map((p) => (
            <Button key={p.name} variant="bare" onClick={() => applyPreset(p)} className="group rounded-xl text-center text-[15px] font-medium leading-tight text-ink-1 max-sm:text-[14px]">
              <span aria-hidden className="mb-2 grid h-20 place-items-center overflow-hidden rounded-xl" style={{ background: '#232b3b' }}>
                <span className="h-9 w-9 rounded-lg transition-transform duration-300 group-hover:scale-110 motion-reduce:transform-none" style={{ background: '#33405a', boxShadow: cssOf(p.shadows) }} />
              </span>
              {p.name}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-bg p-5">
          <code className="min-w-0 flex-1 basis-60 whitespace-pre-wrap break-words font-mono text-[15px] leading-relaxed text-ink-1">{css}</code>
          <CopyButton getText={() => css} label="Copy CSS" />
        </div>
      </div>
    </Deck>
  )
}

export default ShadowGenerator

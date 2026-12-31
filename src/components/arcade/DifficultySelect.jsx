// <DifficultySelect> — segmented control + optional custom-tunable panel.
//
// Renders a horizontal segmented picker for difficulty modes (Easy /
// Medium / Hard / Custom by convention, but any string array works).
// When the active mode is Custom AND a `customSchema` is provided, a
// small slider panel opens below so the player can tune individual
// gameplay parameters.
//
// Usage:
//   const [difficulty, setDifficulty] = useState('Medium')
//   const [customValues, setCustomValues] = useState({ paddleW: 90 })
//   <DifficultySelect
//     modes={['Easy','Medium','Hard','Custom']}
//     value={difficulty}
//     onChange={setDifficulty}
//     customSchema={{
//       paddleW: { label: 'Paddle width', min: 40, max: 200, step: 10, default: 90 },
//     }}
//     customValues={customValues}
//     onCustomChange={setCustomValues}
//   />
//
// Design choices (pass 3):
//   • The modes are the site's own switch (CategoryRail), in as many columns
//     as the narrow rail beside a game has room for.
//   • Custom panel uses the site's <Slider> primitive (accent="amber").
//     A setting that can only be 0 or 1 is a switch; its value stays a number.
//   • Below `lg` the panel is above the board and takes its room, so it folds
//     away: open right after Custom is picked, closed when the page is opened.
//   • On a phone held sideways there is no height to spare. The settings lie on
//     the board beside the levels, a second press on Custom or one on the board
//     puts them away. They are a dialog, so the keys and clocks of the games wait
//     as they do for the rules, and `onOverBoard` tells GameShell to pause.
//   • Slider changes are debounced only visually; caller receives every
//     update so games can live-tune where sensible.

import { memo, useEffect, useId, useState } from 'react'
import { Switch } from 'antd'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import CategoryRail from '../redesign/ui/CategoryRail'
import Button from '../ui/Button'
import Slider from '../ui/Slider'
import useSideways from './useSideways'
import useWide from './useWide'

// Its sliders are dear to draw: not again with every point somebody scores.
export default memo(function DifficultySelect({
  modes = ['Easy', 'Medium', 'Hard', 'Custom'],
  value,
  onChange,
  customSchema,
  customValues = {},
  onCustomChange,
  onOverBoard,      // (over, shut) => …; not shut when the phone was only turned upright
}) {
  const id = useId()
  const wide = useWide(), sideways = useSideways()
  const [open, setOpen] = useState(false)
  const setCustom = (key, v) => {
    if (!onCustomChange) return
    onCustomChange({ ...customValues, [key]: v })
  }

  const isCustom = value === 'Custom' && customSchema && Object.keys(customSchema).length > 0
  const pick = (m) => {
    if (sideways && isCustom && m === 'Custom') { setOpen(!open); return }
    setOpen(m === 'Custom')
    onChange?.(m)
  }
  const label = (m) => (sideways && isCustom && m === 'Custom'
    ? { label: <span className="flex items-center gap-1">{m}<SlidersHorizontal size={13} aria-hidden="true" /></span>, name: `${m}, ${open ? 'close' : 'open'} your settings` }
    : { label: m })

  const overBoard = sideways && isCustom && open
  useEffect(() => { onOverBoard?.(overBoard, !open) }, [overBoard]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!overBoard) return undefined
    const away = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', away)
    return () => window.removeEventListener('keydown', away)
  }, [overBoard])

  return (
    <div className="w-full">
      <CategoryRail
        small
        cell={52}
        label="Difficulty"
        value={value}
        onChange={pick}
        options={modes.map((m) => ({ key: m, ...label(m) }))}
      />

      {isCustom && !wide && !sideways && (
        <Button variant="subtle" className="mt-1 w-full !min-h-[44px]" aria-expanded={open} aria-controls={open ? `${id}-panel` : undefined} onClick={() => setOpen(!open)}>
          {open ? 'Close the settings' : 'Your settings'}
          <ChevronDown size={16} aria-hidden="true" className={`transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
        </Button>
      )}
      {/* Takes the press that puts the settings away, so it is no move in the game. */}
      {overBoard && <div aria-hidden="true" className="game-custom-away" onPointerDown={(e) => e.stopPropagation()} onClick={() => setOpen(false)} />}
      {isCustom && (sideways ? open : wide || open) && (
        <div id={`${id}-panel`} role={overBoard ? 'dialog' : undefined} aria-labelledby={overBoard ? `${id}-title` : undefined} className="game-custom mt-3 rounded-xl glass-surface px-4 py-3 space-y-3 max-lg:mt-1">
          {sideways && (
            <div className="flex items-center justify-between gap-3">
              <span id={`${id}-title`} className="text-sm font-semibold">Your settings</span>
              <Button variant="subtle" className="-mr-2 !min-h-[44px] !w-[44px]" aria-label="Close the settings" onClick={() => setOpen(false)}><X size={18} aria-hidden="true" /></Button>
            </div>
          )}
          {Object.entries(customSchema).map(([key, spec]) => {
            const v = customValues[key] ?? spec.default
            if (spec.min === 0 && spec.max === 1 && (spec.step ?? 1) === 1) {
              return (
                <div key={key} className="flex min-h-[44px] items-center justify-between gap-3">
                  <label htmlFor={`${id}-${key}`} className="flex-1 cursor-pointer py-3 text-xs leading-tight text-ink-2">{spec.label || key}</label>
                  <Switch id={`${id}-${key}`} checked={Number(v) === 1} onChange={(on) => setCustom(key, on ? 1 : 0)} />
                </div>
              )
            }
            return (
              <div key={key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,140px)] items-center gap-3">
                <span className="text-xs leading-tight text-ink-2">{spec.label || key}</span>
                <div className="flex items-center gap-2">
                  <Slider
                    accent="amber"
                    aria-label={spec.label || key}
                    min={spec.min}
                    max={spec.max}
                    step={spec.step || 1}
                    value={typeof v === 'number' ? v : Number(v)}
                    onChange={(nv) => setCustom(key, nv)}
                    className="flex-1"
                    tooltip={{ open: false }}
                  />
                  <span className="text-[11px] font-mono text-accent w-10 text-right tabular-nums">
                    {typeof v === 'number' ? (spec.step && spec.step < 1 ? v.toFixed(2) : v) : v}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
})

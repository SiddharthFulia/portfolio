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
//   • Slider changes are debounced only visually; caller receives every
//     update so games can live-tune where sensible.

import { useId } from 'react'
import { Switch } from 'antd'
import CategoryRail from '../redesign/ui/CategoryRail'
import Slider from '../ui/Slider'

export default function DifficultySelect({
  modes = ['Easy', 'Medium', 'Hard', 'Custom'],
  value,
  onChange,
  customSchema,
  customValues = {},
  onCustomChange,
}) {
  const id = useId()
  const setCustom = (key, v) => {
    if (!onCustomChange) return
    onCustomChange({ ...customValues, [key]: v })
  }

  const isCustom = value === 'Custom' && customSchema && Object.keys(customSchema).length > 0

  return (
    <div className="w-full">
      {/* Held sideways a phone leaves it 160 px: with less edge there are still two in a row. */}
      <CategoryRail
        small
        cell={52}
        className="[@media(max-height:540px)_and_(orientation:landscape)]:!p-[3px]"
        label="Difficulty"
        value={value}
        onChange={(m) => onChange?.(m)}
        options={modes.map((m) => ({ key: m, label: m }))}
      />

      {isCustom && (
        <div className="mt-3 rounded-xl glass-surface px-4 py-3 space-y-3">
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
}

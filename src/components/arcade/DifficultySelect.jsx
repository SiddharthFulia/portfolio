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
// Design choices (pass 2):
//   • Glass segmented pill row — token classes only; the active segment
//     paints the brand gradient (var(--grad)) with accent-ink text.
//     Inside the GameShell dark island these resolve dark in both themes.
//   • Segments are ≥44px tall on touch viewports, compact from `sm:` up.
//   • Custom panel uses the site's <Slider> primitive (accent="amber").
//   • Slider changes are debounced only visually; caller receives every
//     update so games can live-tune where sensible.

import Slider from '../ui/Slider'

export default function DifficultySelect({
  modes = ['Easy', 'Medium', 'Hard', 'Custom'],
  value,
  onChange,
  customSchema,
  customValues = {},
  onCustomChange,
  compact = false,
}) {
  const setCustom = (key, v) => {
    if (!onCustomChange) return
    onCustomChange({ ...customValues, [key]: v })
  }

  const isCustom = value === 'Custom' && customSchema && Object.keys(customSchema).length > 0

  return (
    <div className="w-full">
      <div
        role="tablist"
        aria-label="Difficulty"
        className={`flex flex-wrap rounded-xl glass-surface p-1 gap-1 ${compact ? '' : 'w-full lg:w-auto'}`}
      >
        {modes.map((m) => {
          const active = m === value
          return (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange?.(m)}
              className={`min-h-[44px] flex-1 sm:min-h-0 px-2 sm:px-3 lg:px-1.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-200 ease-out active:scale-[0.97] motion-reduce:active:scale-100 motion-reduce:transition-none ${
                active
                  ? 'text-accent-ink shadow-subtle'
                  : 'text-ink-2 hover:text-ink-1 hover:bg-ink-1/5'
              }`}
              style={active ? { backgroundImage: 'var(--grad)' } : undefined}
            >
              {m}
            </button>
          )
        })}
      </div>

      {isCustom && (
        <div className="mt-3 rounded-xl glass-surface px-4 py-3 space-y-3">
          {Object.entries(customSchema).map(([key, spec]) => {
            const v = customValues[key] ?? spec.default
            return (
              <div key={key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,140px)] items-center gap-3">
                <label className="text-xs leading-tight text-ink-2">
                  {spec.label || key}
                </label>
                <div className="flex items-center gap-2">
                  <Slider
                    accent="amber"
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

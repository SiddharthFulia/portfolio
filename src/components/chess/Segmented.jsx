// Row of choices: the site's switch, with two house rules of the chess pages.
// Arrow keys only move the focus, Enter or Space picks: a pick may start
// another game. direct: arrow keys pick at once, where nothing can be lost.
// And a choice can be off for the variant on the board.
import CategoryRail from '../redesign/ui/CategoryRail'

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
export function stepFocus(e) {
  if (!STEP[e.key]) return
  e.preventDefault()
  const all = [...e.currentTarget.querySelectorAll('[role=radio]:not(:disabled)')].filter(el => !el.querySelector('[data-off]'))
  all[(all.indexOf(document.activeElement) + STEP[e.key] + all.length) % all.length]?.focus()
}
// Before the switch sees the key: it would pick at once.
const first = (e) => {
  if (!STEP[e.key] && e.key !== 'Home' && e.key !== 'End') return
  stepFocus(e)
  e.stopPropagation()
}

export default function Segmented({ options, value, onChange, label, cell = 52, direct = false, className = '' }) {
  return (
    <div onKeyDownCapture={direct ? undefined : first} className={className}>
      <CategoryRail
        small label={label} cell={cell} value={value}
        onChange={(key) => { if (!options.find(o => o.value === key)?.disabled) onChange(key) }}
        options={options.map(o => ({
          key: o.value, title: o.disabled ? 'Not in this variant' : o.title, wide: o.wide,
          label: (
            <span data-off={o.disabled || undefined} className="flex items-center gap-1.5 data-[off]:opacity-40">
              {o.icon && <span aria-hidden className="grid max-[379px]:hidden">{o.icon}</span>}
              <span>{o.label}</span>
            </span>
          ),
        }))}
      />
    </div>
  )
}

// Row of choices with one marker that slides to the active one.
import { useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const SPRING = { type: 'spring', stiffness: 520, damping: 40, mass: 0.8 }

// Arrow keys move between the choices of a radiogroup. They only move the focus,
// Enter or Space picks: a pick may start another game.
const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
export function stepFocus(e) {
  if (!STEP[e.key]) return
  e.preventDefault()
  const all = [...e.currentTarget.querySelectorAll('[role=radio]:not(:disabled)')]
  all[(all.indexOf(document.activeElement) + STEP[e.key] + all.length) % all.length]?.focus()
}

export default function Segmented({ options, value, onChange, label, className = '', size = 'md' }) {
  const id = useId()
  const still = useReducedMotion()
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={stepFocus} className={`flex rounded-xl bg-surface-2 p-1 ${className}`}>
      {options.map(o => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={o.disabled}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`relative flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 font-semibold transition-colors duration-150 disabled:opacity-40 [@media(pointer:coarse)]:min-h-[44px] ${
              size === 'sm' ? 'min-h-[32px] text-[12px]' : 'min-h-[36px] text-[13px]'
            } ${on ? 'text-accent-ink' : 'text-ink-2 enabled:hover:text-ink-1'}`}
          >
            {on && (
              <motion.span layoutId={still ? undefined : id} transition={SPRING}
                className="absolute inset-0 rounded-lg bg-accent shadow-[0_4px_14px_-6px_rgb(var(--accent-c)/0.8)]" aria-hidden />
            )}
            <span className="relative inline-flex items-center gap-1.5">
              {o.icon}
              <span>{o.label}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

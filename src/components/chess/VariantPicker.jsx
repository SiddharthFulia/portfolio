// Choosing one of the ten ways to play. Wide screens get a rail beside the
// board; smaller ones a button that opens the same list.
import { useState } from 'react'
import { Popover } from 'antd'
import { motion, useReducedMotion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import '../../styles/picked.css'
import { MODES, modeOf } from './variants'

const SPRING = { type: 'spring', stiffness: 460, damping: 38 }

function Item({ mode, active, onPick, layoutId }) {
  const { Icon } = mode
  return (
    <button
      type="button"
      onClick={() => onPick(mode.id)}
      aria-pressed={active}
      className={`group relative isolate flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[13px] font-semibold transition-colors [@media(pointer:coarse)]:min-h-[44px] ${
        active ? 'text-ink-1' : 'text-ink-2 hover:text-ink-1'
      }`}
    >
      {active && (
        <motion.span layoutId={layoutId} transition={SPRING} aria-hidden
          className="picked-glass absolute inset-0 -z-10 rounded-xl"
          style={{ '--pick': mode.hue, background: 'var(--picked)', boxShadow: 'inset 0 0 0 1px var(--picked-line), var(--picked-in)' }} />
      )}
      <span className="relative grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-transform duration-200 group-hover:scale-110"
        style={{ color: `color-mix(in srgb, ${mode.hue} 62%, rgb(var(--ink-1-c)))`, background: `color-mix(in srgb, ${mode.hue} 14%, transparent)` }}>
        <Icon size={16} strokeWidth={2.2} aria-hidden />
      </span>
      <span className="relative min-w-0 flex-1 leading-tight">{mode.label}</span>
    </button>
  )
}

export function VariantRail({ value, onChange }) {
  const still = useReducedMotion()
  return (
    <div role="group" aria-label="Variant" className="flex flex-col gap-0.5">
      {MODES.map(m => <Item key={m.id} mode={m} active={m.id === value} onPick={onChange} layoutId={still ? undefined : 'chess-variant'} />)}
    </div>
  )
}

export function VariantButton({ value, onChange, className = '' }) {
  const [open, setOpen] = useState(false)
  const mode = modeOf(value)
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement="bottomRight"
      arrow={false}
      content={(
        <div role="group" aria-label="Variant" className="gb-menu grid w-[min(320px,calc(100vw-48px))] grid-cols-2 gap-1">
          {MODES.map(m => <Item key={m.id} mode={m} active={m.id === value} onPick={(id) => { onChange(id); setOpen(false) }} />)}
        </div>
      )}
    >
      <button type="button" aria-expanded={open} aria-haspopup="true"
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line-strong bg-surface-1/70 px-3 text-[13px] font-semibold text-ink-1 transition-colors hover:border-accent/60 ${className}`}>
        <mode.Icon size={16} aria-hidden style={{ color: `color-mix(in srgb, ${mode.hue} 62%, rgb(var(--ink-1-c)))` }} />
        {mode.label}
        <ChevronDown size={15} aria-hidden className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
    </Popover>
  )
}

/** What makes this variant different, in a sentence or two. */
export function VariantRules({ value, className = '' }) {
  const mode = modeOf(value)
  return (
    <div key={value} className={`gb-rise ${className}`}>
      <p className="text-[13px] font-semibold text-ink-1">{mode.name}</p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{mode.rules}</p>
      {!mode.engine && mode.id !== 'offline' && (
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink-2">For two players: the engine does not play this one.</p>
      )}
    </div>
  )
}

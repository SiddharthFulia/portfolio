// Layout wrappers + small primitives shared by every topic page.
//
//   VisualiserSection   the stage: a VizPanel and a ControlsPanel
//   Steps               what moves the drawing, where it is not <StepControls>
//   Field, TextInput, Choice, Toggle, FormNote   the controls
//   Now, Facts, Fact, Legend, Chip, OperationLog what stands under the drawing

import { Children, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Switch } from 'antd'
import CategoryRail from '../redesign/ui/CategoryRail'
import Line from '../support/Line'
import StepControls, { SayPlace } from './StepControls'
import { TONE } from './tones'

/* ── Layout wrappers ─────────────────────────────────────── */

// One stage: the drawing on the left, what steers it on the right. Below `xl:`
// the controls come under the drawing. The words of the step (<Now>) and the step
// buttons are one block that stays on the screen with the drawing (topics.css).
//   wide   the drawing takes the full width, the controls stay below it
//   even   two drawings side by side
export function VisualiserSection({ wide = false, even = false, children }) {
  const [place, setPlace] = useState(null)
  const say = useMemo(() => ({ place, setPlace }), [place])
  return (
    <SayPlace.Provider value={say}>
    <section
      aria-label="Interactive visualiser"
      className={`topic-stage grid grid-cols-1 rounded-3xl bg-surface-1 shadow-[inset_0_0_0_1px_var(--line),0_40px_80px_-60px_rgb(0_0_0/0.7)] ${wide ? 'topic-wide' : even ? 'topic-even md:grid-cols-2' : ''}`}
    >
      {children}
    </section>
    <Line kind="algorithm" className="topic-after" />
    </SayPlace.Provider>
  )
}

// Phones: every button, field and switch in a panel is at least 44px tall.
const PANEL_TAP = [
  'max-md:[&_.ant-btn]:!min-h-[44px]',
  'max-md:[&_input[type=text]]:!min-h-[44px]',
  'max-md:[&_input[type=number]]:!min-h-[44px]',
  'max-md:[&_.ant-input-number-input]:!min-h-[44px]',
  "max-md:[&_.ant-switch]:after:content-[''] max-md:[&_.ant-switch]:after:absolute",
  'max-md:[&_.ant-switch]:after:inset-x-0 max-md:[&_.ant-switch]:after:-inset-y-[11px]',
].join(' ')

export function VizPanel({ children, className = '' }) {
  return (
    <div className={`topic-viz min-w-0 overflow-hidden p-4 sm:p-7 ${PANEL_TAP} ${className}`}>
      {children}
    </div>
  )
}

export const Steps = ({ children }) => children

export function ControlsPanel({ children }) {
  const all = Children.toArray(children), steps = all.filter((c) => c.type === StepControls || c.type === Steps)
  return (
    <aside className="topic-side" aria-label="Controls">
      <div className={`topic-controls ${PANEL_TAP}`}>
        {steps.length > 0 && <div className="topic-player" data-own-corner>{steps}</div>}
        {all.length > steps.length && <div className="topic-fields">{all.filter((c) => !steps.includes(c))}</div>}
      </div>
    </aside>
  )
}

/* ── Form primitives ─────────────────────────────────────── */

// The controls inside a field are named after it for screen readers.
const FieldName = createContext(undefined)
export const useFieldName = () => useContext(FieldName)

//   quiet   the button beside the input already says what it does; the name is
//           for screen readers only
export function Field({ label, value, helper, quiet = false, children }) {
  return (
    <div role="group" aria-label={typeof label === 'string' ? label : undefined}>
      {label && !quiet && (
        <p className="mb-1.5 flex justify-between gap-3 text-sm font-medium text-ink-1">
          {label}{value != null && <span className="font-mono">{value}</span>}
        </p>
      )}
      <FieldName.Provider value={typeof label === 'string' ? label : undefined}>
        <div className="topic-field">{children}</div>
      </FieldName.Provider>
      {helper && <p className="mt-1.5 text-sm leading-snug text-ink-2">{helper}</p>}
    </div>
  )
}

// `name` stands inside the field, so it can still be read once it is filled in.
export function TextInput({ value, onChange, name, disabled = false, className = '', ...rest }) {
  const field = useFieldName()
  return (
    <label className={`topic-input flex min-h-[44px] min-w-0 items-center gap-2 rounded-xl border border-line-strong bg-ink-1/[0.03] px-3 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/30 ${disabled ? 'opacity-50' : ''} ${className}`}>
      {name && <span className="shrink-0 text-sm text-ink-2">{name}</span>}
      <input
        type="text"
        value={value ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        aria-label={[field, name].filter(Boolean).join(', ') || undefined}
        className="w-full min-w-0 self-stretch bg-transparent font-mono text-base text-ink-1 outline-none"
        {...rest}
      />
    </label>
  )
}

// One of a few: options as [key, label].
export function Choice({ options, value, onChange, label, cell = 118 }) {
  const field = useFieldName()
  return (
    <CategoryRail
      label={label ?? field} marks={false} small cell={cell}
      options={options.map(([key, text]) => ({ key, label: text }))}
      value={value} onChange={onChange}
    />
  )
}

export function Toggle({ label, value, onChange, helper }) {
  return (
    <label className="block cursor-pointer">
      <span className="flex min-h-[44px] items-center justify-between gap-4 text-sm font-medium text-ink-1">
        {label}<Switch checked={value} onChange={onChange} aria-label={label} />
      </span>
      {helper && <span className="block text-sm leading-snug text-ink-2">{helper}</span>}
    </label>
  )
}


// One-line reason why an input was not accepted.
export function FormNote({ children }) {
  if (!children) return null
  return (
    <p role="status" className="text-sm leading-snug text-[color-mix(in_srgb,var(--rose)_55%,rgb(var(--ink-1-c)))]">
      {children}
    </p>
  )
}

/* ── Chip — tag pill in a themed colour ──────────────────── */

/* ── Under the drawing ───────────────────────────────────── */

const HUES = {
  amber: 'var(--accent)', cyan: 'var(--cat-eng)', rose: 'var(--rose)', fuchsia: 'var(--fuchsia)',
  emerald: 'var(--cat-game)', violet: 'var(--cat-sim)', gray: 'rgb(var(--ink-3-c))',
}

// What a colour in the drawing means.
export function Legend({ children }) {
  return <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2">{children}</div>
}
export function Chip({ tone = 'amber', children }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink-1">
      <i aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: HUES[tone] ?? HUES.amber }} />
      {children}
    </span>
  )
}

// What the current step does, in words. Stands with the step buttons, if there are any.
export function Now({ children, err = false }) {
  const place = useContext(SayPlace)?.place
  if (place) return createPortal(<p className={err ? TONE.rose : undefined}>{children}</p>, place)
  return <p className={`mx-auto mt-5 min-h-[3.2em] max-w-[60ch] text-center text-body font-medium sm:min-h-[1.6em] ${err ? TONE.rose : 'text-ink-1'}`}>{children}</p>
}

// Heading of one of two algorithms that run side by side.
export function Lane({ name, step, of }) {
  return (
    <p className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
      <b className="text-h3 font-semibold">{name}</b>
      <span className="text-sm text-ink-2">step {step + 1} of {of}</span>
    </p>
  )
}

// A row of names that fills up, such as the visiting order. `slots` keeps the
// room for all of them from the start, so nothing below moves.
export function Row({ label, items = [], slots = 0, tone = 'amber' }) {
  const hue = HUES[tone] ?? HUES.amber
  return (
    <div className="mt-4 min-w-0">
      <p className="mb-1.5 text-sm text-ink-2">{label}</p>
      <ul className="flex min-h-[32px] flex-wrap gap-1">
        {Array.from({ length: Math.max(slots, items.length) }, (_, i) => (
          <li
            key={i}
            className="grid h-8 min-w-[30px] place-items-center rounded-lg px-1.5 font-mono text-sm text-ink-1 transition-colors duration-200"
            style={{ background: i < items.length ? `color-mix(in srgb, ${hue} 24%, transparent)` : 'rgb(var(--ink-1-c) / 0.05)' }}
          >
            {items[i]}
          </li>
        ))}
      </ul>
    </div>
  )
}

// Numbers worth reading: <Facts><Fact label="Sets">5</Fact></Facts>
export function Facts({ children }) {
  return <dl className="mt-5 flex flex-wrap justify-center gap-x-10 gap-y-3 text-center">{children}</dl>
}
export function Fact({ label, tone, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className={`mt-0.5 break-words font-mono text-xl font-medium ${TONE[tone] ?? 'text-ink-1'}`}>{children}</dd>
    </div>
  )
}


/* ── OperationLog — scrolling frame message history ──────── */

// Auto-scrolls the active row into view when `activeFrame` changes.
// Used mostly under stack / linked-list / hash-table visualisers where
// each step has a plain-English "what just happened" line.
export function OperationLog({ frames = [], activeFrame = 0 }) {
  const listRef = useRef(null)
  const rowRefs = useRef({})

  // Moves the list only: scrollIntoView would pull the whole page back here.
  useEffect(() => {
    const list = listRef.current
    const row = rowRefs.current[activeFrame]
    if (!row || !list) return
    const top = row.offsetTop - list.offsetTop
    if (top < list.scrollTop || top + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: top - list.clientHeight / 2, behavior: 'smooth' })
    }
  }, [activeFrame])

  // One line says no more than the text under the drawing already does.
  if (frames.length < 2) return null

  return (
    <div
      ref={listRef}
      className="topic-log mx-auto mt-5 max-w-[640px] overflow-y-auto rounded-2xl bg-bg/70 py-2 text-sm"
      style={{ maxHeight: 190 }}
      data-lenis-prevent
      tabIndex={0}
      role="log"
      aria-label="What happened, step by step"
    >
      {frames.map((f, i) => {
        const active = i === activeFrame
        const err = f?.err === true || f?.ok === false
        return (
          <div
            key={i}
            ref={(el) => { rowRefs.current[i] = el }}
            className={`flex items-baseline gap-3 px-4 py-1.5 transition-colors duration-150 ${
              active ? 'bg-accent/10 font-medium text-ink-1' : err ? 'text-[color-mix(in_srgb,var(--rose)_70%,rgb(var(--ink-1-c)))]' : i < activeFrame ? 'text-ink-2' : 'text-ink-3'
            }`}
          >
            <span className={`w-5 shrink-0 text-right ${active ? 'text-accent' : 'text-ink-3'}`}>{i + 1}</span>
            <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{f?.msg ?? ''}</span>
          </div>
        )
      })}
    </div>
  )
}

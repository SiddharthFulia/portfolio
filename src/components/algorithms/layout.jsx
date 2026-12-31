// Layout wrappers + small primitives shared by every topic page.
//
//   VisualiserSection   the stage: a VizPanel and a ControlsPanel
//   Steps               what moves the drawing, where it is not <StepControls>
//   Field, TextInput, Choice, Toggle, FormNote   the controls
//   Now, Facts, Fact, Legend, Chip what stands under the drawing
//   Sides, Lane         two or three drawings that run side by side

import { Children, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Switch } from 'antd'
import CategoryRail from '../redesign/ui/CategoryRail'
import Line from '../support/Line'
import useMedia from '../../hooks/useMedia'
import StepControls, { SayPlace, longest } from './StepControls'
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

// Buttons of a stage without single steps, such as a race. They stand where the step buttons would.
export function Steps({ children }) {
  const setPlace = useContext(SayPlace)?.setPlace
  return <><div className="topic-say"><div ref={setPlace} /></div>{children}</>
}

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

/** Upright phone: a drawing takes fewer units of width there, so that its text stays large enough to read. */
export const usePhone = () => useMedia('(max-width: 639.98px)')
/** A phone held sideways: the drawing keeps its width, only its text grows. */
export const useSideways = () => useMedia('(min-width: 640px) and (max-width: 1099px) and (max-height: 500px)')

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
  return <div className="topic-legend mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2">{children}</div>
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
//   name   whose words they are, where two run side by side
//   of     all steps with their `msg`, if the step buttons do not know them: the longest gets its room from the start
export function Now({ name, of, children, err = false }) {
  const place = useContext(SayPlace)?.place
  const rooms = useMemo(() => longest(of?.map((f) => f.msg)), [of])
  if (place) {
    const who = name && <b>{name}: </b>
    return createPortal(<div className="topic-now">{rooms.map((s) => <p key={s} aria-hidden className="topic-room">{who}{s}</p>)}<p className={err ? TONE.rose : undefined}>{who}{children}</p></div>, place)
  }
  return <p className={`mx-auto mt-5 min-h-[3.2em] max-w-[60ch] text-center text-body font-medium sm:min-h-[1.6em] ${err ? TONE.rose : 'text-ink-1'}`}>{children}</p>
}

// Two or three that run side by side. On a phone they share one place and you choose
// which one you see. The steps go on for all of them, so you can change at any step.
export function Sides({ names, children }) {
  const all = Children.toArray(children), [at, setAt] = useState(0)
  const one = useMedia(all.length > 2 ? '(max-width: 767px), (max-width: 1099px) and (max-height: 500px)' : '(max-width: 767px)')
  if (!one) return <div className={`grid gap-y-8 ${all.length > 2 ? 'grid-cols-3 gap-x-6' : 'grid-cols-2 gap-x-12'} [&>*]:min-w-0`}>{all}</div>
  return (
    <div className="topic-one">
      <div className="mb-3"><Choice label="Shown" options={names.map((n, i) => [i, n])} value={at} onChange={setAt} cell={96} /></div>
      {all[at]}
    </div>
  )
}

// Heading of one of the algorithms that run side by side.
export function Lane({ name, step, of }) {
  return (
    <p className="topic-lane mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
      <b className="text-h3 font-semibold">{name}</b>
      <span className="text-sm tabular-nums text-ink-2">{`${step + 1}`.padStart(`${of}`.length, '\u2007')} of {of}</span>
    </p>
  )
}

// A row of names that fills up, such as the visiting order. `slots` keeps the
// room for all of them from the start, so nothing below moves.
export function Row({ label, items = [], slots = 0, tone = 'amber' }) {
  const hue = HUES[tone] ?? HUES.amber
  return (
    <div className="topic-row mt-4 min-w-0">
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

// A table of cells. Up to 13 columns fit on a phone; a wider one follows the cell with `data-at`,
// whenever `at` changes.
export function CellTable({ label, columns, at, children }) {
  const box = useRef(null)
  useEffect(() => {
    const el = box.current, cell = el.querySelector('[data-at]')
    if (cell && el.scrollWidth > el.clientWidth + 1) el.scrollTo({ left: cell.offsetLeft - el.clientWidth / 2 })
  }, [at])
  return (
    <div ref={box} className="overflow-x-auto pb-1" tabIndex={0} role="region" aria-label={label}>
      <table className={`cell-table ${columns > 7 && columns < 14 ? 'cell-tight' : ''}`}>{children}</table>
    </div>
  )
}

// Numbers worth reading: <Facts><Fact label="Sets">5</Fact></Facts>
export function Facts({ children }) {
  return <dl className="topic-facts mt-5 flex flex-wrap justify-center gap-x-10 gap-y-3 text-center">{children}</dl>
}
export function Fact({ label, tone, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className={`mt-0.5 break-words font-mono text-xl font-medium ${TONE[tone] ?? 'text-ink-1'}`}>{children}</dd>
    </div>
  )
}

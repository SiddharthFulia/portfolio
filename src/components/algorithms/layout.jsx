// Layout wrappers + small primitives shared by every topic page.
//
// VisualiserSection — the two-column band between the hero and the
//   explainer. Wraps a <VizPanel> + <ControlsPanel>.
// VizPanel          — the big animated canvas / stack / grid on the left.
// ControlsPanel     — the parameter surface on the right (form + buttons).
// Field             — labelled slot with a helper line under it.
// TextInput         — bare-bones text input styled to match antd dark.
// FormNote          — one-line reason why an input was not accepted.
// Chip              — small colour-tinted tag.
// OperationLog      — auto-scrolling list of frame messages, active row
//                     highlighted amber.
//
// Panel titles are bold. No leading em-dash. Mobile stacks in a single
// column under `xl:`.

import { useEffect, useRef } from 'react'

/* ── Layout wrappers ─────────────────────────────────────── */

// Two-column split kicks in at `xl:` (1280px+) so mid-range laptop widths
// (1024–1279px) get the full-width single column instead of a squeezed
// ~320px control rail that clips long chip legends. On xl+ the rail
// takes `minmax(300px, 360px)` — always wide enough to fit
// two full uppercase chips per row without truncation.
export function VisualiserSection({ children, className = '' }) {
  return (
    <section
      aria-label="Interactive visualiser"
      className={`grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] gap-4 xl:gap-6 my-6 ${className}`}
    >
      {children}
    </section>
  )
}

// Phones: every button, field and switch in a panel is at least 44px tall.
const PANEL_TAP = [
  'max-md:[&_.ant-btn]:!min-h-[44px]',
  'max-md:[&_input[type=text]]:!min-h-[44px]',
  'max-md:[&_input[type=number]]:!min-h-[44px]',
  'max-md:[&_.ant-input-number-input]:!min-h-[44px]',
  'max-md:[&_.ant-segmented-item-label]:!min-h-[44px]',
  'max-md:[&_.ant-segmented-item-label]:!flex max-md:[&_.ant-segmented-item-label]:!items-center max-md:[&_.ant-segmented-item-label]:!justify-center',
  "max-md:[&_.ant-switch]:after:content-[''] max-md:[&_.ant-switch]:after:absolute",
  'max-md:[&_.ant-switch]:after:inset-x-0 max-md:[&_.ant-switch]:after:-inset-y-[11px]',
].join(' ')

export function VizPanel({ children, title, legend, className = '' }) {
  return (
    <div className={`luxe-card rounded-2xl border border-line bg-ink-1/[0.02] p-4 sm:p-5 min-w-0 overflow-hidden ${PANEL_TAP} ${className}`}>
      {(title || legend) && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-ink-1/[0.06]">
          {title && <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-accent min-w-0 break-words">{title}</p>}
          {legend && <div className="text-[10px] font-mono text-ink-3 min-w-0 break-words">{legend}</div>}
        </div>
      )}
      {children}
    </div>
  )
}

export function ControlsPanel({ children, title = 'Controls', className = '' }) {
  return (
    // `sticky` sits here and not on the card: .luxe-card sets position:
    // relative, which would win and push the panel over the next section.
    <aside className={`min-w-0 xl:sticky xl:top-20 xl:self-start ${className}`}>
      <div className={`luxe-card rounded-2xl border border-line bg-ink-1/[0.02] p-4 sm:p-5 space-y-3 min-w-0 overflow-hidden ${PANEL_TAP}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 mb-1 border-b border-ink-1/[0.06]">
          <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-accent min-w-0 break-words">{title}</p>
          <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-ink-3 whitespace-nowrap">Panel</span>
        </div>
        {children}
      </div>
    </aside>
  )
}

/* ── Form primitives ─────────────────────────────────────── */

export function Field({ label, helper, children, className = '' }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-[10.5px] font-bold text-ink-1 uppercase tracking-[0.14em]">
          {label}
        </label>
      )}
      {children}
      {helper && (
        <p className="text-[11px] text-ink-3 leading-snug mt-1">{helper}</p>
      )}
    </div>
  )
}

// Ultra-thin text input styled for the algorithms theme.
// Used sparingly — for things like "insert 42 at index 3" fields.
// Prefer antd <InputNumber /> for numeric inputs on more complex pages.
export function TextInput({ value, onChange, placeholder, type = 'text', disabled = false, className = '', ...rest }) {
  return (
    <input
      type={type}
      value={value ?? ''}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      className={`w-full px-2.5 py-1.5 rounded-md bg-ink-1/[0.03] border border-line text-ink-1 text-sm font-mono placeholder:text-ink-3 focus:outline-none focus:border-accent/60 focus:ring-1 focus:ring-accent/30 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...rest}
    />
  )
}

// One-line reason why an input was not accepted.
export function FormNote({ children }) {
  if (!children) return null
  return (
    <p role="status" className="text-[11px] leading-snug text-[color-mix(in_srgb,var(--rose)_55%,rgb(var(--ink-1-c)))]">
      {children}
    </p>
  )
}

/* ── Chip — tag pill in a themed colour ──────────────────── */

const CHIP_TONES = {
  amber:   'bg-accent/10 text-accent border-accent/30',
  cyan:    'bg-[color-mix(in_srgb,var(--cat-eng)_12%,transparent)] text-[color-mix(in_srgb,var(--cat-eng)_55%,rgb(var(--ink-1-c)))] border-[color-mix(in_srgb,var(--cat-eng)_30%,transparent)]',
  rose:    'bg-[color-mix(in_srgb,var(--rose)_12%,transparent)] text-[color-mix(in_srgb,var(--rose)_55%,rgb(var(--ink-1-c)))] border-[color-mix(in_srgb,var(--rose)_30%,transparent)]',
  fuchsia: 'bg-[color-mix(in_srgb,var(--fuchsia)_12%,transparent)] text-[color-mix(in_srgb,var(--fuchsia)_55%,rgb(var(--ink-1-c)))] border-[color-mix(in_srgb,var(--fuchsia)_30%,transparent)]',
  emerald: 'bg-[color-mix(in_srgb,var(--cat-game)_12%,transparent)] text-[color-mix(in_srgb,var(--cat-game)_55%,rgb(var(--ink-1-c)))] border-[color-mix(in_srgb,var(--cat-game)_30%,transparent)]',
  violet:  'bg-[color-mix(in_srgb,var(--cat-sim)_12%,transparent)] text-[color-mix(in_srgb,var(--cat-sim)_55%,rgb(var(--ink-1-c)))] border-[color-mix(in_srgb,var(--cat-sim)_30%,transparent)]',
  gray:    'bg-ink-1/[0.04] text-ink-2 border-line',
  neutral: 'bg-ink-1/[0.04] text-ink-2 border-line',
}

// `max-w-full` + `break-words` fallback: if a single chip ever grows
// past its container (e.g. a narrow sidebar at 1024px), the label
// wraps internally instead of clipping under the panel edge.
export function Chip({ tone = 'gray', children, className = '' }) {
  const t = CHIP_TONES[tone] || CHIP_TONES.gray
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full border max-w-full break-words ${t} ${className}`}>
      {children}
    </span>
  )
}

/* ── OperationLog — scrolling frame message history ──────── */

// Auto-scrolls the active row into view when `activeFrame` changes.
// Used mostly under stack / linked-list / hash-table visualisers where
// each step has a plain-English "what just happened" line.
export function OperationLog({ frames = [], activeFrame = 0, maxHeight = 160, className = '' }) {
  const listRef = useRef(null)
  const rowRefs = useRef({})

  useEffect(() => {
    const row = rowRefs.current[activeFrame]
    if (!row || !listRef.current) return
    const listRect = listRef.current.getBoundingClientRect()
    const rowRect = row.getBoundingClientRect()
    if (rowRect.top < listRect.top || rowRect.bottom > listRect.bottom) {
      row.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [activeFrame])

  if (!frames.length) return null

  return (
    <div
      ref={listRef}
      className={`rounded-lg border border-line bg-surface-2/70 overflow-y-auto text-[11px] font-mono ${className}`}
      style={{ maxHeight }}
      aria-label="Operation log"
    >
      {frames.map((f, i) => {
        const active = i === activeFrame
        const err = f?.err === true || f?.ok === false
        return (
          <div
            key={i}
            ref={(el) => { rowRefs.current[i] = el }}
            className={`flex items-baseline gap-2 px-3 py-1 border-l-2 transition-colors duration-150 ${
              active
                ? 'bg-accent/10 border-accent text-ink-1'
                : err
                  ? 'border-[color-mix(in_srgb,var(--rose)_40%,transparent)] text-[var(--rose)]'
                  : 'border-transparent text-ink-2'
            }`}
          >
            <span className={`shrink-0 w-6 text-right ${active ? 'text-accent' : 'text-ink-3'}`}>
              {i}
            </span>
            <span className="flex-1 whitespace-pre-wrap break-words">
              {f?.msg ?? ''}
            </span>
          </div>
        )
      })}
    </div>
  )
}

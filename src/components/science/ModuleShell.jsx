// ModuleShell: the parts every /science/:module page is built from (the
// /explore/:module pages borrow a few).
//
//   <ModuleHero title="Space *weather*" subtitle="…" updated={date} loading={loading}
//     facts={[{ label: 'solar flares', value: 326 }]} />
//   <Stage label="The Sun today" className="aspect-video">…</Stage>
//
// Stage        the dark frame for the picture, map or drawing a page is about
// StageWait    fills a stage while its data is on the way, at its final size
// Notice       "nothing here" and "did not load", with a way on
// SearchField  the one search box; DayBar: older, date, newer in one control
// Dialog       picture on the left, words on the right

import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { LuxeLoader } from '../loaders'
import { Overlay, Roll } from '../redesign/motion'
import SplitHeading from '../redesign/motion/SplitHeading'
import { Button } from '../ui'
import './science.css'

const timeOf = (date) => date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

/* ── Accent styles — theme tokens only. Six hue variants (literal class
 *    strings so Tailwind JIT keeps them) aliased onto the eleven legacy
 *    tone keys so every module's accentFor('cyan') call still works. ── */
const HUE_ACCENT = { bar: 'bg-accent', dot: 'bg-accent', ring: 'hover:border-accent/50', ico: 'text-accent', pill: 'text-accent bg-accent/10 border-accent/30', grad: 'text-grad' }
const HUE_AI     = { bar: 'bg-[var(--cat-ai)]',   dot: 'bg-[var(--cat-ai)]',   ring: 'hover:border-[color-mix(in_srgb,var(--cat-ai)_50%,transparent)]',   ico: 'text-[var(--cat-ai)]',   pill: 'text-[var(--cat-ai)] bg-[color-mix(in_srgb,var(--cat-ai)_12%,transparent)] border-[color-mix(in_srgb,var(--cat-ai)_30%,transparent)]',   grad: 'text-grad' }
const HUE_GAME   = { bar: 'bg-[var(--cat-game)]', dot: 'bg-[var(--cat-game)]', ring: 'hover:border-[color-mix(in_srgb,var(--cat-game)_50%,transparent)]', ico: 'text-[var(--cat-game)]', pill: 'text-[var(--cat-game)] bg-[color-mix(in_srgb,var(--cat-game)_12%,transparent)] border-[color-mix(in_srgb,var(--cat-game)_30%,transparent)]', grad: 'text-grad' }
const HUE_ENG    = { bar: 'bg-[var(--cat-eng)]',  dot: 'bg-[var(--cat-eng)]',  ring: 'hover:border-[color-mix(in_srgb,var(--cat-eng)_50%,transparent)]',  ico: 'text-[var(--cat-eng)]',  pill: 'text-[var(--cat-eng)] bg-[color-mix(in_srgb,var(--cat-eng)_12%,transparent)] border-[color-mix(in_srgb,var(--cat-eng)_30%,transparent)]',  grad: 'text-grad' }
const HUE_SIM    = { bar: 'bg-[var(--cat-sim)]',  dot: 'bg-[var(--cat-sim)]',  ring: 'hover:border-[color-mix(in_srgb,var(--cat-sim)_50%,transparent)]',  ico: 'text-[var(--cat-sim)]',  pill: 'text-[var(--cat-sim)] bg-[color-mix(in_srgb,var(--cat-sim)_12%,transparent)] border-[color-mix(in_srgb,var(--cat-sim)_30%,transparent)]',  grad: 'text-grad' }
const HUE_TOOL   = { bar: 'bg-[var(--cat-tool)]', dot: 'bg-[var(--cat-tool)]', ring: 'hover:border-[color-mix(in_srgb,var(--cat-tool)_50%,transparent)]', ico: 'text-[var(--cat-tool)]', pill: 'text-[var(--cat-tool)] bg-[color-mix(in_srgb,var(--cat-tool)_12%,transparent)] border-[color-mix(in_srgb,var(--cat-tool)_30%,transparent)]', grad: 'text-grad' }
const HUE_ROSE   = { bar: 'bg-[var(--rose)]',     dot: 'bg-[var(--rose)]',     ring: 'hover:border-[color-mix(in_srgb,var(--rose)_50%,transparent)]',     ico: 'text-[var(--rose)]',     pill: 'text-[var(--rose)] bg-[color-mix(in_srgb,var(--rose)_12%,transparent)] border-[color-mix(in_srgb,var(--rose)_30%,transparent)]',     grad: 'text-grad' }

const ACCENT = {
  amber:   HUE_ACCENT,
  orange:  HUE_AI,
  yellow:  HUE_AI,
  lime:    HUE_GAME,
  emerald: HUE_GAME,
  cyan:    HUE_ENG,
  sky:     HUE_ENG,
  blue:    HUE_ENG,
  violet:  HUE_SIM,
  rose:    HUE_TOOL,
  red:     HUE_ROSE,
}

export function accentFor(tone) { return ACCENT[tone] || ACCENT.cyan }

/* ── Stat card (matches Cosmos hub telemetry row) ── */
export function StatCard({ tone = 'cyan', label, icon, value, ctx, loading, live = true }) {
  const s = accentFor(tone)
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-line bg-surface-1/70 p-3 sm:p-4 h-full transition-colors ${s.ring}`}>
      {/* short while the feed is asked, full width once it has answered */}
      <div className={`absolute inset-x-0 top-0 h-0.5 ${s.bar} opacity-60 origin-left transition-transform duration-500 ease-out-expo motion-reduce:transition-none ${loading ? 'scale-x-[0.12]' : ''}`} />
      <div className="flex items-center gap-2 mb-1.5">
        {icon && <span className={s.ico}>{icon}</span>}
        <span className="text-[10px] uppercase tracking-widest text-ink-3 font-bold">{label}</span>
        {live && <span className={`ml-auto w-1.5 h-1.5 rounded-full ${s.dot} animate-pulse motion-reduce:animate-none`} title="live" />}
      </div>
      {loading ? (
        <div className='py-1'><LuxeLoader variant='cosmos' size='sm' /></div>
      ) : (
        <div className="text-ink-1 font-bold text-base sm:text-lg leading-tight truncate" title={typeof value === 'string' ? value : undefined}>{typeof value === 'string' || typeof value === 'number' ? <Roll value={value} /> : value ?? '—'}</div>
      )}
      {ctx && <div className="text-[10px] text-ink-3 mt-1 leading-snug break-words">{ctx}</div>}
    </div>
  )
}

/* "18.6 km/s": the number leads, its unit is smaller. */
function Figure({ value }) {
  const [, number, unit] = /^([\d.,]+)\s(\S+)$/.exec(value) || [null, value]
  return <><Roll value={number} />{unit && <span className="ml-1 text-[0.6em] tracking-normal text-ink-2">{unit}</span>}</>
}

/* ── A row of numbers, set in type instead of boxes ── */
export function Facts({ items, loading, className = '' }) {
  return (
    <dl className={`grid ${items.length === 4 ? 'grid-cols-2' : 'grid-cols-[repeat(3,auto)] justify-between'} gap-x-4 gap-y-5 sm:flex sm:flex-wrap sm:gap-x-0 ${className}`}>
      {items.map(({ label, value, title }) => (
        <div key={label} title={title} className="flex min-w-0 flex-col-reverse justify-end gap-2 sm:border-l sm:border-line-strong sm:px-6 sm:first:border-l-0 sm:first:pl-0 sm:last:pr-0">
          <dt className="text-sm leading-snug text-ink-2">{label}</dt>
          <dd className="min-h-[1.75rem] whitespace-nowrap text-[1.625rem] font-semibold leading-none tracking-tight tabular-nums text-ink-1 sm:min-h-[2rem] sm:text-[2rem]">
            {loading ? <span aria-hidden className="mo-sweep block h-7 w-20 rounded-lg bg-surface-2 sm:h-8" />
              : value == null ? <span aria-label="not known">–</span> : <Figure value={value} />}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/* ── The way back on the left, how fresh the page is on the right ── */
export function TopRow({ to = '/science', back = 'All feeds', children }) {
  return (
    <div className="mb-3 flex min-h-[44px] items-center justify-between gap-4 sm:mb-5">
      <Link to={to} className="-ml-2 inline-flex min-h-[44px] items-center gap-2 rounded-full px-2 text-body font-medium text-ink-2 transition-colors hover:text-ink-1">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        {back}
      </Link>
      {children}
    </div>
  )
}

/* ── Title, one line about the page, and its numbers ── */
export function ModuleHero({ title, subtitle, updated, live = true, facts = [], loading = false, to, back }) {
  return (
    <header>
      <TopRow to={to} back={back}>
        {live && (updated || loading) && (
          <p className="flex shrink-0 items-center gap-2 text-sm text-ink-2">
            <span aria-hidden className={`h-2 w-2 rounded-full ${updated ? 'bg-accent-emerald' : 'animate-pulse bg-accent motion-reduce:animate-none'}`} />
            {updated ? `Updated ${timeOf(updated)}` : 'Loading'}
          </p>
        )}
      </TopRow>
      <div className="grid gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <SplitHeading as="h1" className="text-[length:var(--fs-h1)] font-semibold leading-none tracking-[-0.035em] text-ink-1" text={title} />
          <p className="mt-4 max-w-2xl text-pretty text-body leading-relaxed text-ink-2">{subtitle}</p>
        </div>
        {facts.length > 0 && <Facts items={facts} loading={loading} />}
      </div>
    </header>
  )
}

/* ── The dark frame a page is about. Dark in both themes: it holds space. ── */
export function Stage({ label, className = '', children, ...rest }) {
  return (
    <section
      data-theme="dark"
      aria-label={label}
      className={`relative isolate overflow-hidden rounded-[24px] bg-[#05060a] text-ink-1 shadow-[0_0_0_1px_var(--line),0_30px_80px_-40px_rgb(0_0_0/0.8)] sm:rounded-[28px] ${className}`}
      {...rest}
    >
      {children}
    </section>
  )
}

export function StageWait({ children }) {
  return (
    <div role="status" className="mo-sweep absolute inset-0 flex items-end bg-surface-1 p-6 sm:p-8">
      <p className="text-body text-ink-2">{children}</p>
    </div>
  )
}

/* ── Filter, sort and preset rows (used across modules) ── */
export { default as FilterChips } from '../redesign/ui/CategoryRail'

/* ── Nothing here, or it did not load: says so and offers the way on ── */
export function Notice({ title, children, action, onAction, className = '' }) {
  return (
    <div className={`mo-unfold flex flex-col items-start gap-5 rounded-card bg-surface-1 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8 ${className}`}>
      <div className="min-w-0">
        <p className="text-lg font-semibold leading-snug text-ink-1">{title}</p>
        {children && <div className="mt-1.5 max-w-xl text-body text-ink-2">{children}</div>}
      </div>
      {action && <Button size="large" className="!min-h-[44px] !shrink-0 !rounded-full !px-6" onClick={onAction}>{action}</Button>}
    </div>
  )
}

export function FriendlyError({ error, onRetry, className }) {
  if (!error) return null
  const isRate = /rate limit|429/i.test(error)
  const isEmpty = /^No /.test(error) // the feed answered, it just has nothing for this query
  return (
    <div role="alert">
      <Notice
        className={className}
        title={isRate ? 'Too many requests right now' : isEmpty ? 'Nothing for that one' : 'This feed is not answering'}
        action={onRetry && !isEmpty ? 'Try again' : null}
        onAction={onRetry}
      >
        {isRate ? 'The source limits how often it can be asked. Wait half a minute, then try again.' : isEmpty ? `${error}. Try another one.` : 'It is usually back within a few minutes.'}
      </Notice>
    </div>
  )
}

/* ── Section heading, with something on the right if needed ── */
export function SectionHeader({ children, trailing, className = '' }) {
  return (
    <div className={`mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 ${className}`}>
      <h2 className="text-[1.4rem] font-semibold leading-tight tracking-tight text-ink-1 sm:text-[1.6rem]">{children}</h2>
      {trailing}
    </div>
  )
}

const ICON = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24', 'aria-hidden': true }

/* ── Search: asks while you type, Enter does not wait ── */
export function SearchField({ value, onChange, onSubmit, label, placeholder, children, className = '' }) {
  const input = useRef(null)
  return (
    <form
      role="search"
      onSubmit={(e) => { e.preventDefault(); onSubmit?.(value) }}
      className={`flex h-14 min-w-0 items-center rounded-2xl border border-line-strong bg-surface-1 pl-4 pr-1.5 text-ink-1 transition-[border-color,box-shadow] duration-200 focus-within:border-accent focus-within:shadow-[0_0_0_4px_rgb(var(--accent-c)/0.16)] ${className}`}
    >
      <svg {...ICON} className="h-5 w-5 shrink-0 text-ink-3"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
      <input
        ref={input}
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-base text-ink-1 !outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <Button variant="subtle" aria-label="Clear search" className="!min-h-[44px] !w-11 !shrink-0 !rounded-xl !p-0" onClick={() => { onChange(''); input.current.focus() }}>
          <svg {...ICON} className="mx-auto h-4 w-4"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </Button>
      )}
      {children}
    </form>
  )
}

/* ── Older, a date, newer: one control. Extra buttons stand beside it. ── */
export function DayBar({ value, min, max, label, onPick, older, newer, children, className = '' }) {
  const step = '!h-11 min-h-[44px] !w-11 !rounded-full !p-0'
  return (
    <div className={`flex max-w-full flex-wrap items-center gap-3 ${className}`}>
      <div className="flex max-w-full items-center rounded-full border border-line-strong bg-surface-1 p-1">
        <Button variant="subtle" aria-label="Day before" disabled={!older} onClick={() => onPick(older)} className={step}>
          <svg {...ICON} className="mx-auto h-5 w-5"><path d="m14 6-6 6 6 6" /></svg>
        </Button>
        <input
          type="date"
          value={value}
          min={min}
          max={max}
          onChange={(e) => e.target.value && onPick(e.target.value)}
          aria-label={label}
          className="h-11 min-w-0 rounded-full bg-transparent px-2 text-center text-[0.9375rem] font-medium tabular-nums text-ink-1"
        />
        <Button variant="subtle" aria-label="Day after" disabled={!newer} onClick={() => onPick(newer)} className={step}>
          <svg {...ICON} className="mx-auto h-5 w-5"><path d="m10 6 6 6-6 6" /></svg>
        </Button>
      </div>
      {children}
    </div>
  )
}

/** A labelled form field; `hint` sits under it in words. */
export function Field({ label, hint, className = '', children }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-2 block text-sm font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-2 block text-sm text-ink-2">{hint}</span>}
    </label>
  )
}
export const fieldClass = 'h-12 w-full min-w-0 rounded-xl border border-line-strong bg-surface-1 px-3.5 text-base tabular-nums text-ink-1 transition-[border-color] placeholder:text-ink-3 focus:border-accent'

const FOCUSABLE = 'a[href], button:not(:disabled), input, video[controls], [tabindex="0"]'

/** Keeps the keyboard inside an open dialog, Escape closes it, and the focus goes back where it was. */
export function useDialog(panel, onClose) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement
    panel.current.focus({ preventScroll: true })
    const onKey = (e) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab') return
      const all = [...panel.current.querySelectorAll(FOCUSABLE)]
      const end = e.shiftKey ? all[0] : all[all.length - 1]
      if (document.activeElement === end || !panel.current.contains(document.activeElement) || (e.shiftKey && document.activeElement === panel.current)) {
        e.preventDefault()
        ;(e.shiftKey ? all[all.length - 1] : all[0])?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); before?.focus?.({ preventScroll: true }) }
  }, [panel])
}

/* ── Picture on the left, words on the right; one above the other on phones ── */
export function Dialog({ label, onClose, picture, children }) {
  const panel = useRef(null)
  useDialog(panel, onClose)

  return (
    <Overlay>
      <div className="!mt-0 fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-3 sm:p-6" data-lenis-prevent onClick={onClose}>
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
          className={`relative grid max-h-[92dvh] w-full overflow-y-auto rounded-[24px] bg-surface-1 !outline-none ${picture ? 'max-w-6xl lg:h-[min(44rem,92dvh)] lg:grid-cols-[minmax(0,1.75fr)_minmax(20rem,1fr)] lg:overflow-hidden' : 'max-w-2xl'}`}
        >
          {picture && <div data-theme="dark" className="flex min-h-0 min-w-0 items-center justify-center overflow-hidden bg-black">{picture}</div>}
          <div className="min-h-0 space-y-4 p-6 sm:p-8 lg:overflow-y-auto" data-lenis-prevent>{children}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black"
          >
            <svg {...ICON} className="h-5 w-5"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      </div>
    </Overlay>
  )
}
/** The title of a dialog leaves room for the close button. */
export const dialogTitle = 'pr-12 text-2xl font-semibold leading-tight tracking-tight text-ink-1 lg:pr-10'
export const dialogPicture = 'max-h-[55dvh] w-full object-contain lg:h-full lg:max-h-full'

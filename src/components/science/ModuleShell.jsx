// ModuleShell — shared hero + telemetry chrome for every /science/:module page.
//
// Renders the premium hero strip (eyebrow with live pulse + last-sync time,
// gradient title, subtitle), then up to four telemetry stat cards, then any
// children (main content). Matches the Cosmos hub aesthetic used elsewhere
// (Chernobyl / Atoms / OsintHub playbook).
//
// Every module wraps itself in ModuleShell so the ScienceModule.jsx page
// just renders the raw title band and each module owns its own hero.

import { useMemo } from 'react'
import { LuxeLoader } from '../loaders'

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
      <div className={`absolute inset-x-0 top-0 h-0.5 ${s.bar} opacity-60`} />
      <div className="flex items-center gap-2 mb-1.5">
        {icon && <span className={s.ico}>{icon}</span>}
        <span className="text-[10px] uppercase tracking-widest text-ink-3 font-bold">{label}</span>
        {live && <span className={`ml-auto w-1.5 h-1.5 rounded-full ${s.dot} animate-pulse motion-reduce:animate-none`} title="live" />}
      </div>
      {loading ? (
        <div className='py-1'><LuxeLoader variant='cosmos' size='sm' /></div>
      ) : (
        <div className="text-ink-1 font-bold text-base sm:text-lg leading-tight truncate" title={typeof value === 'string' ? value : undefined}>{value ?? '—'}</div>
      )}
      {ctx && <div className="text-[10px] text-ink-3 mt-1 leading-snug break-words">{ctx}</div>}
    </div>
  )
}

/* ── Hero strip — eyebrow + gradient title + subtitle + live pill ── */
export function ModuleHero({
  eyebrow,
  title,
  subtitle,
  updated,
  accent = 'cyan',
  live = true,
  pills = [],   // extra pills to render alongside the live pill
}) {
  const s = accentFor(accent)
  const relTime = useMemo(() => {
    if (!updated) return 'syncing…'
    try {
      return updated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    } catch { return 'just now' }
  }, [updated])

  return (
    <div className="relative">
      <div className="relative">
        {eyebrow && (
          <div className={`eyebrow mb-3 flex items-center gap-2 ${s.ico}`}>
            <span aria-hidden className={`w-1.5 h-1.5 rounded-full ${s.dot} ${live ? 'animate-pulse motion-reduce:animate-none' : ''}`} />
            {eyebrow}
          </div>
        )}

        <h1 className="font-semibold tracking-tight leading-[1.05] text-4xl sm:text-5xl md:text-6xl text-ink-1">
          <span className={`serif-accent ${s.grad}`}>{title}</span>
        </h1>

        {subtitle && (
          <p className="text-ink-2 mt-4 text-sm sm:text-base max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {live && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-accent/40 bg-accent/10 text-[11px] text-accent font-semibold">
              <span aria-hidden className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse motion-reduce:animate-none" />
              Live
            </span>
          )}
          {updated && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-line-strong bg-surface-1/60 text-[11px] text-ink-2 font-mono">
              last sync {relTime}
            </span>
          )}
          {pills.map((p, i) => (
            <span key={i} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${p.className || 'border-line-strong bg-surface-1/60 text-ink-2'}`}>
              {p.icon}{p.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ── Filter chip row (used across modules for date / type / category chips) ── */
export function FilterChips({ options, value, onChange, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {options.map(opt => {
        const active = value === opt.key
        const count = typeof opt.count === 'number' ? opt.count : null
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onChange(opt.key)}
            className={`luxe-press tap-44 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-semibold border transition-colors flex items-center gap-2 ${
              active
                ? 'bg-accent text-accent-ink border-transparent'
                : 'border-line bg-surface-1 text-ink-2 hover:border-line-strong hover:text-ink-1'
            }`}
          >
            {opt.label}
            {count !== null && <span className="tabular-nums opacity-70 text-[10px]">{count}</span>}
          </button>
        )
      })}
    </div>
  )
}

/* ── Feed-offline empty state (for retired / broken feeds) ── */
export function FeedOffline({ title = 'This feed is temporarily offline', message, action }) {
  return (
    <div className="luxe-card p-6 sm:p-8 text-center">
      <div className="mx-auto w-12 h-12 rounded-full bg-surface-2/80 flex items-center justify-center mb-4">
        <svg className="w-6 h-6 text-ink-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636a9 9 0 010 12.728m-3.536-3.536a4 4 0 010-5.656M12 12h.01M9.172 9.172a4 4 0 000 5.656m-3.536 3.536a9 9 0 010-12.728" />
        </svg>
      </div>
      <p className="text-ink-1 font-bold mb-1">{title}</p>
      {message && <p className="text-ink-2 text-sm max-w-md mx-auto">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ── Friendly error state (soft copy, retry button) ── */
export function FriendlyError({ error, onRetry }) {
  if (!error) return null
  const isRate = /rate limit|429/i.test(error)
  return (
    <div className="rounded-card border border-accent/30 bg-surface-1 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d={isRate ? 'M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z' : 'M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z'} />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-ink-1 text-sm font-semibold mb-1">
            {isRate ? 'Cosmos throttled us for a moment' : 'The feed is temporarily unavailable'}
          </p>
          <p className="text-ink-2 text-xs mb-3">
            {isRate ? 'Wait a beat, then try again — the cache is warming.' : 'Please try again in a moment.'}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] items-center rounded-full border border-accent/40 px-4 text-xs font-semibold text-accent transition-colors hover:border-accent"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── Section header (eyebrow + optional trailing content) ── */
export function SectionHeader({ children, trailing, className = '' }) {
  return (
    <div className={`flex items-center gap-3 mb-3 ${className}`}>
      <div className="eyebrow flex-1 truncate">// {children}</div>
      {trailing}
    </div>
  )
}

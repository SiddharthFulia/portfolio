// RealWorldCard — where the algorithm shows up in production.
//
// Two shapes accepted:
//
//   1. Freeform JSX (the common case):
//      <RealWorldCard>
//        <p>Every language's dynamic array — Python's <code>list</code>…</p>
//      </RealWorldCard>
//
//   2. Structured `items` prop for a small grid of cards:
//      <RealWorldCard items={[{ title, org, blurb, tag, href }]} />

const ACCENT_MAP = {
  amber:   { chip: 'bg-amber-500/15 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))] border-amber-400/30',   ring: 'hover:border-amber-400/40' },
  cyan:    { chip: 'bg-cyan-500/15 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] border-cyan-400/30',      ring: 'hover:border-cyan-400/40' },
  rose:    { chip: 'bg-rose-500/15 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] border-rose-400/30',      ring: 'hover:border-rose-400/40' },
  fuchsia: { chip: 'bg-fuchsia-500/15 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))] border-fuchsia-400/30', ring: 'hover:border-fuchsia-400/40' },
  emerald: { chip: 'bg-emerald-500/15 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] border-emerald-400/30', ring: 'hover:border-emerald-400/40' },
  violet:  { chip: 'bg-violet-500/15 text-[color-mix(in_srgb,theme(colors.violet.400)_55%,rgb(var(--ink-1-c)))] border-violet-400/30', ring: 'hover:border-violet-400/40' },
}

export default function RealWorldCard({
  items,
  children,
  title = 'Where you see it',
  accent = 'amber',
  className = '',
}) {
  const a = ACCENT_MAP[accent] || ACCENT_MAP.amber
  const hasItems = Array.isArray(items) && items.length > 0
  if (!hasItems && !children) return null

  return (
    <section
      className={`luxe-card rounded-2xl border border-line bg-ink-1/[0.02] p-4 sm:p-5 ${className}`}
      aria-label={title}
    >
      <div className="flex items-baseline justify-between mb-4 pb-2 border-b border-ink-1/[0.06]">
        <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-accent">Real world</p>
        <span className="text-[10px] uppercase tracking-[0.2em] text-ink-3">{title}</span>
      </div>

      {children && (
        <div className="algorithms-prose text-ink-2 leading-relaxed space-y-3">
          {children}
        </div>
      )}

      {hasItems && (
        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 ${children ? 'mt-5' : ''}`}>
          {items.map((it, i) => {
            const Wrapper = it.href ? 'a' : 'div'
            const linkProps = it.href ? { href: it.href, target: '_blank', rel: 'noreferrer noopener' } : {}
            return (
              <Wrapper
                key={i}
                {...linkProps}
                className={`group block rounded-xl border border-line bg-ink-1/[0.02] p-4 transition-colors ${a.ring} ${it.href ? 'cursor-pointer' : ''}`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <p className="text-[13px] font-bold text-ink-1 leading-tight">{it.title}</p>
                  {it.tag && (
                    <span className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${a.chip}`}>
                      {it.tag}
                    </span>
                  )}
                </div>
                {it.org && (
                  <p className="text-[11px] font-mono text-ink-3 mb-1.5">{it.org}</p>
                )}
                <p className="text-[12.5px] text-ink-2 leading-snug">{it.blurb}</p>
                {it.href && (
                  <p className="mt-2 text-[10px] font-mono text-ink-3 group-hover:text-ink-2 transition-colors">
                    open reference →
                  </p>
                )}
              </Wrapper>
            )
          })}
        </div>
      )}
    </section>
  )
}

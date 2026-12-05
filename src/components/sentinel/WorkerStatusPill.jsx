// The RTX 5090 worker connects outbound over WS — when it's away, start
// buttons grey out and this pill is the one place that explains why.
// online: true | false | null (null = first status fetch still in flight).

export default function WorkerStatusPill({ online }) {
  if (online === null) {
    return (
      <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-line bg-surface-1/60 text-[11px] font-mono text-ink-3'>
        <span aria-hidden className='w-1.5 h-1.5 rounded-full bg-ink-3 motion-safe:animate-pulse' />
        Checking GPU…
      </span>
    )
  }
  if (online) {
    return (
      <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-accent-emerald/40 bg-accent-emerald/10 text-[11px] font-mono text-accent-emerald'>
        <span aria-hidden className='w-1.5 h-1.5 rounded-full bg-accent-emerald motion-safe:animate-pulse' />
        GPU online
      </span>
    )
  }
  return (
    <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-accent-rose/40 bg-accent-rose/10 text-[11px] font-mono text-accent-rose'>
      <span aria-hidden className='w-1.5 h-1.5 rounded-full bg-accent-rose' />
      GPU offline
    </span>
  )
}

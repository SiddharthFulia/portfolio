// RealWorldCard — where the algorithm shows up in production.
//
//   <RealWorldCard>
//     <p>Every language's dynamic array — Python's <code>list</code>…</p>
//   </RealWorldCard>

export default function RealWorldCard({ children }) {
  return (
    <section
      className="luxe-card rounded-2xl border border-line bg-ink-1/[0.02] p-4 sm:p-5"
      aria-label="Where you see it"
    >
      <div className="flex items-baseline justify-between mb-4 pb-2 border-b border-ink-1/[0.06]">
        <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-accent">Real world</p>
        <span className="text-[10px] uppercase tracking-[0.2em] text-ink-3">Where you see it</span>
      </div>

      <div className="algorithms-prose text-ink-2 leading-relaxed space-y-3">
        {children}
      </div>
    </section>
  )
}

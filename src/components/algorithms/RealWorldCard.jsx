// RealWorldCard — where you meet the topic outside a textbook.
//
//   <RealWorldCard>
//     <p>Every language's dynamic array — Python's <code>list</code>…</p>
//   </RealWorldCard>

export default function RealWorldCard({ children }) {
  return (
    <section aria-labelledby="topic-world" className="relative overflow-hidden rounded-3xl bg-surface-1 p-6 shadow-[inset_0_0_0_1px_var(--line)] sm:p-9">
      <div aria-hidden className="absolute -right-24 -top-32 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgb(var(--accent-c)/0.2),transparent_70%)]" />
      <h2 id="topic-world" className="relative text-h2 font-semibold">Where you <span className="serif-accent text-grad">meet it</span></h2>
      <div className="topic-prose relative mt-4 max-w-[72ch] text-body text-ink-2">
        {children}
      </div>
    </section>
  )
}

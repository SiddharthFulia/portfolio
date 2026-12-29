// StudioHeader — the shared pass-2 page header for every AI studio lane.
// Pattern (applies to every tool page under /ai/*):
//   SplitHeading with ONE *accent* phrase · one-line intro · optional live counts (jobs, models).
//
//   <StudioHeader
//     title="Direct *motion* from a sentence"
//     intro="Text-to-video and image-to-video…"
//     counts={[{ label: 'jobs in library', value: 42 }]}
//   />
//
// Purely presentational — no fetching, no state. Counts render only
// when a numeric value is already in the parent's state.
import SplitHeading from "../motion/SplitHeading";
import Roll from "../motion/Roll";

export default function StudioHeader({ title, intro, counts = [], className = "", children }) {
  const shown = counts.filter((c) => c && c.value !== null && c.value !== undefined && c.value !== "");
  return (
    <header className={`relative ${className}`}>
      <SplitHeading
        text={title}
        as="h1"
        animateOnMount
        className="text-h2 sm:text-h1 font-extrabold tracking-tight text-ink-1"
      />
      {intro && <p className="mt-3 max-w-2xl text-body text-ink-2">{intro}</p>}
      {shown.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          {shown.map((c, i) => (
            <span key={i} className="inline-flex items-baseline gap-1.5 font-mono text-xs text-ink-3">
              <span className="text-sm font-semibold text-ink-1 tabular-nums"><Roll value={c.value} /></span>
              {c.label}
            </span>
          ))}
        </div>
      )}
      {children}
    </header>
  );
}

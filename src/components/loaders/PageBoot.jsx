// PageBoot — full-screen Suspense fallback used by App.jsx while lazy
// pages are code-split-fetched. A page-shaped skeleton (eyebrow + title
// bars + card grid) instead of a centered spinner, so the loading state
// already has the destination's silhouette and the real page doesn't
// cause a layout jump when it mounts.
//
// DELAYED-FALLBACK: for the first 300ms it renders only a blank bg-bg
// shim (no skeleton). Warm-cache navigations resolve the chunk well
// inside that window, so fast loads never flash a loader; only genuinely
// slow boots (cold cache, slow network) surface the skeleton.

export default function PageBoot({ variant, delay = 300 }) {
  // `variant` is accepted for backwards compat with any callers but is
  // no longer used.
  void variant
  void delay
  return (
    <div className='min-h-screen w-full bg-bg' aria-hidden>
      {/* .boot-in keeps this invisible for 300ms (tokens.css) — warm-cache
          loads resolve inside that window and never flash the skeleton */}
      <div className='mx-auto w-full max-w-container px-4 page-top pb-16 boot-in'>
        <div className='animate-pulse'>
          <div className='h-3 w-28 rounded-full bg-surface-2' />
          <div className='mt-4 h-9 w-72 max-w-full rounded-lg bg-surface-2' />
          <div className='mt-3 h-4 w-96 max-w-full rounded-md bg-surface-1' />
          <div className='mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className='overflow-hidden rounded-card border border-line bg-surface-1'>
                <div className='aspect-[16/10] w-full bg-surface-2' />
                <div className='space-y-2.5 p-4'>
                  <div className='h-4 w-3/5 rounded-md bg-surface-2' />
                  <div className='h-3 w-4/5 rounded-md bg-surface-2/70' />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

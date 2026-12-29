// Before and after in one frame: drag the line, or use the arrow keys.
import { useState } from 'react'
import { Result } from '../redesign/motion'

export default function Compare({ before, after, altBefore = 'Before', altAfter = 'After' }) {
  const [at, setAt] = useState(50)
  return (
    <div className="sight-fill select-none">
      <img src={before} alt={altBefore} className="sight-fill object-contain" />
      <div className="sight-fill" style={{ clipPath: `inset(0 0 0 ${at}%)` }}>
        <Result on={after} how="scan"><img src={after} alt={altAfter} className="sight-fill object-contain" /></Result>
      </div>
      <span aria-hidden className="absolute inset-y-0 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_18px_rgb(0_0_0/0.6)]" style={{ left: `${at}%` }}>
        <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#0a0a0e] shadow-lg">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6-6 6 6 6M15 6l6 6-6 6" /></svg>
        </span>
      </span>
      <input type="range" min="0" max="100" value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label="Slide between before and after"
        className="sight-fill peer cursor-ew-resize touch-pan-y opacity-0" />
      <span aria-hidden className="pointer-events-none absolute inset-1 rounded-[20px] ring-accent peer-focus-visible:ring-2" />
      <span aria-hidden className="sight-note !bottom-auto top-[14px]">Before</span>
      <span aria-hidden className="sight-note !bottom-auto !left-auto right-[14px] top-[14px]">After</span>
    </div>
  )
}

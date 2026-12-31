// Stands in where there is no picture: a small line drawing in the entry's colour
// (`hue`, or the --h around it). What it shows follows the kind of the entry.
const SHAPES = {
  // Three nodes of a tree.
  Algorithm: <><circle cx="16" cy="8" r="3.5" /><circle cx="8" cy="23" r="3.5" /><circle cx="24" cy="23" r="3.5" /><path d="m14.4 11.1-4.8 8.8m8-8.8 4.8 8.8" /></>,
  // A game pad.
  Game: <><rect x="4" y="9" width="24" height="14" rx="7" /><path d="M11 13v6m-3-3h6" /><circle cx="19.5" cy="17.8" r=".9" /><circle cx="22.8" cy="14.4" r=".9" /></>,
  // Two people at a table.
  Together: <><circle cx="8" cy="10" r="3" /><circle cx="24" cy="10" r="3" /><path d="M4 23v-3.5a4 4 0 0 1 4-4m20 7.5v-3.5a4 4 0 0 0-4-4M10.5 18.5h11M16 18.5V25m-3 0h6" /></>,
  // A planet with its ring.
  NASA: <><circle cx="16" cy="16" r="6.5" /><path d="M10.3 19.2c-4 2.3-6.5 4.1-5.9 5 .8 1.4 7.2-1.1 14.3-5.2S30.9 9.9 30.1 8.5c-.5-.9-3.6.1-7.7 2.1" /></>,
  // A torch and its light.
  Switch: <><path d="M4 13.5h11v5H4zM15 13.5l5-3.5v12l-5-3.5" /><path d="m23.5 10.5 4-2.5M24 16h5m-5.5 5.5 4 2.5" /></>,
  // A page.
  other: <><rect x="5" y="7" width="22" height="18" rx="3" /><path d="M5 12.5h22M10 17.5h8m-8 3.5h5" /></>,
}

export default function Drawn({ kind, hue, className = '' }) {
  return (
    <span aria-hidden data-drawn className={`grid place-items-center ${className}`} style={{ color: `color-mix(in srgb, ${hue ?? 'var(--h, var(--accent))'} 70%, rgb(var(--ink-1-c)))` }}>
      <svg viewBox="0 0 32 32" className="h-[56%] max-h-24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{SHAPES[kind] ?? SHAPES.other}</svg>
    </span>
  )
}

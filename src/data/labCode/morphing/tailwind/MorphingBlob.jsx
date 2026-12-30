// A soft blob behind frosted glass that leans towards the pointer. Needs Tailwind CSS 3.4 or 4.

// Eight radii make the shape: four across, four down. Moving from one set to the
// next is all the morphing there is.
const STYLE = `
  @keyframes blob-morph {
    0%, 100% { border-radius: 30% 70% 70% 30% / 30% 30% 70% 70% }
    17% { border-radius: 50% 50% 30% 70% / 60% 40% 60% 40% }
    33% { border-radius: 70% 30% 50% 50% / 40% 60% 30% 70% }
    50% { border-radius: 40% 60% 60% 40% / 70% 30% 50% 50% }
    67% { border-radius: 60% 40% 30% 70% / 50% 50% 70% 30% }
    83% { border-radius: 35% 65% 45% 55% / 55% 45% 65% 35% }
  }
  @keyframes blob-breathe { 0%, 100% { scale: 0.96 } 50% { scale: 1.05 } }
  @keyframes blob-turn { to { rotate: 360deg } }
  @keyframes blob-hues { to { --hue: 360 } }
  @property --hue { syntax: '<number>'; inherits: true; initial-value: 0 } /* or it would jump */
`

// Takes a colour apart and turns its hue. A filter with hue-rotate() would be shorter, but it
// makes green and yellow dark. For browsers from 2024 on.
const turning = (color) => `hsl(from ${color} calc(h + var(--hue)) s l)`

// A finger moves the blob sideways and still scrolls the page (touch-pan-y).
const STAGE = [
  'grid min-h-[500px] touch-pan-y place-items-center overflow-hidden *:[grid-area:1/1]',
  '[background:radial-gradient(#0a0a1a,#030308)]',
].join(' ')

const LIGHT = 'aspect-square w-[calc(var(--size)*1.3)] rounded-full opacity-40 blur-[60px]'

const BLOB = [
  'relative aspect-square w-[var(--size)] overflow-hidden',
  '[translate:calc(var(--x,0)*60px)_calc(var(--y,0)*60px)] motion-reduce:[translate:none]',
  '[transition:translate_1.4s_cubic-bezier(0.2,0.7,0.2,1)]',
  '[animation:blob-morph_var(--seconds)_ease-in-out_infinite,blob-breathe_6s_ease-in-out_infinite]',
  'motion-reduce:rounded-[40%_60%_60%_40%/70%_30%_50%_50%] motion-reduce:[animation:none]',
].join(' ')

// A little larger than the blob, so its corners never show while it turns.
const PAINT = [
  'absolute inset-[-21%] motion-reduce:[animation:none]',
  '[animation:blob-turn_18s_linear_infinite,blob-hues_var(--hues)_linear_infinite]',
].join(' ')

const GLASS = [
  'z-[1] aspect-square w-[calc(var(--size)+40px)] rounded-3xl',
  'border border-white/[0.08] bg-white/[0.03] backdrop-blur-[8px] backdrop-saturate-[1.4]',
].join(' ')

// The pointer only leaves a note where it is. The transition of the blob does the leaning.
function lean({ currentTarget: stage, clientX, clientY }) {
  const { left, top, width, height } = stage.getBoundingClientRect()
  stage.style.setProperty('--x', (clientX - left) / width - 0.5)
  stage.style.setProperty('--y', (clientY - top) / height - 0.5)
}

export default function MorphingBlob({
  colors = ['#25e2f4', '#8c2bee', '#e830ab', '#0d7ff2'],
  hues = 36,    // seconds for a walk through all hues, 0 keeps the colours
  size = 300,   // px
  seconds = 15, // one round through the six shapes
}) {
  const look = { '--hues': `${hues}s`, '--size': `${size}px`, '--seconds': `${seconds}s` }
  return (
    <div className={STAGE} style={look} onPointerMove={lean} onPointerDown={lean} aria-hidden="true">
      <style>{STYLE}</style>
      <div className={LIGHT} style={{ background: `conic-gradient(${colors.join(', ')})` }} />
      <div className={BLOB}>
        <div className={PAINT} style={{ background: `linear-gradient(${colors.map(turning).join(', ')})` }} />
      </div>
      <div className={GLASS} />
    </div>
  )
}

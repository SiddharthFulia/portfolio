// A row of badges that never stops. Hovering holds it. Needs Tailwind CSS 3.4 or 4.
const BADGES = [
  { name: 'React', color: '#61dafb' },
  { name: 'Next.js', color: '#ffffff' },
  { name: 'Node.js', color: '#68a063' },
  { name: 'Python', color: '#3776ab' },
  { name: 'TypeScript', color: '#3178c6' },
  { name: 'MongoDB', color: '#47a248' },
  { name: 'PostgreSQL', color: '#4169e1' },
]

const FRAME = [
  'group overflow-hidden py-3 [container-type:inline-size]',
  '[mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]',
  'motion-reduce:overflow-x-auto',
].join(' ')

const TRACK = [
  'flex w-max animate-[marquee-slide_var(--seconds)_linear_infinite]',
  'group-hover:[animation-play-state:paused] motion-reduce:animate-none',
].join(' ')

const BADGE = [
  'flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full px-[34px] py-4',
  'border-2 border-transparent text-xl font-semibold text-white/85',
  // tinted glass inside, a colourful edge around it
  '[--fill:linear-gradient(120deg,color-mix(in_srgb,var(--color)_26%,#10101a),color-mix(in_srgb,#6366f1_26%,#10101a))]',
  '[--edge:linear-gradient(135deg,var(--color),#6366f1,var(--color),#a855f7)]',
  '[background:var(--fill)_padding-box,var(--edge)_border-box]',
  'transition duration-300 hover:scale-105 hover:text-[color:var(--color)]',
  'before:size-[11px] before:rounded-full before:bg-[var(--color)] before:content-[""]',
].join(' ')

export default function Marquee({ badges = BADGES, seconds = 30, gap = 16, reverse = false }) {
  return (
    <div className={FRAME} style={{ '--seconds': `${seconds}s` }}>
      <style>{'@keyframes marquee-slide { to { transform: translateX(-50%) } }'}</style>
      {/* The list stands here twice: when the first copy has left, the second is where the first began. */}
      <div className={TRACK} style={{ animationDirection: reverse ? 'reverse' : 'normal' }}>
        {[false, true].map((copy) => (
          <ul
            key={String(copy)}
            aria-hidden={copy}
            className={`flex min-w-[100cqw] justify-around ${copy ? 'motion-reduce:hidden' : ''}`}
            style={{ gap, paddingRight: gap }}
          >
            {badges.map(({ name, color }) => (
              <li key={name} className={BADGE} style={{ '--color': color }}>{name}</li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}

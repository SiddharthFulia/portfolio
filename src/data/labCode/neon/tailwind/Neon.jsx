// A neon sign that lights up letter by letter and flickers now and then. Needs Tailwind CSS 3.4 or 4.

// Pacifico from Google Fonts, an open font (SIL OFL). The import has to stay the first line.
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Pacifico&display=swap');
  @keyframes neon-on { from { opacity: 0 } }
  @keyframes neon-flicker {
    0%, 0.9% { opacity: 0.2 }
    0.4%, 0.6% { opacity: 0.9 }
    1.3% { opacity: 1 }
  }
`

// Light on the wall, then the bricks: joints that run through every 25px, and two
// sets of short upright ones, the second half a brick to the side.
const BRICKS = `
  radial-gradient(60% 60% at 50% 45%, color-mix(in srgb, var(--color) 9%, transparent), transparent),
  conic-gradient(at 2px 25px, transparent 75%, #1e140f 0) 0 0 / 50px 50px,
  conic-gradient(at 2px 25px, transparent 75%, #1e140f 0) 25px 25px / 50px 50px,
  linear-gradient(#1e140f 2px, #1a1210 0) 0 0 / 100% 25px
`

const WALL = [
  'flex min-h-[340px] flex-col items-center justify-center gap-3 rounded-xl p-4',
  "text-center font-['Pacifico','Segoe_Script',cursive] text-zinc-100",
].join(' ')

// --i is the number of the letter. It decides when the letter lights up, and which
// turn it has in a round of eight flickers. The factor 3 keeps neighbours apart.
const ON = 'motion-reduce:animate-none animate-[neon-on_0.3s_calc(var(--i)*0.11s)_both]'
const FLICKER = [
  'motion-reduce:animate-none',
  '[--turn:calc(3s_+_var(--flicker)*mod(var(--i)*3,8)_+_var(--i)*0.1s)]',
  '[animation:neon-on_0.3s_calc(var(--i)*0.11s)_both,neon-flicker_calc(var(--flicker)*8)_var(--turn)_infinite]',
].join(' ')

// The first three shadows are the light of the tube, the others the haze around it.
const shine = (color, glow) => [7, 10, 21, 42, 82, 92]
  .map((px) => `0 0 ${px * glow}px ${px < 40 ? color : `color-mix(in srgb, ${color} 75%, black)`}`)
  .join(', ')

function Letters({ text, after = 0, className }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {[...text].map((letter, i) => <span key={i} className={className} style={{ '--i': after + i }}>{letter}</span>)}
      </span>
    </>
  )
}

export default function Neon({
  text = 'Full-Stack AI',
  subtext = 'Engineer',
  color = '#00ffff',
  subcolor = '#ff32a0',
  glow = 1,    // 0.5 is faint, 2 floods the wall
  flicker = 4, // seconds from one flicker to the next
}) {
  return (
    <div className={WALL} style={{ '--color': color, '--flicker': `${flicker}s`, background: BRICKS }}>
      <style>{CSS}</style>
      <p className="text-[clamp(1.5rem,8vw,3.8rem)] leading-normal tracking-[2px]" style={{ textShadow: shine(color, glow) }}>
        <Letters text={text} className={FLICKER} />
      </p>
      <p
        className="text-[clamp(1rem,4vw,1.6rem)] leading-normal tracking-[4px]"
        style={{ color: subcolor, textShadow: shine(subcolor, glow) }}
      >
        <Letters text={subtext} after={text.length} className={ON} />
      </p>
    </div>
  )
}

import { useState } from 'react'
import { Act, Deck, Dial, Ink, Words, useSettings } from './kit'
// The very CSS the visitor can copy: what glows here glows there.
import styles from '../../data/labCode/neon/core/Neon.module.css'

const MOST = 24 // letters in a line

// Typing shouldn't have to wait for the letters before it, so then they are lit at once.
const AT_ONCE = '0s, calc(var(--flicker) * mod(var(--i) * 3, 8))'

// Only here and not in the code to copy: the sign mirrored below itself, and what holds it.
const MIRROR = {
  color: 'var(--color)',
  textShadow: '0 0 10px var(--color), 0 0 20px var(--color)',
  transform: 'scaleY(-1)',
  opacity: 0.12,
  filter: 'blur(3px)',
  maskImage: 'linear-gradient(to bottom, rgb(0 0 0 / 0.5), transparent 80%)',
}
const Bracket = ({ left }) => (
  <i aria-hidden className='absolute top-[calc(50%-50px)] h-[18px] w-1.5 rounded-sm bg-gradient-to-b from-[#444] to-[#222] shadow-[0_2px_4px_rgba(0,0,0,0.5)]' style={{ left }} />
)

const Line = ({ text, after = 0, typed, mirror, className = '' }) => (
  <p className={`${styles.line} ${className} max-w-full break-words`} aria-hidden={mirror} style={mirror && MIRROR}>
    {!mirror && <span className={styles.spoken}>{text}</span>}
    <span aria-hidden>
      {[...text].map((letter, i) => (
        <span key={i} className={styles.letter} style={{ '--i': after + i, animationDelay: typed ? AT_ONCE : undefined }}>{letter}</span>
      ))}
    </span>
  </p>
)

const NeonText = () => {
  const [text, setText] = useState('Full-Stack AI')
  const [subtext, setSubtext] = useState('Engineer')
  const [color, setColor] = useState('#00ffff')
  const [subcolor, setSubcolor] = useState('#ff32a0')
  const [glow, setGlow] = useState(1)
  const [flicker, setFlicker] = useState(4)
  const [turn, setTurn] = useState(0) // how often it was switched on
  const [typed, setTyped] = useState(false)
  useSettings({ text, subtext, color, subcolor, glow, flicker })

  const type = (set) => (words) => { setTyped(true); set(words) }

  return (
    <Deck
      side={
        <>
          <Words label='First line' say={`${text.length}/${MOST}`} value={text} maxLength={MOST} onChange={type(setText)} placeholder='Open late' />
          <Words label='Second line' say={`${subtext.length}/${MOST}`} value={subtext} maxLength={MOST} onChange={type(setSubtext)} placeholder='every night' />
          <div className='grid grid-cols-2 gap-3'>
            <Ink label='First' value={color} onChange={setColor} />
            <Ink label='Second' value={subcolor} onChange={setSubcolor} />
          </div>
          <Dial label='Glow' say={`${glow.toFixed(1)}×`} min={0.4} max={2} step={0.1} value={glow} onChange={setGlow} />
          <Dial label='Flickers every' say={`${flicker} s`} min={1} max={10} value={flicker} onChange={setFlicker} />
          <Act variant='primary' onClick={() => { setTyped(false); setTurn((n) => n + 1) }}>Switch it on again</Act>
        </>
      }
    >
      <div
        key={turn}
        className={`lab-neon ${styles.wall} relative h-full min-w-0 overflow-hidden`}
        style={{ '--color': color, '--subcolor': subcolor, '--glow': glow, '--flicker': `${flicker}s` }}
      >
        <Line text={text} typed={typed} />
        <Line text={subtext} typed={typed} after={text.length} className={styles.sub} />
        <Line text={text} typed={typed} mirror className='-mt-2' />
        <Bracket left='12%' />
        <Bracket left='82%' />
      </div>
    </Deck>
  )
}

export default NeonText

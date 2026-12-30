import { useState, useEffect, useRef, useCallback } from 'react'
import { Act, Choice, Deck, Dial, Ink, Words, useSettings } from './kit'

const EFFECTS = [
  { name: 'Typewriter', id: 'typewriter' },
  { name: 'Wave', id: 'wave' },
  { name: 'Bounce', id: 'bounce' },
  { name: 'Fade In', id: 'fadeIn' },
  { name: 'Rainbow', id: 'rainbow' },
  { name: 'Scramble', id: 'scramble' },
  { name: 'Elastic', id: 'elastic' },
  { name: 'Karaoke', id: 'karaoke' },
]

const paceOf = (speed) => Math.max(10, 150 - speed * 1.4) // ms from step to step

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*'

const TextAnimator = () => {
  const [text, setText] = useState('Hello World!')
  const [effect, setEffect] = useState('typewriter')
  const [speed, setSpeed] = useState(50)
  const [color1, setColor1] = useState('#22d3ee')
  const [color2, setColor2] = useState('#a855f7')
  const [playing, setPlaying] = useState(false)
  const [tick, setTick] = useState(0)
  const [scrambleChars, setScrambleChars] = useState([])
  const [typedCount, setTypedCount] = useState(0)
  const intervalRef = useRef(null)
  const displayRef = useRef(null)
  useSettings({ effect, text, pace: Math.round(paceOf(speed)), first: color1, second: color2 })

  const resetAnimation = useCallback(() => {
    setTick(0)
    setTypedCount(0)
    setScrambleChars(text.split('').map(() => CHARS[Math.floor(Math.random() * CHARS.length)]))
  }, [text])

  const startAnimation = useCallback(() => {
    resetAnimation()
    setPlaying(true)
  }, [resetAnimation])

  // Play on open, and again whenever the text or the effect changes
  useEffect(() => { startAnimation() }, [effect, startAnimation])

  useEffect(() => {
    if (!playing) return
    intervalRef.current = setInterval(() => {
      setTick(t => {
        const next = t + 1
        // Stop conditions
        if (effect === 'typewriter' && next > text.length + 5) {
          setPlaying(false)
          return t
        }
        if (effect === 'scramble' && next > text.length * 3) {
          setPlaying(false)
          return t
        }
        if (['fadeIn', 'bounce', 'elastic', 'karaoke'].includes(effect) && next > text.length * 2 + 20) {
          setPlaying(false)
          return t
        }
        return next
      })

      if (effect === 'typewriter') {
        setTypedCount(c => Math.min(c + 1, text.length))
      }

      if (effect === 'scramble') {
        setScrambleChars(prev => prev.map((ch, i) => {
          const revealAt = i * 3
          return tick >= revealAt ? text[i] : CHARS[Math.floor(Math.random() * CHARS.length)]
        }))
      }
    }, paceOf(speed))

    return () => clearInterval(intervalRef.current)
  }, [playing, speed, effect, text, tick])

  const getLetterStyle = (char, index) => {
    const base = {
      display: 'inline-block',
      fontFamily: "'Courier New', monospace",
      fontSize: `clamp(1.5rem, ${(100 / (Math.max(6, text.length) * 0.7)).toFixed(1)}cqw, 6.5rem)`,
      fontWeight: 700,
      transition: 'color 0.3s ease, transform 0.3s ease, opacity 0.3s ease, text-shadow 0.3s ease, filter 0.3s ease, border-right 0.3s ease',
      whiteSpace: char === ' ' ? 'pre' : 'normal',
      minWidth: char === ' ' ? '0.5em' : undefined,
    }

    const t = tick
    const gradientColor = `color-mix(in srgb, ${color1} ${100 - (index / Math.max(text.length - 1, 1)) * 100}%, ${color2})`

    switch (effect) {
      case 'typewriter':
        return {
          ...base,
          color: index < typedCount ? color1 : 'transparent',
          borderRight: index === typedCount - 1 && playing ? `2px solid ${color1}` : 'none',
        }

      case 'wave':
        return {
          ...base,
          color: gradientColor,
          transform: `translateY(${Math.sin((t * 0.15) + index * 0.5) * 15}px)`,
          textShadow: `0 0 10px ${color1}44`,
        }

      case 'bounce': {
        const delay = index * 2
        const active = t > delay
        const bounceY = active ? Math.abs(Math.sin((t - delay) * 0.3)) * -20 * Math.max(0, 1 - (t - delay) * 0.05) : 20
        return {
          ...base,
          color: active ? gradientColor : 'transparent',
          transform: `translateY(${active ? bounceY : 30}px) scale(${active ? 1 : 0.5})`,
          opacity: active ? 1 : 0,
        }
      }

      case 'fadeIn': {
        const delay = index * 2
        const active = t > delay
        return {
          ...base,
          color: gradientColor,
          opacity: active ? 1 : 0,
          transform: `translateY(${active ? 0 : 20}px)`,
          filter: active ? 'blur(0)' : 'blur(4px)',
        }
      }

      case 'rainbow': {
        const hue = ((t * 3) + index * 30) % 360
        return {
          ...base,
          color: `hsl(${hue}, 80%, 60%)`,
          textShadow: `0 0 15px hsl(${hue}, 80%, 60%), 0 0 30px hsl(${hue}, 80%, 40%)`,
          transform: `scale(${1 + Math.sin(t * 0.1 + index) * 0.1})`,
        }
      }

      case 'scramble':
        return {
          ...base,
          color: scrambleChars[index] === text[index] ? color1 : color2,
          opacity: 0.6 + (scrambleChars[index] === text[index] ? 0.4 : Math.random() * 0.4),
        }

      case 'elastic': {
        const delay = index * 2
        const active = t > delay
        const progress = Math.min(1, (t - delay) * 0.1)
        const elastic = active ? 1 + Math.sin(progress * Math.PI * 3) * (1 - progress) * 0.4 : 0
        return {
          ...base,
          color: gradientColor,
          transform: `scale(${elastic}) rotate(${active ? 0 : 90}deg)`,
          opacity: active ? 1 : 0,
        }
      }

      case 'karaoke': {
        const progress = t / (text.length * 2)
        const charProgress = index / text.length
        const lit = charProgress < progress
        return {
          ...base,
          color: lit ? color1 : 'rgba(255,255,255,0.2)',
          textShadow: lit ? `0 0 20px ${color1}, 0 0 40px ${color1}88` : 'none',
          transform: `scale(${lit ? 1.05 : 1})`,
        }
      }

      default:
        return { ...base, color: color1 }
    }
  }

  const displayText = effect === 'scramble' ? scrambleChars : text.split('')

  return (
    <Deck
      side={
        <>
          <Words label="Your words" say={`${text.length}/30`} value={text} onChange={setText} maxLength={30} placeholder="Hello World!" />
          <Choice label="Effect" options={EFFECTS.map((e) => ({ key: e.id, label: e.name }))} value={effect} onChange={setEffect} />
          <Dial label="Speed" say={`${speed}%`} min={10} max={100} value={speed} onChange={setSpeed} />
          <div className="grid grid-cols-2 gap-3">
            <Ink label="First" value={color1} onChange={setColor1} />
            <Ink label="Second" value={color2} onChange={setColor2} />
          </div>
          <Act variant="primary" onClick={startAnimation}>{playing ? 'Restart' : 'Play'}</Act>
        </>
      }
    >
      <div ref={displayRef} className="lab-words grid h-full min-h-[300px] w-full place-items-center overflow-hidden rounded-2xl bg-bg p-6 [container-type:inline-size] lg:min-h-[480px]">
        <div className="flex flex-wrap justify-center">
          {(effect === 'typewriter' ? text.split('') : displayText).map((char, i) => (
            <span key={`${i}-${effect}-${tick > 0}`} style={getLetterStyle(char, i)}>
              {effect === 'scramble' ? (scrambleChars[i] || char) : char}
            </span>
          ))}
        </div>
      </div>
    </Deck>
  )
}

export default TextAnimator

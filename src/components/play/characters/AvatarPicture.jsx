// A character on a page: in a list, on a seat, in a result.
//
//   <Avatar look={look} size={56} />                              a still picture of head and shoulders
//   <Avatar look={look} crop="full" size={240} pose={{ move: 'win' }} live />
//
// size is the height in px (or any CSS length); crop: head, bust, full. label is
// for screen readers; without one the picture is decoration, the name stands
// beside it. react: { name, n } plays a reaction whenever n changes (only live).
// All of them share one WebGL context (../stage/studio.js); without WebGL, and
// until the figure is there, a small drawn bust stands in its place.
import { useEffect, useMemo, useRef, useState } from 'react'
import useMedia from '../../../hooks/useMedia'
import { useTheme } from '../../../hooks/useTheme'
import { cleanLook, colourOf } from '../shared/look.js'
import { photo, show, works } from '../stage/studio'
import makePortrait from './portrait'

const WIDE = { head: 1, bust: 1, full: 0.62 }
const STILL = { move: 'stand' }

export const useCalm = () => useMedia('(prefers-reduced-motion: reduce)')

/** A drawn head with shoulders, until the figure is there. */
export function Bust({ look, crop, className = '' }) {
  const c = (part) => colourOf(look, part)
  return (
    <svg viewBox={crop === 'full' ? '0 0 62 100' : '0 0 100 100'} className={`absolute inset-0 h-full w-full ${className}`} aria-hidden>
      <g transform={crop === 'full' ? 'translate(1 4) scale(.6)' : crop === 'head' ? 'translate(-20 0) scale(1.4)' : undefined}>
        <path d="M18 100C18 78 32 68 50 68s32 10 32 32z" fill={c('top')} />
        <path d="M42 56h16v14a8 8 0 0 1-16 0z" fill={c('skin')} />
        <ellipse cx="50" cy="40" rx="20" ry="22" fill={c('skin')} />
        <path d="M28 40c0-18 9-27 22-27s22 9 22 27c-3-11-9-15-22-15s-19 4-22 15z" fill={c('hair')} />
        <g fill="#1d1418"><ellipse cx="42.5" cy="41" rx="2.5" ry="3.6" /><ellipse cx="57.5" cy="41" rx="2.5" ry="3.6" /></g>
        <path d="M43.5 51c3.5 3.6 9.5 3.6 13 0" fill="none" stroke="#1d1418" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  )
}

export default function Avatar({ look: given, size = 56, crop = 'bust', pose = STILL, turn, live = false, react, label, className = '' }) {
  const text = JSON.stringify(cleanLook(given)), look = useMemo(() => JSON.parse(text), [text])
  const ref = useRef(null), set = useRef(null), view = useRef(null), [here, setHere] = useState(false)
  const calm = useCalm(), { theme } = useTheme(), moving = live && !calm && works(), day = theme === 'light', still = JSON.stringify(pose)

  useEffect(() => {
    if (moving || !works()) return undefined
    const canvas = ref.current, k = Math.min(2, window.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k)
    if (!w || !h) return undefined
    return photo(canvas, `${text} ${crop} ${still} ${turn} ${day}`, w, h, () => makePortrait(look, { crop, pose: JSON.parse(still), turn, day, still: true, at: pose.at }), () => setHere(true))
  }, [moving, text, look, crop, still, turn, day, size]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!moving) return undefined
    const s = set.current = makePortrait(look, { crop, pose, turn, day })
    view.current = show(ref.current, s, { live: true, onDraw: () => setHere(true) })
    return () => { view.current.stop(); set.current = view.current = null }
  }, [moving, crop, day]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (moving) set.current?.avatar.set(look) }, [look, moving])
  useEffect(() => { if (set.current) set.current.pose = pose })
  useEffect(() => { if (react?.name) set.current?.avatar.react(react.name) }, [react?.n]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ height: size, aspectRatio: WIDE[crop] }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Bust look={look} crop={crop} className={`transition-opacity duration-300 ${here ? 'opacity-0' : ''}`} />
      <canvas ref={ref} className="absolute inset-0 h-full w-full transition-opacity duration-300" style={{ opacity: here ? 1 : 0 }} />
    </span>
  )
}

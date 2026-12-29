// WorldMap: the Earth as one flat picture, to put things on.
//
//   <WorldMap look="day" sky={url} focus={[lng, lat]} label="…" onPick={(lng, lat, reach) => …}>
//     <Pin at={[lng, lat]} hue="#f97316" />          any svg, in degrees: x(lng), y(lat)
//   </WorldMap>
//
// look    'day' or 'night' (NASA Blue Marble and Black Marble, public domain)
// sky     a newer picture of the whole Earth, laid over it once it has loaded
// focus   the place to show first: on phones the map is wider than the screen
//         and is pushed sideways
// onPick  a click or tap anywhere, with how many degrees a fingertip covers, so
//         the page can take the nearest thing instead of asking for precision
// under   something between the picture and the marks (a canvas)
import { forwardRef, useEffect, useRef, useState } from 'react'
import { sunLat, lastFullDay } from './gibs'

export const NORTH = 84
export const SOUTH = -58
const HIGH = NORTH - SOUTH
export const x = (lng) => lng + 180
export const y = (lat) => NORTH - lat

/** A dot of the same size on every screen: a line without length, with round ends. */
export function Dot({ at: [lng, lat], size, ...rest }) {
  return <path d={`M${x(lng)} ${y(lat)}h0`} strokeWidth={size} strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none" {...rest} />
}

/** An ember: glow, colour, bright middle. */
export function Pin({ at, hue, size = 8, active = false }) {
  return (
    <g>
      <Dot at={at} size={size * 2.6} stroke={hue} opacity={active ? 0.55 : 0.28} />
      <Dot at={at} size={active ? size * 1.5 : size} stroke={hue} />
      <Dot at={at} size={size * (active ? 0.75 : 0.36)} stroke="#fff" opacity={active ? 1 : 0.9} />
    </g>
  )
}

// In winter the far north is dark all day and the newest picture ends in a saw
// edge there: it fades into the still picture below it instead.
const skyMask = () => {
  const edge = 90 - Math.abs(Math.min(0, sunLat(lastFullDay()))) - 8
  const at = (lat) => `${(((90 - lat) / 180) * 100).toFixed(1)}%`
  return edge > 80 ? undefined : `linear-gradient(to bottom, transparent ${at(edge - 1)}, #000 ${at(edge - 13)})`
}

const WorldMap = forwardRef(function WorldMap({ look = 'day', sky, focus, label, onPick, under, children, className = '' }, ref) {
  const scroller = useRef(null)
  const [skyUp, setSkyUp] = useState(null)
  const [lng] = focus || []
  const placed = useRef(false)

  // Phones: bring the place into the middle.
  useEffect(() => {
    const el = scroller.current
    if (lng == null || el.scrollWidth <= el.clientWidth) return
    const smooth = placed.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: (x(lng) / 360) * el.scrollWidth - el.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' })
    placed.current = true
  }, [lng])

  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const degree = box.width / 360
    onPick((e.clientX - box.left) / degree - 180, NORTH - (e.clientY - box.top) / degree, 26 / degree)
  }

  const picture = { top: `${((NORTH - 90) / HIGH) * 100}%`, height: `${(180 / HIGH) * 100}%` }
  return (
    <div ref={scroller} className={`overflow-x-auto overflow-y-hidden overscroll-x-contain scrollbar-thin ${className}`}>
      <div
        ref={ref}
        className={`relative min-w-[44rem] overflow-hidden ${onPick ? 'cursor-pointer' : ''}`}
        style={{ aspectRatio: `360 / ${HIGH}` }}
        onClick={onPick && pick}
      >
        <img
          src={`/media/earth/${look}-2048.webp`}
          srcSet={`/media/earth/${look}-1024.webp 1024w, /media/earth/${look}-2048.webp 2048w`}
          sizes="(min-width: 760px) 1152px, 704px"
          alt="" draggable={false} className="absolute left-0 w-full max-w-none" style={picture}
        />
        {sky && (
          <img
            src={sky} alt="" draggable={false} decoding="async" onLoad={() => setSkyUp(sky)}
            className={`absolute left-0 w-full max-w-none mix-blend-lighten transition-opacity duration-700 ${skyUp === sky ? 'opacity-100' : 'opacity-0'}`} style={{ ...picture, maskImage: skyMask(), WebkitMaskImage: skyMask() }}
          />
        )}
        {under}
        <svg viewBox={`0 0 360 ${HIGH}`} role="img" aria-label={label} className="absolute inset-0 h-full w-full">{children}</svg>
      </div>
    </div>
  )
})
export default WorldMap

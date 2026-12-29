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
// compact the whole map in a narrow place, never wider than that
// under   something between the picture and the marks (a canvas, <NightSide>)
import { forwardRef, useEffect, useId, useRef, useState } from 'react'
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

/** The half of the Earth where it is night at that moment, for `under`. */
export function NightSide({ time }) {
  const id = useId()
  const date = new Date(time)
  const sun = (sunLat(date) * Math.PI) / 180 || 1e-4
  // The Sun crosses each meridian up to a quarter of an hour early or late.
  const b = (2 * Math.PI * (Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86_400_000) - 81)) / 364
  const late = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
  const noon = 180 - ((date.getUTCHours() * 60 + date.getUTCMinutes() + late) / 1440) * 360
  const edge = Array.from({ length: 81 }, (_, i) => {
    const lng = -200 + i * 5
    return `${x(lng)} ${y((Math.atan(-Math.cos(((lng - noon) * Math.PI) / 180) / Math.tan(sun)) * 180) / Math.PI).toFixed(1)}`
  })
  const pole = y(sun > 0 ? -120 : 120)
  return (
    <svg viewBox={`0 0 360 ${HIGH}`} aria-hidden className="absolute inset-0 h-full w-full">
      <filter id={`${id}b`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3.5" /></filter>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="360" height={HIGH}>
        <path d={`M${x(-200)} ${pole}L${edge.join('L')}L${x(200)} ${pole}Z`} fill="#fff" filter={`url(#${id}b)`} />
      </mask>
      <g mask={`url(#${id})`}>
        <rect width="360" height={HIGH} fill="#03040c" />
        <image href="/media/earth/night-2048.webp" x="0" y={NORTH - 90} width="360" height="180" />
      </g>
    </svg>
  )
}

// In winter the far north is dark all day and the newest picture ends in a saw
// edge there: it fades into the still picture below it instead.
const skyMask = () => {
  const edge = 90 - Math.abs(Math.min(0, sunLat(lastFullDay()))) - 8
  const at = (lat) => `${(((90 - lat) / 180) * 100).toFixed(1)}%`
  return edge > 80 ? undefined : `linear-gradient(to bottom, transparent ${at(edge - 1)}, #000 ${at(edge - 13)})`
}

const WorldMap = forwardRef(function WorldMap({ look = 'day', sky, focus, label, onPick, under, compact, children, className = '' }, ref) {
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
        className={`relative overflow-hidden ${compact ? '' : 'min-w-[44rem]'} ${onPick ? 'cursor-pointer' : ''}`}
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

// The small scenes as pictures on a page. Each fills its parent; what is said in
// them has to stand beside them as text.
//
//   <Table game seats live said onSpots />     a table with lamp and guests (table.js)
//   <Mini game live />                              the game alone (minis.js)
//   <Podium people onSpots />                       the end of a match (podium.js)
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../../hooks/useTheme'
import { useCalm } from '../characters/AvatarPicture'
import { makeMini } from './minis'
import makePodium from './podium'
import { show, works } from './studio'
import makeTable from './table'

/** A canvas with a scene while it is near the screen. `make` runs again when `again` changes. */
function useScene(make, live, again) {
  const canvas = useRef(null), set = useRef(null), view = useRef(null), calm = useCalm(), [near, setNear] = useState(false), [here, setHere] = useState(false)
  const moving = live && !calm
  useEffect(() => {
    if (!works()) return undefined
    const eye = new IntersectionObserver((seen) => setNear(seen.at(-1).isIntersecting), { rootMargin: '500px' })
    eye.observe(canvas.current)
    return () => eye.disconnect()
  }, [])
  useEffect(() => {
    if (!near) return undefined
    const s = set.current = make()
    view.current = show(canvas.current, s, { live: false, onDraw: () => setHere(true) })
    return () => { view.current.stop(); set.current = view.current = null }
  }, [near, ...again]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { view.current?.live(moving) }, [moving, near, ...again]) // eslint-disable-line react-hooks/exhaustive-deps
  return { canvas, set, view, near, here, moving }
}
const Picture = ({ of, className = '' }) => <canvas ref={of.canvas} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${of.here ? 'opacity-100' : 'opacity-0'} ${className}`} />

const useSpots = (of, onSpots, deps) => {
  const say = useRef(onSpots)
  say.current = onSpots
  useEffect(() => {
    if (!of.near || !say.current) return undefined
    const tell = () => { const c = of.canvas.current; if (c?.clientHeight && of.set.current) { say.current(of.set.current.spots(c.clientWidth / c.clientHeight)); of.view.current?.dirty() } }
    const box = new ResizeObserver(tell)
    box.observe(of.canvas.current)
    let on = true
    Promise.resolve(of.set.current?.ready).then(() => on && tell(), () => {})
    return () => { on = false; box.disconnect() }
  }, [of.near, ...deps]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function Table({ game, seats, live = false, greet = false, said, onSpots, className }) {
  const { theme } = useTheme(), day = theme === 'light', n = seats.length
  const of = useScene(() => makeTable({ game, seats: n, day }), live, [game, n, day])
  const who = JSON.stringify(seats)
  useEffect(() => {
    const s = of.set.current
    if (!s) return
    s.seat(JSON.parse(who)).then(() => { if (of.set.current === s) of.view.current?.dirty() }, () => {})
    s.light(seats.some(Boolean) ? 1 : 0.35)
    of.view.current?.dirty()
  }, [of.near, who, game, n, day]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (of.moving) of.set.current?.greet(greet) }, [greet, of.moving]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (said?.name) of.set.current?.react(said.seat, said.name) }, [said?.i]) // eslint-disable-line react-hooks/exhaustive-deps
  useSpots(of, onSpots, [who, game, n, day])
  return <Picture of={of} className={className} />
}

export function Mini({ game, live = false, className }) {
  const { theme } = useTheme(), day = theme === 'light', of = useScene(() => makeMini(game, day), live, [game, day])
  return <Picture of={of} className={className} />
}

export function Podium({ people, onSpots, className }) {
  const { theme } = useTheme(), day = theme === 'light', who = JSON.stringify(people), of = useScene(() => makePodium(people, { day }), true, [who, day])
  useSpots(of, onSpots, [who, day])
  return <Picture of={of} className={className} />
}

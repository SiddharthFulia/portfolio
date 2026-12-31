// The games for several, side by side.
//
//   <GameShelf />        a row that is swept: by finger, wheel, arrows and arrow keys
//   <GameWall />         all of them, those that all play at once and those turn by turn
//     games={ids}        only these     onPick, waits: see GameTile
//
// Both ask the rooms once in a visit who waits, when the first of them is in sight
// (net/waiting.js). Pass `waits` where a page knows it already.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'
import { returning } from '../../redesign/motion/usePlace'
import { Button } from '../../ui'
import { SHELF } from '../games'
import { GAMES } from '../shared/games/list.js'
import GameTile from './GameTile'

const NOBODY = {}
function useWaiting(box, known) {
  const [waits, setWaits] = useState(NOBODY)
  useEffect(() => {
    if (known) return
    let here = true
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      import('../net/waiting').then((m) => m.whoWaits()).then((tables) => { if (here) setWaits(Object.fromEntries(Object.entries(tables).map(([id, n]) => [id, { n, to: '/play' }]))) }).catch(() => {})
    }, { threshold: 0.1 })
    io.observe(box.current)
    return () => { here = false; io.disconnect() }
  }, [box, known])
  return known ?? waits
}

// How far a row was swept, for each entry of the history: after Back the pressed tile
// lies where it lay. How far down the page is the site's own matter (usePlace.js).
const STORE = 'sid-rows', MOST = 20
const read = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) || [] } catch { return [] } }
function useSwept(row) {
  const { key } = useLocation()
  useLayoutEffect(() => {
    const el = row.current, left = returning() && read().find(([k]) => k === key)?.[1]
    if (left) el.scrollTo({ left, behavior: 'instant' })
    const note = () => { try { sessionStorage.setItem(STORE, JSON.stringify([...read().filter(([k]) => k !== key), [key, Math.round(el.scrollLeft)]].slice(-MOST))) } catch { /* private mode */ } }
    window.addEventListener('pagehide', note)
    return () => { window.removeEventListener('pagehide', note); note() }
  }, [row, key])
}

const WAYS = { ArrowRight: 1, ArrowLeft: -1 }

/** `children` is what stands beside the row: its heading, and what belongs to it. */
export function GameShelf({ games = SHELF, label, waits: known, onPick, children }) {
  const row = useRef(null), [more, setMore] = useState([false, true]), calm = useReducedMotion(), waits = useWaiting(row, known)
  useSwept(row)
  const slide = useCallback((left) => row.current.scrollTo({ left, behavior: calm ? 'auto' : 'smooth' }), [calm])

  useEffect(() => {
    const el = row.current
    const ends = () => setMore((was) => { const now = [el.scrollLeft > 4, el.scrollLeft < el.scrollWidth - el.clientWidth - 4]; return now[0] === was[0] && now[1] === was[1] ? was : now })
    const sizes = new ResizeObserver(ends)
    sizes.observe(el)
    el.addEventListener('scroll', ends, { passive: true })
    return () => { sizes.disconnect(); el.removeEventListener('scroll', ends) }
  }, [games])

  const by = (way) => { const step = row.current.children[1]?.offsetLeft - row.current.children[0].offsetLeft; slide(row.current.scrollLeft + way * step * Math.max(1, Math.floor(row.current.clientWidth / step) - 1)) }
  // Left and right go to the same thing on the next tile; Tab goes through all of them.
  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    const tiles = [...row.current.children], at = tiles.findIndex((li) => li.contains(e.target)), to = WAYS[e.key] ? at + WAYS[e.key] : { Home: 0, End: tiles.length - 1 }[e.key]
    if (at < 0 || to === undefined) return
    e.preventDefault()
    const li = tiles[to]
    if (!li) return
    const same = e.target.closest('.gt-way')?.matches('[data-first]') === false ? '.gt-way:not([data-first])' : '.gt-way[data-first]'
    li.querySelector(same).focus({ preventScroll: true })
    const { left, right } = li.getBoundingClientRect(), box = row.current.getBoundingClientRect(), css = getComputedStyle(row.current), [a, b] = [parseFloat(css.paddingLeft), parseFloat(css.paddingRight)]
    if (left < box.left + a) slide(row.current.scrollLeft + left - box.left - a)
    else if (right > box.right - b) slide(row.current.scrollLeft + right - box.right + b)
  }
  const Arrow = ({ way, say, Icon }) => <Button className="gt-arrow" aria-label={say} disabled={!more[way < 0 ? 0 : 1]} icon={<Icon size={18} aria-hidden />} onClick={() => by(way)} />
  return (
    <section className="gt-shelf" aria-label={label}>
      <div className="gt-shelf-head">
        {children}
        {(more[0] || more[1]) && <div className="gt-arrows">{Arrow({ way: -1, say: 'Games before these', Icon: ArrowLeft })}{Arrow({ way: 1, say: 'More games', Icon: ArrowRight })}</div>}
      </div>
      <ul ref={row} className="gt-row" data-lenis-prevent-horizontal onKeyDown={onKeyDown}>
        {games.map((id) => <li key={id} data-stay={`play-${id}`}><GameTile id={id} waits={waits[id]} onPick={onPick} /></li>)}
      </ul>
    </section>
  )
}

const KINDS = [{ kind: 'live', title: 'All at once' }, { kind: 'turns', title: 'Turn by turn' }]
// On a broad window rows of two broad tiles stand over rows of three, so that no
// number of games leaves a hole: 4 is 2 + 2, 5 is 2 + 3, 6 is 3 + 3, 7 is 2 + 2 + 3.
const broad = (n) => [0, 4, 2][n % 3]

export function GameWall({ games = SHELF, waits: known, onPick, as: Heading = 'h2', className = 'text-h2' }) {
  const box = useRef(null), waits = useWaiting(box, known), tile = Heading === 'h2' ? 'h3' : 'h4'
  return (
    <div className="space-y-12">
      {KINDS.map(({ kind, title }, i) => {
        const list = games.filter((id) => GAMES[id].kind === kind)
        return list.length > 0 && (
          <section key={kind} aria-label={title}>
            <Heading className={`${className} text-ink-1`}>{title}</Heading>
            <ul ref={i ? undefined : box} className="gt-wall">
              {list.map((id, at) => <li key={id} data-stay={`play-${id}`}><GameTile id={id} wide={at < broad(list.length)} waits={waits[id]} onPick={onPick} as={tile} /></li>)}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

// The games for several as one dark room: the match on show is a lit table with its
// seats around it, the others stand beside it and wait for their light.
//
//   <GameTable label="Games with other people">
//     <h2>With other people</h2>            what stands above the small ones
//   </GameTable>
//     games={ids}        only these: one fills the room by itself, two to four stand in a row
//
// A game comes onto the table when a pointer rests on it, when it gets the focus (arrow
// keys) and when it is pressed. From there Tab reaches its two ways in.
//
// Nothing around it moves for that: the words take the room of the longest ones, and
// picture, light and frame move by transform and opacity alone.
//
// Seats: the front of the table is your own. Those that light up are the players a match
// needs, the dim ones may stay empty.
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { Clock, Users } from 'lucide-react'
import useMedia from '../../../hooks/useMedia'
import MediaPoster, { useMediaEntry } from '../../redesign/media/MediaPoster'
import { play } from '../../redesign/motion'
import { returning } from '../../redesign/motion/usePlace'
import { useSiteTheme } from '../../redesign/theme'
import { Button, ButtonLink } from '../../ui'
import { SHELF } from '../games'
import { GAMES } from '../shared/games/list.js'
import { sentence, wayTo } from './GameTile'
import { lengthLine, playersLine } from './say'
import throwLight, { LIGHT } from './throwLight'
import useWaiting from './useWaiting'
import './game-table.css'

const REST = 100, STILL = 6     // ms and pixels: a pointer that only crosses the room changes nothing
const CHANGE = 380              // ms, the longest part of a change (game-table.css)
const CLIP = 550                // ms on the table before the match starts to run
const EMPTY = <img src="/media/play-table.webp" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />

// Which game was on the table, for each entry of the history: Back from a table finds it there.
const STORE = 'sid-tables', MOST = 20, here = new Map()
const read = () => { try { return JSON.parse(sessionStorage.getItem(STORE)) || [] } catch { return [] } }
const lastAt = (key) => here.get(key) ?? (returning() ? read().find(([k]) => k === key)?.[1] : undefined)
function keep(key, id) {
  here.set(key, id)
  try { sessionStorage.setItem(STORE, JSON.stringify([...read().filter(([k]) => k !== key), [key, id]].slice(-MOST))) } catch { /* private mode */ }
}

const put = (was, id) => (id === null ? { now: was.now } : id === was.now.id ? was : { now: { id, no: was.now.no + 1, back: SHELF.indexOf(id) < SHELF.indexOf(was.now.id) }, old: was.now })

/** The light of the match, on the floor and in the glass. The new one comes up over the old one. */
function Light({ id }) {
  const box = useRef(null), turn = useRef(0), theme = useSiteTheme(), { entry } = useMediaEntry(`play-${id}`), src = entry?.poster?.dark
  useEffect(() => {
    if (!src) return
    let wanted = true
    throwLight(src, theme).then((paint) => {
      if (!wanted) return
      const el = box.current.children[turn.current % 2]
      paint(el)
      el.style.zIndex = ++turn.current
      play(el, [{ opacity: 0 }, {}], { duration: CHANGE, easing: 'ease-out' })
    }).catch(() => {})
    return () => { wanted = false }
  }, [src, theme])
  return <div ref={box} aria-hidden className="gtb-light" style={{ '--wide': LIGHT.wide, '--high': LIGHT.high }}><canvas width={240} height={155} /><canvas width={240} height={155} /></div>
}

/** Where the others sit: [side, how far along it], the one opposite first. */
function placesFor(others) {
  const side = others > 5 ? 2 : others > 2 ? 1 : 0, top = others - 2 * side, along = (n) => Array.from({ length: n }, (_, i) => (i + 1) / (n + 1))
  return [...along(top).sort((a, b) => Math.abs(a - 0.5) - Math.abs(b - 0.5)).map((at) => ['top', at]), ...along(side).flatMap((at) => [['left', at], ['right', at]])]
}
function Seats({ id, taken }) {
  const { seats } = GAMES[id], least = Math.min(...seats) - 1
  return (
    <div aria-hidden className="gtb-seats">
      {placesFor(Math.max(...seats) - 1).map(([side, at], i) => <i key={`${id} ${i}`} data-side={side} data-lit={i < least || undefined} data-taken={(taken && i === 0) || undefined} style={{ '--at': `${at * 100}%`, '--i': i }} />)}
      <i data-side="front" data-lit style={{ '--at': '50%' }} />
    </div>
  )
}

const Waits = ({ id, waits }) => <Link to={waits.to} className="gt-waits"><i aria-hidden />{waits.n === 1 ? 'Somebody waits' : `${waits.n} tables wait`}<span className="sr-only"> for {GAMES[id].name}</span></Link>

export default function GameTable({ games = SHELF, label, children }) {
  const { key } = useLocation(), box = useRef(null), table = useRef(null), small = useRef(null), frame = useRef(null)
  const [{ now, old }, show] = useReducer(put, null, () => { const last = lastAt(key); return { now: { id: games.includes(last) ? last : games[0], no: 0 } } })
  if (!games.includes(now.id)) show(games[0])
  const { id } = now, waits = useWaiting(box), length = lengthLine(id), few = games.length < 5
  useEffect(() => { keep(key, id) }, [key, id])
  useEffect(() => { if (old) { const t = setTimeout(show, CHANGE + 40, null); return () => clearTimeout(t) } }, [old])

  // The pointer has to come to rest: on the way from a small table to the ways in it
  // crosses others.
  const rest = useRef({ id: null })
  const stop = () => { clearTimeout(rest.current.t); rest.current = { id: null } }
  useEffect(() => () => clearTimeout(rest.current.t), []) // eslint-disable-line react-hooks/exhaustive-deps
  const onPointerMove = (e) => {
    if (e.pointerType === 'touch') return
    const to = e.target.closest('[data-game]')?.dataset.game, was = rest.current
    if (!to) return stop()
    if (to === was.id && Math.hypot(e.clientX - was.x, e.clientY - was.y) < STILL) return
    clearTimeout(was.t)
    const mine = rest.current = { id: to, x: e.clientX, y: e.clientY }
    mine.t = setTimeout(requestAnimationFrame, REST, () => { if (rest.current === mine) show(to) }) // after a slow frame the way of the pointer is told first
  }

  // The clip: with a mouse or the keyboard while somebody is in the room, on a touch
  // screen while the table is in view. Only the match on the table ever runs.
  const finger = useMedia('(hover: none)'), calm = useReducedMotion(), [near, setNear] = useState(false), [clip, setClip] = useState(null)
  useEffect(() => {
    if (!finger) return
    const io = new IntersectionObserver(([e]) => setNear(e.intersectionRatio > 0.7), { threshold: [0.7] })
    io.observe(table.current)
    return () => { io.disconnect(); setNear(false) }
  }, [finger])
  useEffect(() => {
    if (!near || calm || navigator.connection?.saveData) return setClip(null)
    const t = setTimeout(setClip, CLIP, now.no)
    return () => clearTimeout(t)
  }, [near, calm, now.no])
  const by = finger ? {} : { onPointerEnter: () => setNear(true), onPointerLeave: () => { stop(); setNear(false) }, onFocus: () => setNear(true), onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setNear(false) } }

  // The frame glides to the game on the table.
  useLayoutEffect(() => {
    const el = frame.current, list = small.current
    if (!el) return
    const settle = () => {
      const li = list.querySelector(`[data-game="${id}"]`), pic = li?.querySelector('.gtb-pic')
      if (pic) Object.assign(el.style, { width: `${pic.offsetWidth}px`, height: `${pic.offsetHeight}px`, transform: `translate(${li.offsetLeft + pic.offsetLeft}px, ${li.offsetTop + pic.offsetTop}px)` })
    }
    const sizes = new ResizeObserver(settle)
    sizes.observe(list)
    settle()
    return () => sizes.disconnect()
  }, [id, games])

  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    const all = [...small.current.children], at = all.findIndex((li) => li.contains(e.target)), line = all.filter((li) => li.offsetTop === all[0].offsetTop).length
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + line, ArrowUp: at - line, Home: 0, End: all.length - 1 }[e.key]
    if (at < 0 || to === undefined) return
    e.preventDefault()
    all[to]?.querySelector('.gtb-small').focus()
  }

  const layer = ({ id, no, back }, on) => (
    <div key={no} className="gtb-match" aria-hidden={!on || undefined} style={{ '--way': back ? -1 : 1 }}>
      <div className="gtb-inner"><MediaPoster slug={`play-${id}`} title={GAMES[id].name} alt={`A match of ${GAMES[id].name}`} className="h-full" play={clip === no} now={no > 0} fallback={EMPTY} /></div>
      {no > 0 && <b aria-hidden />}
    </div>
  )
  const n = games.length
  return (
    <section ref={box} className="gtb" aria-label={label} data-stay="play-table" data-few={few || undefined} style={{ '--wide-n': Math.max(n < 10 ? 3 : 4, Math.ceil(n / 3)), '--half': Math.ceil(n / 2), '--slim': n < 5 ? n : 3, '--n': n }} {...by}>
      <div className="gtb-head">{children}</div>
      {n > 1 && (
        <div className="gtb-others">
          <ul ref={small} aria-label="Choose a game" onPointerMove={onPointerMove} onPointerLeave={stop} onKeyDown={onKeyDown}>
            {games.map((g) => (
              <li key={g} data-game={g} data-waits={waits[g] ? '' : undefined}>
                <Button variant="bare" className="gtb-small" aria-pressed={g === id} tabIndex={g === id ? 0 : -1} onClick={() => show(g)} onFocus={() => show(g)}>
                  <span aria-hidden className="gtb-pic"><MediaPoster slug={`play-${g}`} title={GAMES[g].name} className="h-full" play={false} fallback={EMPTY} /></span>
                  <span className="gtb-label">{GAMES[g].name}</span>
                </Button>
                {waits[g] && <Waits id={g} waits={waits[g]} />}
              </li>
            ))}
          </ul>
          <span ref={frame} aria-hidden className="gtb-frame" />
        </div>
      )}
      <div ref={table} className="gtb-table">
        <Light id={id} />
        <Seats id={id} taken={!!waits[id]} />
        <div className="gtb-top">{old && layer(old)}{layer(now, true)}</div>
        {waits[id] && <Waits id={id} waits={waits[id]} />}
      </div>
      <div className="gtb-words">
        <div className="gtb-say">
          <div key={id} className="gtb-game">
            <h3 className="gtb-name">{GAMES[id].name}</h3>
            <p className="gtb-goal">{sentence(GAMES[id].goal)}</p>
            <p className="gtb-facts"><span><Users size={15} aria-hidden />{playersLine(id)}</span>{length && <span><Clock size={15} aria-hidden />{length}</span>}</p>
          </div>
          {games.map((g) => <div key={g} aria-hidden className="gtb-room"><p className="gtb-name">{GAMES[g].name}</p><p className="gtb-goal">{sentence(GAMES[g].goal)}</p><p className="gtb-facts">&nbsp;</p></div>)}
        </div>
        <div className="gtb-ways">
          <ButtonLink to={wayTo(id)} variant="primary" size="large" aria-label={`Open a table: ${GAMES[id].name}`}>Open a table</ButtonLink>
          <ButtonLink to={wayTo(id, true)} size="large" aria-label={`Against the computer: ${GAMES[id].name}`}>Against the computer</ButtonLink>
        </div>
      </div>
    </section>
  )
}

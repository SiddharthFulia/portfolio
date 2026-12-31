// The games for several as one dark room: the match on show is a lit table with its
// players behind it, the others stand beside it and wait for their light.
//
//   <GameTable label="Games with other people">
//     <h2>With other people</h2>            what stands above the small ones
//   </GameTable>
//     games={ids}        only these: one fills the room by itself, two to four stand in a row
//
// A game comes onto the table when a pointer rests on it, when it gets the focus (arrow
// keys) and when it is pressed. A press on the game that is there already opens a table,
// and so does Enter. Tab leads from it to its two ways in.
//
// Nothing around it moves for that: the words take the room of the longest ones, and
// picture, light, people and frame move by transform and opacity alone. Only when a press
// brings up words that are out of sight, the page glides as far as they need.
//
// Over its far edge look as many as may play.
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { Clock, Users } from 'lucide-react'
import useMedia from '../../../hooks/useMedia'
import Heart from '../../arcade/likes/Heart'
import MediaPoster, { useMediaEntry } from '../../redesign/media/MediaPoster'
import { play } from '../../redesign/motion'
import { returning } from '../../redesign/motion/usePlace'
import { useSiteTheme } from '../../redesign/theme'
import { jumpTo } from '../../redesign/ui/underHeader'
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
const GLIDE = 340, AIR = 12     // ms and pixels, when the page has to follow a press
const UP = 72                   // pixels: on a touch screen the round button back to the top stands down there
const PEOPLE = 10               // faces in play-people.webp (scripts/play-people.mjs)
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

function People({ id }) {
  const most = Math.max(...GAMES[id].seats), first = SHELF.indexOf(id) * 3
  return (
    <div aria-hidden className="gtb-people">
      {Array.from({ length: most }, (_, i) => <i key={`${id} ${i}`} style={{ '--i': Math.abs(i - (most - 1) / 2) }}><img src="/media/play-people.webp" alt="" loading="lazy" style={{ translate: `${((first + i) % PEOPLE) * (-100 / PEOPLE)}% 0` }} /></i>)}
    </div>
  )
}

function About({ id }) {
  const length = lengthLine(id)
  return (
    <>
      <p className="gtb-goal">{sentence(GAMES[id].goal)}</p>
      <p className="gtb-facts"><span><Users size={15} aria-hidden />{playersLine(id)}</span>{length && <span><Clock size={15} aria-hidden />{length}</span>}</p>
    </>
  )
}

/** Rows that all reach both edges, whatever the number: 13 stand as 4, 5 and 4. [columns, how many of them each one takes] */
function inRows(n, rows) {
  const upTo = (row) => Math.round((row * n) / rows), each = Array.from({ length: rows }, (_, i) => upTo(i + 1) - upTo(i))
  let columns = each[0]
  while (each.some((m) => columns % m)) columns += each[0]
  return [columns, each.flatMap((m) => Array(m).fill(columns / m))]
}
/** For a broad window, one between, and a phone. */
const rowsFor = (n) => [n < 7 ? 2 : n < 16 ? 3 : 4, n < 8 ? 1 : n < 15 ? 2 : 3, n < 5 ? 1 : Math.max(Math.ceil(n / 4), Math.min(4, Math.ceil(n / 3)))].map((rows) => inRows(n, rows))

/** The page follows a press, but only when what was brought up is out of sight, and no further than it has to. */
let gliding = 0
function bringIntoView(el) {
  const { top, bottom } = el.getBoundingClientRect(), is = (query) => window.matchMedia(query).matches
  const sky = document.querySelector('.rail-dock')?.getBoundingClientRect().bottom ?? 0, ground = window.innerHeight - (is('(hover: none)') ? UP : 0)
  if (top >= sky && bottom <= ground) return
  const up = top - sky - AIR, by = up < 0 ? up : Math.min(up, bottom - ground + AIR)
  const from = window.scrollY, start = performance.now(), calm = is('(prefers-reduced-motion: reduce)')
  const mine = ++gliding, leave = () => { gliding++ }, ends = ['touchstart', 'wheel', 'keydown']
  for (const e of ends) window.addEventListener(e, leave, { once: true, passive: true })
  // Step by step, so that the header does not take it for scrolling up and come down over it.
  const step = (now) => {
    const t = calm ? 1 : Math.min(1, Math.max(0, now - start) / GLIDE)
    if (mine === gliding) jumpTo(from + by * (1 - (1 - t) ** 3))
    if (mine === gliding && t < 1) requestAnimationFrame(step)
    else for (const e of ends) window.removeEventListener(e, leave)
  }
  step(start)
}

const Waits = ({ id, waits }) => <Link to={waits.to} className="gt-waits"><i aria-hidden />{waits.n === 1 ? 'Somebody waits' : `${waits.n} tables wait`}<span className="sr-only"> for {GAMES[id].name}</span></Link>

export default function GameTable({ games = SHELF, label, children }) {
  const { key } = useLocation(), box = useRef(null), table = useRef(null), words = useRef(null), small = useRef(null), frame = useRef(null)
  const [{ now, old }, show] = useReducer(put, null, () => { const last = lastAt(key); return { now: { id: games.includes(last) ? last : games[0], no: 0 } } })
  if (!games.includes(now.id)) show(games[0])
  const { id } = now, waits = useWaiting(box), n = games.length, few = n < 5, rows = useMemo(() => rowsFor(n), [n])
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
    const io = new IntersectionObserver((seen) => setNear(seen.at(-1).intersectionRatio > 0.7), { threshold: [0.7] })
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
    const all = [...small.current.children], at = all.findIndex((li) => li.contains(e.target)), li = all[at]
    if (!li) return
    // Rows can hold different numbers: up and down lead to the one that stands nearest.
    const row = (way) => { const tops = [...new Set(all.map((o) => o.offsetTop))], top = tops[tops.indexOf(li.offsetTop) + way], off = (o) => Math.abs(o.offsetLeft + o.offsetWidth / 2 - li.offsetLeft - li.offsetWidth / 2); return all.filter((o) => o.offsetTop === top).sort((a, b) => off(a) - off(b))[0] }
    const to = { ArrowRight: () => all[at + 1], ArrowLeft: () => all[at - 1], ArrowDown: () => row(1), ArrowUp: () => row(-1), Home: () => all[0], End: () => all.at(-1) }[e.key]
    if (!to) return
    e.preventDefault()
    to()?.querySelector('.gtb-small').focus()
  }
  // What lay on the table when the press began: the press itself gives the focus, and that already changes it.
  const lay = useRef(null)
  const onPress = (e, g) => {
    if ((e.detail ? lay.current : id) === g) return words.current.querySelector('.gtb-ways a').click()
    show(g)
    bringIntoView(words.current)
  }

  const layer = ({ id, no, back }, on) => (
    <div key={no} className="gtb-match" aria-hidden={!on || undefined} style={{ '--way': back ? -1 : 1 }}>
      <div className="gtb-inner"><MediaPoster slug={`play-${id}`} title={GAMES[id].name} alt={`A match of ${GAMES[id].name}`} className="h-full" play={clip === no} now={no > 0} fallback={EMPTY} /></div>
      {no > 0 && <b aria-hidden />}
    </div>
  )
  return (
    <section ref={box} className="gtb" aria-label={label} data-stay="play-table" data-own-corner data-few={few || undefined} style={{ '--n': n, '--broad': rows[0][0], '--mid': rows[1][0], '--slim': rows[2][0] }} {...by}>
      <div className="gtb-head">{children}</div>
      {n > 1 && (
        <div className="gtb-others">
          <ul ref={small} aria-label="Choose a game" onPointerMove={onPointerMove} onPointerLeave={stop} onPointerDown={() => { lay.current = id }} onKeyDown={onKeyDown}>
            {games.map((g, i) => (
              <li key={g} data-game={g} data-waits={waits[g] ? '' : undefined} style={{ '--in-broad': rows[0][1][i], '--in-mid': rows[1][1][i], '--in-slim': rows[2][1][i] }}>
                <Button variant="bare" className="gtb-small" aria-current={g === id || undefined} tabIndex={g === id ? 0 : -1} onClick={(e) => onPress(e, g)} onFocus={() => show(g)}>
                  <span aria-hidden className="gtb-pic"><MediaPoster slug={`play-${g}`} title={GAMES[g].name} className="h-full" play={false} fallback={EMPTY} /></span>
                  <span className="gtb-label">{GAMES[g].name}{g === id && <span className="sr-only">: open a table</span>}</span>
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
        <People id={id} />
        <div className="gtb-top">{old && layer(old)}{layer(now, true)}</div>
        {waits[id] && <Waits id={id} waits={waits[id]} />}
      </div>
      <div ref={words} className="gtb-words">
        <div className="gtb-say">
          <div key={id} className="gtb-game">
            <Heart game={`play-${id}`} title={GAMES[id].name} look="card" className="float-right -my-[9px]" />
            <h3 className="gtb-name">{GAMES[id].name}</h3>
            <About id={id} />
          </div>
          {games.map((g) => <div key={g} aria-hidden className="gtb-room"><p className="gtb-name">{GAMES[g].name}</p><About id={g} /></div>)}
        </div>
        <div className="gtb-ways">
          <ButtonLink to={wayTo(id)} variant="primary" size="large" aria-label={`Open a table: ${GAMES[id].name}`}>Open a table</ButtonLink>
          <ButtonLink to={wayTo(id, true)} size="large" aria-label={`Against the computer: ${GAMES[id].name}`}>Against the computer</ButtonLink>
        </div>
      </div>
    </section>
  )
}

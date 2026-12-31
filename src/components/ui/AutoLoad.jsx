// The list and what comes after it: asks for the next part about one screen
// before the end is reached, shows placeholders in the shape of the real cards
// while something is fetched, and says how much there is.
//
//   <AutoLoad feed={feed} className="grid grid-cols-2 gap-3" unit={['launch', 'launches']}
//     skeleton={<CardBones />} empty={<p>…</p>}>
//     {feed.items.map(…)}
//   </AutoLoad>
//
//   feed      from useAutoLoad() or useReveal()
//   rows      the rows that are shown, when the page filters what is loaded
//   layout    'masonry' for cards of different heights (columns from [--cols:n])
//   how       how new cards come in, see redesign/motion/Arrive
// A child with data-head is a heading between the cards: drawn, not counted.
import { Children, forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Arrive, onScreen, play, SPRING } from '../redesign/motion'
import Button from './Button'
import { placeMasonry } from './masonry'
import { restFarCards } from './farCards'
import { BUSY } from './useAutoLoad'
import './autoLoad.css'

const FOCUSABLE = 'a[href], button:not(:disabled), [tabindex="0"]'

// The panel or dialog the list scrolls in; null when that is the page itself.
const scrollerOf = (el) => {
  let up = el.parentElement
  while (up && up !== document.body) {
    if (/auto|scroll/.test(getComputedStyle(up).overflowY)) return up
    up = up.parentElement
  }
  return null
}

/** One grey bar of a placeholder card. */
export const Bone = ({ className = '' }) => <span aria-hidden className={`al-bar ${className}`} />

const Cards = forwardRef(function Cards({ as: Tag, masonry, bones, skeleton, children, ...rest }, ref) {
  const own = useRef(null)
  const both = useCallback((el) => { own.current = el; ref(el) }, [ref])
  // Before <Arrive> looks where the cards are.
  useLayoutEffect(() => { if (masonry) placeMasonry(own.current) })
  useEffect(() => {
    if (!masonry) return undefined
    const ro = new ResizeObserver(() => { if (own.current) placeMasonry(own.current) })
    ro.observe(own.current)
    return () => ro.disconnect()
  }, [masonry])
  const Item = Tag === 'ul' ? 'li' : 'div'
  return (
    <Tag ref={both} {...rest}>
      {children}
      {Array.from({ length: bones }, (_, i) => (
        <Item key={`bone-${i}`} data-mo-ghost="" data-bone="" aria-hidden className="al-bone mo-sweep">{skeleton}</Item>
      ))}
    </Tag>
  )
})

function End({ count, total, unit }) {
  const root = useRef(null)
  useEffect(() => onScreen(root.current, () => {
    const [left, text, right] = root.current.children
    play(left, [{ scale: '0 1' }, { scale: '1 1' }], { duration: 700 })
    play(right, [{ scale: '0 1' }, { scale: '1 1' }], { duration: 700 })
    play(text.firstElementChild, [{ scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 460, easing: SPRING })
  }), [])
  const part = total != null && count < total
  return (
    <div ref={root} className="al-end">
      <i />
      <p>
        <span className="serif-accent">{count.toLocaleString()}</span>
        {part ? `of ${total.toLocaleString()} ` : ''}{unit[total === 1 || (!part && count === 1) ? 0 : 1]}
      </p>
      <i />
    </div>
  )
}

/** A busy source is asked again by itself: says so, and how long that takes. */
function Waiting({ from, until }) {
  const left = () => Math.max(0, Math.ceil((until - Date.now()) / 1000))
  const [seconds, setSeconds] = useState(left)
  const ring = useRef(null)
  useEffect(() => {
    setSeconds(left())
    const tick = setInterval(() => setSeconds(left()), 250)
    const run = play(ring.current, [{ strokeDashoffset: 0 }, { strokeDashoffset: 100 }], { duration: until - from, easing: 'linear' })
    if (run) run.currentTime = Date.now() - from
    return () => { clearInterval(tick); run?.cancel() }
  }, [from, until]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="al-wait mo-rise">
      <span aria-hidden className="al-clock">
        <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" /><circle ref={ring} cx="22" cy="22" r="20" pathLength="100" /></svg>
        <b>{seconds}</b>
      </span>
      <p><strong>The source is busy</strong>{seconds ? 'It limits requests, so this tries again by itself.' : 'Asking again now.'}</p>
    </div>
  )
}

export default function AutoLoad({
  feed, rows = feed.items, unit = ['item', 'items'], as = 'div', layout, how, className = '', skeleton,
  first = 8, empty = null, children, ...rest
}) {
  const { status, host, next, batches } = feed
  let count = 0
  let heads = 0
  Children.forEach(children, (c) => { if (c) { if ('data-head' in (c.props || {})) heads += 1; else count += 1 } })
  const marker = useRef(null)
  const foot = useRef(null)
  const pressed = useRef(null)
  const [cols, setCols] = useState(1)

  // The page can filter everything away while there is still more to look through.
  const searching = !count && status === 'idle'
  const filling = status === 'more' || searching
  // While a busy source is waited for, the message stands there instead.
  // As many as came last time, so the page below stays where it is when they arrive.
  const usual = rows === feed.items ? Math.min(feed.added, 60) : 0
  const bones = !count && (feed.busy || searching) && status !== 'error' ? first
    : filling && !feed.old && !feed.waits ? Math.max(usual, ((cols - (count % cols)) % cols) + Math.max(cols * 2, 3)) : 0

  // Placeholders and cards that are not drawn yet get the height of a real card.
  const measure = () => {
    const el = host.current
    const card = el?.querySelector(':scope > :not([data-mo-ghost]):not([data-head])')
    if (!card) return
    card.style.contentVisibility = 'visible' // a card that was never drawn has no height of its own yet
    const high = card.offsetHeight
    card.style.contentVisibility = ''
    if (high) el.style.setProperty('--al-h', `${high}px`)
    const look = getComputedStyle(el)
    setCols(layout === 'masonry'
      ? parseInt(look.getPropertyValue('--cols'), 10) || 1
      : look.display === 'grid' ? look.gridTemplateColumns.split(' ').length : 1)
  }
  const some = count > 0
  useLayoutEffect(measure, [some, feed.key]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status !== 'idle' || feed.old) return undefined
    // Watching starts anew after every part, so one that does not fill the
    // screen is followed by the next. A quick flick or one jump can end below the
    // list: then the next part comes in under the visitor, who would sit in the
    // footer of a half finished list otherwise. Not when the focus is down there:
    // that is where the visitor wants to be.
    const root = scrollerOf(marker.current)
    const page = root || document.documentElement
    let asked = false
    const ask = (past) => {
      if (asked) return
      asked = true
      near.disconnect()
      above.disconnect()
      page.style.overflowAnchor = past ? 'none' : ''
      measure()
      next()
    }
    const inIt = (seen) => seen[seen.length - 1].isIntersecting
    const near = new IntersectionObserver((seen) => { if (inIt(seen)) ask(false); else page.style.overflowAnchor = '' }, { root, rootMargin: '0px 0px 100% 0px' })
    // One of its own: a jump from far above the end to far below it changes nothing for the other.
    const above = new IntersectionObserver((seen) => {
      if (inIt(seen) && !(foot.current.compareDocumentPosition(document.activeElement) & Node.DOCUMENT_POSITION_FOLLOWING)) ask(true)
    }, { root, rootMargin: '1000000px 0px -100% 0px' })
    near.observe(marker.current)
    above.observe(marker.current)
    return () => { near.disconnect(); above.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, feed.old, feed.items, count, next])

  useEffect(() => () => { document.documentElement.style.overflowAnchor = '' }, [])

  useLayoutEffect(() => (host.current ? restFarCards(host.current, scrollerOf(host.current)) : undefined), [rows, count, host])

  // Another search or filter is another list: it is read from its first card.
  const shown = useRef(feed.key)
  useLayoutEffect(() => {
    const el = host.current || marker.current
    const before = shown.current
    shown.current = feed.key
    if (before === undefined || before === feed.key) return
    const box = scrollerOf(el)
    const above = el.getBoundingClientRect().top - (box ? box.getBoundingClientRect().top : 0)
    if (above < 0) (box || window).scrollBy({ top: above - (box ? 0 : 120), behavior: 'instant' })
  }, [feed.key, host])

  // Back from a detail page: the card that was clicked is where it was. Cards
  // above it are drawn for the first time now and may change their height.
  useEffect(() => {
    const { place } = feed
    if (!place) return undefined
    const go = () => {
      const card = host.current?.children[place.index]
      if (card) (scrollerOf(host.current) || window).scrollBy({ top: card.getBoundingClientRect().top - place.top, behavior: 'instant' })
    }
    const soon = requestAnimationFrame(go)
    const later = [120, 400].map((ms) => setTimeout(go, ms))
    return () => { cancelAnimationFrame(soon); later.forEach(clearTimeout) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // The button that asked for more is gone when the answer is here: the keyboard
  // goes on with the first new card.
  const press = () => { pressed.current = count; foot.current?.focus({ preventScroll: true }); next() }
  useEffect(() => {
    if (pressed.current == null || feed.busy) return
    const at = pressed.current
    pressed.current = null
    if (document.activeElement !== foot.current) return
    const card = host.current?.children[at]
    const target = card?.matches(FOCUSABLE) ? card : card?.querySelector(FOCUSABLE)
    target?.focus({ preventScroll: true })
  }, [feed.busy, count, host])

  const all = feed.total == null ? null : feed.total - heads
  const local = rows !== feed.items      // the page's own filter is on
  const done = status === 'done' && !feed.old
  const why = status !== 'error' ? '' : BUSY.test(feed.error) ? 'The source is still busy. Please try again in a few minutes.'
    : count ? 'The next ones did not load.' : 'This did not load.'

  const waits = feed.busy && feed.waits && <Waiting {...feed.waits} />

  return (
    <>
      {(!count || feed.old) && waits}
      {(count > 0 || bones > 0) && (
        <Arrive how={how} watch={rows}>
          <Cards
            {...rest}
            as={as} ref={host} masonry={layout === 'masonry'} bones={bones} skeleton={skeleton}
            className={`al-list ${layout === 'masonry' ? 'al-masonry ' : ''}${className}`}
            aria-busy={feed.busy}
            data-mo-wait={(feed.old && count > 0) || undefined}
            onClickCapture={feed.keep && ((e) => feed.keep([...host.current.children].find((el) => el.contains(e.target))))}
          >
            {children}
          </Cards>
        </Arrive>
      )}
      {!count && done && empty}

      <div ref={marker} aria-hidden className="al-marker" />
      <div ref={foot} tabIndex={-1} className="al-foot">
        {count > 0 && !feed.old && waits}
        {why && (
          <div className="al-stop mo-rise">
            <p>{why}</p>
            <Button size="large" onClick={press}>Try again</Button>
          </div>
        )}
        {done && count > 0 && batches > 1 && <End count={count} total={local ? count : all} unit={unit} />}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {why || (waits ? 'The source is busy, asking again by itself' : feed.busy || !count ? '' : `${count.toLocaleString()} ${unit[count === 1 ? 0 : 1]}${done ? ', that is all' : ' so far'}`)}
      </p>
    </>
  )
}

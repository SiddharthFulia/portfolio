// Lists that arrive in order and rearrange instead of being swapped.
//
//   <Arrive watch={items}>
//     <div className="grid …">{items.map(…)}</div>
//   </Arrive>
//
// Wraps one element and adds nothing to the page. When `watch` changes, cards
// that stay travel to their new place, new ones arrive one after the other and
// removed ones step back. Cards below the fold come up when they are reached.
// how: "rise" (default) · "deal" (cards from the button that was clicked)
//      · "photo" (pictures settle into their frame) · "row" (from the left)
//      · "right" (from the right edge)
import { Children, Component, cloneElement } from 'react'
import { play, still, stop, inView, whenReached, forget, lastClick, clickedJustNow } from './play'

const picture = (el) => (el.tagName === 'IMG' ? null : el.querySelector('img, video, canvas'))

const settle = (el, delay, by = 1.1) => {
  const pic = picture(el)
  if (pic && pic.offsetHeight > 60) play(pic, [{ scale: by }, { scale: 1 }], { duration: 600, delay, id: 'settle' })
}

const ENTER = {
  rise: (el, delay) => {
    play(el, [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 400, delay })
    settle(el, delay)
  },
  photo: (el, delay) => {
    play(el, [{ opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1 }], { duration: 400, delay })
    settle(el, delay, 1.2)
  },
  row: (el, delay) => {
    play(el, [{ opacity: 0, translate: '-14px 0' }, { opacity: 1, translate: '0 0' }], { duration: 340, delay })
  },
  right: (el, delay) => {
    play(el, [{ opacity: 0, translate: '40px 0' }, { opacity: 1, translate: '0 0' }], { duration: 380, delay })
  },
  deal: (el, delay, rect, i) => {
    const fromClick = clickedJustNow()
    const dx = fromClick ? lastClick.x - (rect.left + rect.width / 2) : -40
    const dy = fromClick ? lastClick.y - (rect.top + rect.height / 2) : -60
    play(el, [
      { opacity: 0, translate: `${dx}px ${dy}px`, rotate: `${i % 2 ? 9 : -9}deg`, scale: 0.5 },
      { opacity: 1, offset: 0.35 },
      { opacity: 1, translate: '0 0', rotate: '0deg', scale: 1 },
    ], { duration: 440, delay })
  },
}

const skips = '.cv-auto, .cv-auto-lg'
// In a skipped section far from the screen nobody sees anything travel, and asking
// where its cards are would make the browser draw up all of it.
const asleep = (host) => { const box = host.closest(skips); return !!box && box.style.contentVisibility !== 'visible' && !inView(box.getBoundingClientRect()) }

// A list counts as changed when its entries did, not when it was built anew.
const same = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]))

const cards = (host) => [...host.children].filter((el) => !el.hasAttribute('data-mo-ghost'))
const spread = (n, room = 200) => Math.min(45, room / Math.max(1, n - 1))

function arrive(items, how) {
  const enter = ENTER[how] || ENTER.rise
  const seen = items.filter(({ rect }) => inView(rect))
  const step = spread(seen.length)
  seen.forEach(({ el, rect }, i) => enter(el, i * step, rect, i))
  for (const { el, rect } of items) {
    if (rect.top < window.innerHeight) continue
    whenReached(el, (n) => {
      play(el, [{ translate: '0 44px' }, { translate: '0 0' }], { duration: 560, delay: Math.min(n, 5) * 45 })
      settle(el, Math.min(n, 5) * 45, 1.14)
    })
  }
}

// Sections that are skipped while off screen (cv-auto) also cut off whatever
// leaves their box, so they are opened while cards travel through it.
const opened = new WeakMap()
function openSection(host) {
  for (let box = host.closest(skips); box; box = box.parentElement?.closest(skips)) {
    const el = box
    clearTimeout(opened.get(el))
    el.style.contentVisibility = 'visible'
    opened.set(el, setTimeout(() => { el.style.contentVisibility = '' }, 520))
  }
}

function stepBack(host, el, old) {
  const box = host.getBoundingClientRect()
  const ghost = el
  ghost.setAttribute('data-mo-ghost', '')
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  const layer = document.createElement('div')
  layer.setAttribute('data-mo-ghost', '')
  layer.setAttribute('aria-hidden', 'true')
  // Placed against the host without touching its layout.
  layer.style.cssText = `position:absolute;margin:0;pointer-events:none;width:${old.width}px;height:${old.height}px;left:${host.offsetLeft + host.clientLeft + old.left - box.left}px;top:${host.offsetTop + old.top - box.top}px`
  if (getComputedStyle(host).position !== 'static') {
    layer.style.left = `${old.left - box.left - host.clientLeft}px`
    layer.style.top = `${old.top - box.top - host.clientTop}px`
  }
  layer.append(ghost)
  host.append(layer)
  const run = layer.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.92 }], { duration: 160, easing: 'ease-in', fill: 'forwards' })
  const away = () => layer.remove()
  run.onfinish = away
  run.oncancel = away
}

export default class Arrive extends Component {
  host = null

  setHost = (el) => {
    this.host = el
    const { ref } = Children.only(this.props.children)
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }

  componentDidMount() {
    if (!this.host || still()) return
    arrive(cards(this.host).map((el) => { stop(el); return { el, rect: el.getBoundingClientRect() } }), this.props.how)
  }

  getSnapshotBeforeUpdate(prev) {
    if (same(prev.watch, this.props.watch) || !this.host || still() || asleep(this.host)) return null
    return { host: this.host, was: new Map(cards(this.host).map((el) => [el, el.getBoundingClientRect()])) }
  }

  componentDidUpdate(_, __, before) {
    if (!before || !this.host) return
    const { was } = before
    const now = cards(this.host)
    now.forEach((el) => stop(el))
    const fresh = []
    const moves = []
    for (const el of now) {
      const rect = el.getBoundingClientRect()
      const old = before.host === this.host ? was.get(el) : null
      if (!old) fresh.push({ el, rect })
      else if ((inView(rect) || inView(old)) && Math.abs(old.left - rect.left) + Math.abs(old.top - rect.top) > 1) moves.push([el, old, rect])
    }
    if (moves.length) openSection(this.host)
    for (const [el, old, rect] of moves) {
      forget(el)
      play(el, [{ translate: `${old.left - rect.left}px ${old.top - rect.top}px` }, { translate: '0 0' }], { duration: 440 })
    }
    if (before.host === this.host && (now.length > fresh.length || !fresh.length) && !this.props.plain) {
      const gone = [...was].filter(([el, old]) => !el.isConnected && inView(old)).slice(0, 12)
      for (const [el, old] of gone) stepBack(this.host, el, old)
    }
    arrive(fresh, this.props.how)
  }

  render() {
    return cloneElement(Children.only(this.props.children), { ref: this.setHost })
  }
}

// Turns the pages. All real pages stand side by side in a shelf that shows one
// spread, so what is open is simply how far the shelf is scrolled. Whatever
// scrolls it (find in page, a link to a chapter, a screen reader) is followed:
// the book opens there and the page scroll moves along.
//
// The page scroll says which spread should be open; a critically damped spring
// follows it. When scrolling slows down halfway, the page finishes turning.
// Once it has stopped, the scroll position moves on to that spread, which
// nobody sees while the book is pinned. So the next bit turns the next page.
import { getTier } from '../../../lib/perfTier'
import { createSheet } from './sheet'

const DWELL = 0.1 // share of a step, at either end, in which the spread lies still
const TAIL = 0.2 // share of a step the last spread stays pinned (also in book.css)
const REST_MS = 170 // no scrolling for this long counts as stopped
const SLOW_SCROLL = 0.14 // px per ms; below this a turning page finishes by itself
const PEEK = 0.055 // how far a corner lifts under the mouse
const SLOW_MS = 24
const FEW = 5 // strips on a slow computer; a fast one gets 7 on a page of a phone, 10 otherwise
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 200))
const never = window.cancelIdleCallback || clearTimeout

export function createBook({ track, pin, book, calm, onSpread, scrollTo }) {
  const find = (name) => book.querySelector(`.bk-${name}`)
  const shelf = find('shelf'), landing = find('landing'), turn = find('turn')
  const castRight = find('cast-right').style, castLeft = find('cast-left').style
  const readStack = find('stack-left').style, restStack = find('stack-right').style
  const pages = [...shelf.children]
  const gone = new AbortController()
  const on = (target, type, fn, options) => target.addEventListener(type, fn, { signal: gone.signal, passive: true, ...options })

  let per, count, width, start, end, step, flat
  let strips, slow = 0
  const sheets = new Map() // 'lo-hi' → sheet: the one in use and its neighbours
  let shown = null, told = null
  let placed = 0 // where we put the shelf

  // The book lies open at `lo` (t = 0) or `hi` (t = 1), or a sheet is on its way.
  let lo = 0, hi = 1, t = 0, v = 0
  let raf = 0, last = 0, idle = 0, seen = false
  let scrollAt = window.scrollY, speed = 0, movedAt = -1e9, dir = 1
  let aimed = 0 // the spread to show; between two spreads while scrolling
  let hold = null // where a page that finishes by itself is going
  let acted = -1e9, leapt = 0 // when a person last scrolled, and the browser by itself
  let shownAt = -1e9 // when the browser last opened a page of the shelf
  let sent = null, sentAt = 0, tries = 0 // the scroll position we asked for and are waiting for
  let held = false // a finger or the mouse is down
  let drag = null, peek = 0
  let from = null, rested = 0 // the spread a finger started at

  const open = () => (t > 0.5 ? hi : lo)
  const scrollFor = (k) => Math.round(start + step * (k && k + DWELL / 2))
  const fromScroll = () => {
    const q = clamp((scrollAt - start) / step, 0, count - 1), k = Math.floor(q)
    return Math.min(count - 1, k + clamp((q - k - DWELL) / (1 - 2 * DWELL)))
  }
  const pinned = () => scrollAt >= start - 2 && scrollAt <= end + 2
  // However far a flick coasts, it turns one page.
  const wanted = () => (from !== null && pinned() ? clamp(fromScroll(), from - 1, from + 1) : fromScroll())

  // Between two spreads the shelf has a gap as wide as itself. However a browser
  // brings a word into view, the nearest spread is then the right one.
  const pitch = () => 2 * per * width
  const putShelf = (k) => { if (placed !== k * pitch()) shelf.scrollLeft = placed = k * pitch() }

  const drop = () => {
    sheets.forEach((s) => s.el.remove())
    sheets.clear()
    shown = null
  }
  const sheetFor = (a, b) => {
    const key = `${a}-${b}`
    if (!sheets.has(key)) sheets.set(key, createSheet(turn, pages[a * per + per - 1], per === 2 && pages[b * per], width, strips))
    return sheets.get(key)
  }
  // The next and the last sheet are made ready while nothing moves, bit by bit.
  const prepare = () => {
    never(idle)
    idle = later(() => {
      const k = open()
      if (gone.signal.aborted || calm || flat || (t > 0 && t < 1)) return
      const keep = [[k - 1, k], [k, k + 1]].filter(([a, b]) => a >= 0 && b < count)
      const names = keep.map((pair) => pair.join('-'))
      sheets.forEach((s, key) => { if (!names.includes(key)) { s.el.remove(); sheets.delete(key) } })
      if (keep.some(([a, b]) => sheetFor(a, b).print(2))) prepare()
      else keep.forEach(([a, b]) => rest(sheetFor(a, b)))
    }, { timeout: 600 })
  }

  // A finished sheet is laid out once and then left out of every frame. The
  // very first one is also drawn, lying flat on its own page where nobody sees
  // it, because the graphics card needs a moment for that.
  let warm = false
  const rest = (sheet) => {
    if (!warm && sheet === sheetFor(lo, hi)) { warm = true; sheet.draw(0.012); sheet.el.dataset.on = '' }
    setTimeout(() => { if (shown !== sheet) { delete sheet.el.dataset.on; sheet.el.dataset.rest = '' } }, 120)
  }

  const drawStacks = () => {
    const read = (lo + t * (hi - lo)) / (count - 1)
    readStack.transform = `scaleX(${(0.12 + 0.88 * read).toFixed(3)})`
    restStack.transform = `scaleX(${(1 - 0.88 * read).toFixed(3)})`
  }
  const tell = (k) => { if (told !== k) onSpread(told = k, per) }
  const settle = (k) => {
    lo = Math.min(k, count - 2); hi = lo + 1
    t = k - lo; v = 0
    if (shown) delete shown.el.dataset.on
    shown = null
    delete book.dataset.turning
    putShelf(k)
    drawStacks()
    tell(k)
    prepare()
  }
  const draw = () => {
    drawStacks()
    tell(open())
    const sheet = sheetFor(lo, hi)
    if (sheet !== shown) {
      sheet.print(strips)
      if (shown) delete shown.el.dataset.on
      shown = sheet
      delete sheet.el.dataset.rest
      sheet.el.dataset.on = ''
      // The spread ahead already lies there; its left page stays covered by the
      // old one until the sheet comes down on it.
      if (per === 2) {
        const old = pages[lo * 2].cloneNode(true)
        old.removeAttribute('id')
        landing.replaceChildren(old)
      }
      book.dataset.turning = ''
      putShelf(hi)
    }
    const { right, left, high } = sheet.draw(t)
    const dark = clamp(high * 2.4 + 0.1).toFixed(3)
    castRight.transform = `scaleX(${(right + high * 0.16).toFixed(3)})`
    castRight.opacity = right > 0.01 ? dark : 0
    castLeft.transform = `scaleX(${(left + high * 0.1).toFixed(3)})`
    castLeft.opacity = left > 0.01 ? dark : 0
  }

  // Where the sheet should be for the spread `goal`. With none in the air a new
  // one is picked; a far goal gets a single sheet that goes straight there.
  const aim = (goal) => {
    if (t <= 0 || t >= 1) {
      const here = open()
      if (goal > here) { lo = here; hi = Math.max(here + 1, Math.round(goal)); t = 0 }
      if (goal < here) { hi = here; lo = Math.min(here - 1, Math.round(goal)); t = 1 }
    }
    return hi - lo > 1 ? +(goal > (lo + hi) / 2) : clamp(goal - lo)
  }

  // When the browser brings a found word into view, the page scroll makes a leap
  // that nobody asked for (for a link to a word even several, while the page
  // loads). That must not turn the page away again.
  const showing = (now) => now - shownAt < 2500 && acted < shownAt
  const isLeap = (moved, now) => {
    const alone = !held && now - acted > 1200
    if (alone && (showing(now) || (!leapt && pinned() && Math.abs(moved) < window.innerHeight * 0.75))) leapt = now
    else { leapt = 0; acted = now }
    return leapt > 0
  }

  const readScroll = (now, dt) => {
    const y = window.scrollY, moved = y - scrollAt
    scrollAt = y
    speed += (Math.abs(moved) / dt - speed) * Math.min(1, dt / 50)
    if (sent !== null) {
      if (moved) movedAt = now
      const there = Math.abs(y - sent) < 2, lost = !there && now - Math.max(sentAt, movedAt) > 180
      if (there || lost) { sent = null; speed = 0 }
      if (lost && acted < sentAt && tries++ < 5) jump(Math.round(aimed)) // the browser was faster
      return
    }
    if (moved) {
      movedAt = now
      if (!isLeap(moved, now) && Math.sign(moved) !== dir) { dir = -dir; hold = null }
    }
    if (leapt) {
      if (now - leapt > 100) { leapt = 0; jump(Math.round(aimed)) }
      return
    }
    if (drag) return
    const raw = wanted()
    const ahead = (a, b) => (dir > 0 ? Math.max(a, b) : Math.min(a, b))
    if (speed < SLOW_SCROLL) {
      const base = Math.floor(raw), finish = raw === base ? raw : base + (raw - base > (dir > 0 ? 0.04 : 0.96))
      hold = hold === null ? finish : ahead(hold, finish)
    }
    aimed = hold === null ? raw : ahead(hold, raw)
  }

  const tick = (now) => {
    raf = 0
    const dt = clamp(last ? now - last : 1000 / 60, 0.5, 1000)
    last = now
    if (shown) watch(dt)
    if (calm) return
    readScroll(now, dt)

    const target = drag?.sheet ? clamp(drag.t, 0.001, 0.999) : aim(aimed + (Number.isInteger(aimed) ? peek : 0))
    const k = drag ? 34 : speed < SLOW_SCROLL ? 9.5 : 15
    for (let i = 0; i < 4; i += 1) {
      const h = Math.min(50, dt) / 4000
      v += (k * k * (target - t) - 2 * k * v) * h
      t = clamp(t + v * h)
    }
    let still = Math.abs(target - t) < 0.003 && Math.abs(v) < 0.05
    if (still) { t = target; v = 0 }

    if (t > 0 && t < 1) draw()
    else if (still) {
      const here = open()
      if (shown || placed !== here * pitch()) settle(here)
      still = Math.abs(here - aimed) < 0.001
      // The scroll position catches up, unseen.
      const stopped = now - movedAt > REST_MS && sent === null && !held && !drag
      if (still && stopped && pinned() && fromScroll() !== here) jump(here)
    }
    if (!still || sent !== null || now - movedAt < REST_MS * 1.5) wake()
    else last = 0
  }

  // One step down when frames stay slow: fewer strips, then no turning at all.
  // One slow frame in five is enough to get there; the first step comes sooner.
  let weak = getTier() !== 'high'
  const watch = (dt) => {
    slow = clamp(slow + (dt > SLOW_MS && dt < 200 ? 1 : -0.25), 0, 99)
    if (slow < (weak ? 30 : 8)) return
    slow = 0
    if (!weak) { weak = true; strips = FEW; drop() } else { calm = true; settle(open()) }
  }

  // Without motion the pages simply change.
  const follow = () => {
    clearTimeout(rested)
    rested = setTimeout(() => { if (from !== null && !held && pinned() && fromScroll() !== open()) jump(open()) }, REST_MS)
    const moved = window.scrollY - scrollAt
    scrollAt = window.scrollY
    if (!moved) return
    if (isLeap(moved, performance.now())) { setTimeout(() => { if (leapt) { leapt = 0; jump(open()) } }, 100); return }
    aimed = Math.round(wanted())
    if (aimed !== open()) settle(aimed)
  }
  const wake = () => {
    if (flat || !seen || document.hidden) return
    if (calm) follow()
    else raf ||= requestAnimationFrame(tick)
  }

  const jump = (k, now) => {
    sent = scrollFor(k)
    sentAt = performance.now()
    leapt = 0
    scrollTo(sent, now || calm || pinned() || showing(sentAt))
    if (Math.abs(window.scrollY - sent) < 2) { scrollAt = window.scrollY; sent = null; movedAt = -1e9; speed = 0 }
  }
  // Opens spread `k`. With `now` the book is simply open there.
  const go = (k, now) => {
    if (flat) return
    scrollAt = window.scrollY
    aimed = hold = clamp(k, 0, count - 1)
    peek = 0; tries = 0; from = null
    jump(aimed, now)
    if (now || calm) settle(aimed)
    wake()
  }

  const measure = () => {
    const page = open() * (per || 1)
    delete track.dataset.flat
    per = +getComputedStyle(book).getPropertyValue('--per')
    count = pages.length / per
    width = shelf.clientWidth / per
    strips = weak ? FEW : per === 1 ? 7 : 10
    start = Math.round(track.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(pin).top))
    end = start + track.offsetHeight - pin.offsetHeight
    step = (end - start) / (count - 1 + TAIL)
    // Large text in a small window: the pages become plain cards below each other.
    flat = pages.some((p) => p.scrollHeight > p.clientHeight + 1)
    if (flat) track.dataset.flat = ''
    drop()
    placed = -1; told = null
    settle(Math.floor(page / per))
  }

  measure()
  on(window, 'scroll', wake)
  on(document, 'visibilitychange', wake)
  on(shelf, 'scroll', () => {
    const at = shelf.scrollLeft
    if (flat || Math.abs(at - placed) < 2) return
    shelf.scrollLeft = placed
    shownAt = performance.now()
    go(Math.round(at / pitch()))
  })
  on(shelf, 'focusin', (e) => {
    const page = pages.indexOf(e.target.closest('.bk-page')), k = Math.floor(page / per)
    if (page >= 0 && k !== Math.round(aimed)) go(k)
  })
  // Find in page only opens what a person could scroll to, so the shelf can be
  // scrolled. Only under the mouse it cannot, or a sideways swipe on a touchpad
  // would tug at it.
  const loosen = () => { delete shelf.dataset.firm }
  on(book, 'pointermove', (e) => { if (e.pointerType === 'mouse' && document.hasFocus()) shelf.dataset.firm = '' })
  on(book, 'pointerleave', loosen)
  on(window, 'keydown', loosen)
  on(window, 'blur', loosen)

  const act = () => { acted = performance.now() }
  for (const type of ['wheel', 'touchmove', 'keydown', 'popstate']) on(window, type, act)
  const release = (down) => () => { held = down; act(); if (!down) wake() }
  on(window, 'touchstart', release(true))
  on(window, 'touchstart', () => { from = Math.round(aimed) })
  for (const type of ['wheel', 'keydown', 'mousedown']) on(window, type, () => { from = null })
  on(window, 'touchend', (e) => release(e.touches.length > 0)())
  on(window, 'touchcancel', release(false))
  on(window, 'mousedown', release(true))
  on(window, 'mouseup', release(false))
  // The scrollbar reports no mouseup.
  on(window, 'mousemove', (e) => { if (held && !e.buttons) release(false)() })

  // Pull a corner, or with a finger any part of a page.
  on(book, 'mousedown', (e) => { if (e.target.closest('.bk-corner')) e.preventDefault() }, { passive: false }) // no text selection
  on(book, 'pointerdown', (e) => {
    const corner = e.target.closest('.bk-corner')
    if (calm || flat || e.button || !(corner || e.pointerType === 'touch')) return
    drag = { id: e.pointerId, x: e.clientX, since: e.timeStamp, way: corner ? +corner.dataset.way : 0, corner }
    if (corner) book.setPointerCapture(e.pointerId)
  })
  on(book, 'pointermove', (e) => {
    if (e.pointerId !== drag?.id) return
    const pull = drag.x - e.clientX // to the left is forward
    if (!drag.sheet) {
      if (Math.abs(pull) < 7) return
      const way = Math.sign(pull), here = Math.round(clamp(aimed, 0, count - 1)), a = Math.min(here, here + way)
      if (a < 0 || a > count - 2 || (drag.way && way !== drag.way)) { drag = null; return }
      if (lo !== a || hi !== a + 1) { settle(here); lo = a; hi = a + 1; t = here - a }
      Object.assign(drag, { way, here, sheet: true })
      book.setPointerCapture(e.pointerId)
    }
    const part = clamp((pull * drag.way) / (width * per * 0.9))
    drag.t = drag.way > 0 ? part : 1 - part
    wake()
  })
  const letGo = (e) => {
    if (e.pointerId !== drag?.id) return
    const { sheet, corner, here, way, x, since } = drag
    drag = null
    if (!sheet) { if (corner && e.type === 'pointerup') go(Math.round(aimed) + way); return }
    const pull = (x - e.clientX) * way, flick = pull > 24 && e.timeStamp - since < 260
    go(e.type === 'pointerup' && (flick || pull > width * per * 0.22) ? here + way : here)
  }
  on(book, 'pointerup', letGo)
  on(book, 'pointercancel', letGo)
  on(book, 'pointerover', (e) => {
    const corner = e.pointerType === 'mouse' && e.target.closest('.bk-corner')
    const way = corner ? +corner.dataset.way : 0
    peek = aimed + way < 0 || aimed + way > count - 1 ? 0 : way * PEEK
    wake()
  })
  on(book, 'pointerleave', () => { peek = 0; wake() })

  on(document, 'keydown', (e) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!way || flat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    if (e.target.closest('input, textarea, select, [contenteditable], [role=slider], [role=radiogroup], [role=tablist], [role=listbox], [role=menu], [role=dialog]')) return
    const { top, bottom } = book.getBoundingClientRect(), middle = window.innerHeight / 2
    if (top > window.innerHeight * 0.75 || bottom < middle) return
    e.preventDefault()
    go(Math.round(aimed) + way)
  }, { passive: false })

  const byHash = (now) => {
    const at = pages.findIndex((p) => `#${p.id}` === window.location.hash)
    if (at >= 0) go(Math.floor(at / per), now)
  }
  on(window, 'hashchange', () => byHash())

  // The page may change its height around the book; only our own box matters. A
  // phone's address bar sliding away does not change it.
  const boxNow = () => [shelf.clientWidth, shelf.clientHeight, track.offsetTop].join()
  let box = boxNow()
  const size = new ResizeObserver(() => {
    if (box === boxNow()) return
    const inside = pinned()
    measure()
    box = boxNow()
    if (inside) go(open(), true)
  })
  size.observe(shelf)
  size.observe(track.parentElement)
  const eye = new IntersectionObserver((entries) => {
    seen = entries.at(-1).isIntersecting
    cancelAnimationFrame(raf)
    raf = 0; last = 0
    scrollAt = window.scrollY
    if (!seen) { drag = null; if (shown) settle(open()) }
    // Coming back from below the book lies open at the end at once.
    else if (sent === null && !flat && !showing(performance.now())) { aimed = hold = Math.round(fromScroll()); if (aimed !== open()) settle(aimed) }
    wake()
  })
  eye.observe(pin)

  return {
    by: (way) => go(Math.round(aimed) + way),
    byHash,
    destroy() {
      gone.abort()
      cancelAnimationFrame(raf)
      clearTimeout(rested)
      never(idle)
      size.disconnect()
      eye.disconnect()
      drop()
      landing.replaceChildren()
    },
  }
}

// Tabs whose marker travels. Put  data-mo-tabs  on the row that holds the
// options; the chosen one is found by its aria state, so nothing else changes:
//
//   <div data-mo-tabs>            the filled pill of the new option slides over
//   <div data-mo-tabs="frame">    the same for large option cards: only the frame
//
// One listener for the whole site and no work between clicks. The travelling
// marker is a copy that exists for a quarter of a second; colours, borders and
// sizes stay those of the option itself.
import { EASE, inView, lastClick, still } from './play'

const CHOSEN = '[aria-selected="true"],[aria-pressed="true"],[aria-checked="true"],[aria-current="page"],[aria-current="true"],[data-active="true"]'
const OPTION = 'button, a, [role="tab"], [role="radio"], [role="option"], label'

function remember(e) {
  lastClick.at = performance.now()
  lastClick.x = e.clientX
  lastClick.y = e.clientY
  if (!e.detail && e.target.getBoundingClientRect) { // from the keyboard: the middle of the button
    const r = e.target.getBoundingClientRect()
    lastClick.x = r.left + r.width / 2
    lastClick.y = r.top + r.height / 2
  }
  lastClick.picture = null
  const card = e.target.closest?.('a, button, [role="button"], [data-mo-card]')
  if (!card) return
  let best = null
  for (const pic of card.querySelectorAll('img, video, canvas')) {
    const rect = pic.getBoundingClientRect()
    if (rect.width > 40 && inView(rect) && (!best || rect.width * rect.height > best.rect.width * best.rect.height)) best = { rect, el: pic }
  }
  if (best) lastClick.picture = { rect: best.rect, radius: getComputedStyle(best.el).borderRadius, src: best.el.currentSrc || '', ratio: best.el.naturalWidth / best.el.naturalHeight || 0 }
}

// Options usually cross-fade their colours; here the marker carries them, so
// both take their final look at once.
const settle = (el) => el.getAnimations().forEach((a) => { if (a.transitionProperty) a.finish() })

function travel(row, from, start, to, oldInk, frame) {
  settle(from)
  settle(to)
  const box = row.getBoundingClientRect()
  const end = to.getBoundingClientRect()
  if (!inView(end) || !start.width || !end.width) return
  const look = getComputedStyle(to)
  const mark = document.createElement('span')
  mark.setAttribute('aria-hidden', 'true')
  mark.setAttribute('data-mo-ghost', '')
  const rowStyle = getComputedStyle(row)
  const anchored = rowStyle.position !== 'static'
  const left = end.left - box.left - row.clientLeft + row.scrollLeft + (anchored ? 0 : row.offsetLeft + row.clientLeft - row.scrollLeft)
  const top = end.top - box.top - row.clientTop + row.scrollTop + (anchored ? 0 : row.offsetTop + row.clientTop - row.scrollTop)
  mark.style.cssText = `position:absolute;margin:0;padding:0;pointer-events:none;box-sizing:border-box;z-index:1;left:${left}px;top:${top}px;width:${end.width}px;height:${end.height}px;border-radius:${look.borderRadius};border:${look.borderTopWidth} solid ${look.borderTopColor};box-shadow:${look.boxShadow};transform-origin:0 0;${frame ? '' : `background:${look.backgroundColor} ${look.backgroundImage === 'none' ? '' : look.backgroundImage};`}`
  // Width by clipping a copy would cut the round ends, so the size is animated
  // on this one absolutely placed element; nothing around it is laid out again.
  const timing = { duration: 300, easing: EASE }
  const kept = { position: to.style.position, zIndex: to.style.zIndex }
  if (!frame) {
    if (look.position === 'static') to.style.position = 'relative'
    to.style.zIndex = '2'
  }
  row.append(mark)
  const clear = 'transparent'
  const hold = to.animate(
    frame
      ? [{ borderColor: clear, boxShadow: 'none' }, { borderColor: clear, boxShadow: 'none' }]
      : [
          { backgroundColor: clear, backgroundImage: 'none', borderColor: clear, boxShadow: 'none', color: oldInk },
          { backgroundColor: clear, backgroundImage: 'none', borderColor: clear, boxShadow: 'none', color: look.color, offset: 0.6 },
          { backgroundColor: clear, backgroundImage: 'none', borderColor: clear, boxShadow: 'none', color: look.color },
        ],
    timing,
  )
  const run = mark.animate(
    [
      { translate: `${start.left - end.left}px ${start.top - end.top}px`, width: `${start.width}px`, height: `${start.height}px` },
      { translate: '0 0', width: `${end.width}px`, height: `${end.height}px` },
    ],
    timing,
  )
  let done = false
  const finish = () => {
    if (done) return
    done = true
    hold.cancel()
    mark.remove()
    if (!frame) Object.assign(to.style, kept)
    if (row.__mo === finish) row.__mo = null
  }
  row.__mo = finish
  run.onfinish = finish
  run.oncancel = finish
}

function onClick(e) {
  if (still()) return
  remember(e)
  const row = e.target.closest?.('[data-mo-tabs]')
  const option = e.target.closest?.(OPTION)
  if (!row || !option || !row.contains(option)) return
  row.__mo?.() // a quick second click starts from where the first one ended
  const from = row.querySelector(CHOSEN)
  if (!from || from.contains(e.target)) return
  const start = from.getBoundingClientRect()
  const ink = getComputedStyle(option).color
  let tries = 0
  const look = () => {
    if (!row.isConnected) return
    const to = row.querySelector(CHOSEN)
    if (to && to !== from) travel(row, from, start, to, ink, row.dataset.moTabs === 'frame')
    else if (tries++ < 4) requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
}

let installed = false
export function installMotion() {
  if (installed || typeof document === 'undefined') return
  installed = true
  document.addEventListener('click', onClick, true)
}

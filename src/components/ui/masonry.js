// Cards of different heights in columns that stay put: a new card goes under the
// shortest column and nothing that is already there moves. (CSS columns share
// everything out again each time a card is added.) The order in the document
// stays the order of the list, so Tab and screen readers follow it.
//
// The number of columns and the space between them come from the element's own
// classes: [--cols:2] lg:[--cols:4] gap-3.
const known = new WeakMap() // card → { width, height }

export function placeMasonry(host) {
  const look = getComputedStyle(host)
  const cols = Math.max(1, parseInt(look.getPropertyValue('--cols'), 10) || 1)
  const gap = parseFloat(look.columnGap) || 0
  const width = (host.clientWidth - gap * (cols - 1)) / cols
  if (width <= 0) return
  const cards = [...host.children].filter((el) => !el.hasAttribute('data-mo-ghost') || el.hasAttribute('data-bone'))

  const fresh = cards.filter((el) => known.get(el)?.width !== width)
  for (const el of fresh) Object.assign(el.style, { position: 'absolute', width: `${width}px`, height: '', contentVisibility: 'visible' })
  for (const el of fresh) known.set(el, { width, height: el.offsetHeight })

  const down = Array(cols).fill(0)
  for (const el of cards) {
    const c = down.indexOf(Math.min(...down))
    const { height } = known.get(el)
    const left = `${c * (width + gap)}px`
    const top = `${down[c]}px`
    if (el.style.left !== left) el.style.left = left
    if (el.style.top !== top) el.style.top = top
    down[c] += height + gap
  }
  for (const el of fresh) Object.assign(el.style, { height: `${known.get(el).height}px`, contentVisibility: '' })
  host.style.height = `${Math.max(0, Math.max(...down) - gap)}px`
}

// For every card of a list the browser checks on each frame whether it is on
// screen, and the same for its picture until that is loaded. From some hundred
// cards on a phone feels that. So in long lists the cards that are more than
// three screens away sleep: they keep their place and their height, but nobody
// looks after them (data-far in autoLoad.css). A few cards per block are watched
// instead, and wake their block in time.
const MANY = 300
const BLOCK = 20
const AWAY = 3 // screens

const rest = (card) => {
  if (card.hasAttribute('data-far') || card.contains(document.activeElement)) return
  card.setAttribute('data-far', '')
  for (const img of card.querySelectorAll('img[loading="lazy"][src]')) {
    if (img.complete && img.naturalWidth) continue
    img.dataset.later = img.getAttribute('src')
    img.removeAttribute('src')
  }
}

const wake = (card) => {
  if (!card.hasAttribute('data-far')) return
  card.removeAttribute('data-far')
  for (const img of card.querySelectorAll('img[data-later]')) {
    if (!img.hasAttribute('src')) img.src = img.dataset.later
    delete img.dataset.later
  }
}

/** Looks after the cards of `host`, which scrolls in `root` (null: the page). Returns stop(). */
export function restFarCards(host, root) {
  const cards = [...host.children].filter((el) => !el.hasAttribute('data-mo-ghost'))
  if (cards.length < MANY) { cards.forEach(wake); return () => {} }
  const blocks = []
  for (let i = 0; i < cards.length; i += BLOCK) blocks.push(cards.slice(i, i + BLOCK))

  const sort = () => {
    const box = root ? root.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }
    const room = (box.bottom - box.top) * AWAY
    // The first block that ends inside, then on until one starts outside.
    let from = 0
    let to = blocks.length
    while (from < to) {
      const mid = (from + to) >> 1
      if (blocks[mid].at(-1).getBoundingClientRect().bottom < box.top - room) from = mid + 1
      else to = mid
    }
    let end = from
    while (end < blocks.length && blocks[end][0].getBoundingClientRect().top <= box.bottom + room) end += 1
    blocks.forEach((block, i) => block.forEach(i >= from && i < end ? wake : rest))
  }
  sort()

  const io = new IntersectionObserver(sort, { root, rootMargin: `${AWAY * 100}% 0px` })
  for (const block of blocks) { io.observe(block[0]); io.observe(block.at(-1)) }
  return () => io.disconnect()
}

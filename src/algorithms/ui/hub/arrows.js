// Arrow keys between the topics as they stand on the screen: the nearest one in that
// direction. Where there is none the key does what it always does.
const WAYS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }

export function moveIn(e) {
  const way = WAYS[e.key], now = e.target.closest?.('a')
  if (!way || !now || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
  const middle = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2] }
  const [x, y] = middle(now)
  let next = null, nearest = Infinity
  for (const el of e.currentTarget.querySelectorAll('a')) {
    const [a, b] = middle(el), along = (a - x) * way[0] + (b - y) * way[1], across = Math.abs((a - x) * way[1]) + Math.abs((b - y) * way[0])
    const far = along + 4 * across
    if (along > 4 && far < nearest && (way[1] === 0 || across < now.offsetWidth / 2)) { nearest = far; next = el }
  }
  if (!next) return
  e.preventDefault()
  next.focus()
}

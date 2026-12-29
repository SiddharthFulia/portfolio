// A viewBox that hugs the nodes, so a small graph is drawn as large as its
// place allows. `pad` leaves room for the circles and what stands beside them.
export function fitBox(nodes, pad = 44) {
  const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y)
  const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad
  return `${x} ${y} ${Math.max(...xs) + pad - x} ${Math.max(...ys) + pad - y}`
}

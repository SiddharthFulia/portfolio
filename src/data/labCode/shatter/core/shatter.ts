// Breaks an element like a pane of glass, without a framework. The pieces are copies of it: they crack where
// it was pressed, fall off the page and are gone. The element itself stays, and can show the next thing at once.
type Point = [number, number]
type Shape = Point[]
type Options = { cracks?: number; gravity?: number; spin?: number }

const rand = (from: number, to: number) => from + Math.random() * (to - from)
const middle = (shape: Shape) => [0, 1].map((k) => shape.reduce((sum, corner) => sum + corner[k], 0) / shape.length)
const area = (shape: Shape) => Math.abs(shape.reduce((sum, [x, y], i) => {
  const [nextX, nextY] = shape[(i + 1) % shape.length]
  return sum + x * nextY - nextX * y
}, 0)) / 2

// Cuts a shape, a list of corners [x, y], in two: along the line through a point.
function cut(shape: Shape, [px, py]: Point, angle: number) {
  const side = ([x, y]: Point) => (x - px) * Math.sin(angle) - (y - py) * Math.cos(angle)
  const halves: Shape[] = [[], []]
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length]
    const [from, to] = [side(a), side(b)]
    halves[from < 0 ? 0 : 1].push(a)
    if (from < 0 === to < 0) return
    const t = from / (from - to)
    const corner: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    halves.forEach((half) => half.push(corner))
  })
  return halves.filter((half) => area(half) > 1)
}

// Cracks run from the point that was hit to the edges, and a second one crosses each piece on the way.
function crack(width: number, height: number, hit: Point, cracks: number) {
  const turn = rand(0, Math.PI)
  const each = Math.max(1, Math.round(cracks / 2))
  // One cut makes two halves, and each half gets cracks of its own. Cuts through the whole pane would look ruled.
  return cut([[0, 0], [width, 0], [width, height], [0, height]], hit, turn).flatMap((half) => {
    let pieces: Shape[] = [half]
    for (let i = 1; i < each; i++) {
      const angle = turn + ((i + rand(-0.3, 0.3)) / each) * Math.PI
      pieces = pieces.flatMap((piece) => cut(piece, hit, angle))
    }
    return pieces
  }).flatMap((piece) => {
    const [dx, dy] = middle(piece).map((v, k) => v - hit[k])
    const t = rand(0.4, 1.1)
    return cut(piece, [hit[0] + dx * t, hit[1] + dy * t], Math.atan2(dy, dx) + Math.PI / 2 + rand(-0.4, 0.4))
  })
}

export function shatter(
  element: HTMLElement,
  event: { detail: number; clientX: number; clientY: number },
  { cracks = 10, gravity = 2600, spin = 160 }: Options = {},
) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const box = element.getBoundingClientRect()
  // A press with the keyboard has no place. Then it breaks in the middle.
  const hit: Point = event.detail ? [event.clientX - box.left, event.clientY - box.top] : [box.width / 2, box.height / 2]
  const { borderRadius, color, font } = getComputedStyle(element)

  const layer = document.createElement('div')
  layer.inert = true // only to be looked at: no focus, no clicks, not read out
  Object.assign(layer.style, {
    position: 'fixed', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`,
    zIndex: 999, pointerEvents: 'none', perspective: '900px', perspectiveOrigin: `${hit[0]}px ${hit[1]}px`, color, font,
  })

  const falls = crack(box.width, box.height, hit, cracks).map((shape) => {
    const [x, y] = middle(shape)
    const [dx, dy] = [x - hit[0], y - hit[1]]
    const clipPath = `polygon(${shape.map((corner) => corner.map((v) => `${v}px`).join(' '))})`
    const whole = { position: 'absolute', inset: 0, width: '100%', height: '100%', clipPath }

    const copy = element.cloneNode(true) as HTMLElement // a canvas or a video in it would stay empty
    Object.assign(copy.style, whole, { boxSizing: 'border-box', margin: 0, animation: 'none', transition: 'none' })
    const light = document.createElement('div')
    const from = rand(10, 60)
    const shine = `#fff0 ${from}%, #ffffff${from > 35 ? 50 : 30} ${from + 4}%, #fff0 ${from + 25}%`
    Object.assign(light.style, whole, { borderRadius, background: `linear-gradient(${rand(90, 150)}deg, ${shine})` })
    const piece = document.createElement('div')
    // The shadow goes around the cut shape and not around the box, so every broken edge catches light.
    const filter = 'drop-shadow(0 0 1px #ffffffcc) drop-shadow(0 10px 8px #0005)'
    Object.assign(piece.style, { position: 'absolute', inset: 0, transformOrigin: `${x}px ${y}px`, filter })
    piece.append(copy, light)
    layer.append(piece)

    const deep = innerHeight - box.top - Math.min(...shape.map((corner) => corner[1])) + 60 // off the screen
    const duration = Math.sqrt((2 * deep) / gravity) * 1000
    const delay = 120 + 300 * (Math.hypot(dx, dy) / Math.hypot(box.width, box.height)) + rand(0, 60)
    const axis = [rand(-1, 1), rand(-1, 1), rand(-0.5, 0.5)]
    const nearer = rand(0, 220)
    const at = (way: number, angle: number) => (
      `translate3d(${dx * way}px, ${dy * way}px, ${nearer * way}px) rotate3d(${axis}, ${angle}deg)`
    )
    // It is cracked at once: every piece stands a little off, and waits like that for its turn to fall.
    piece.animate({ transform: [at(0.02, 1.5), at(1, (spin * duration) / 1000)] }, { duration, delay, fill: 'both' })
    // translate adds to transform. Here it only falls, on a curve that is exactly t squared, as gravity has it.
    const easing = 'cubic-bezier(0.333, 0, 0.667, 0.333)'
    return piece.animate({ translate: ['0 0', `0 ${deep}px`] }, { duration, delay, fill: 'both', easing })
  })

  document.body.append(layer)
  // What stands behind the glass comes forward into the light.
  element.animate({ scale: [0.94, 1], filter: ['brightness(0.5)', 'none'] }, { duration: 600, easing: 'ease-out' })
  Promise.all(falls.map((fall) => fall.finished)).then(() => layer.remove())
}

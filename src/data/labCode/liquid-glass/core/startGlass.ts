type Options = { zoom?: number; rim?: number }
type Brands = { userAgentData?: { brands: { brand: string }[] } }

const STEP = 24 // px for one press of an arrow key
const ARROWS: Record<string, number[]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
let lenses = 0

// A picture that tells the filter for every pixel of the lens where to look instead: red says
// how far to the left or right, green how far up or down, and mid grey means right here.
// It looks towards the middle, which makes things larger, and lets go of that along the rim.
// So the page flows into the glass without a break, and pressed together where it does.
function drawMap(width: number, height: number, rim: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const pen = canvas.getContext('2d')!
  const map = pen.createImageData(width, height)
  const round = Math.min(width, height) / 2 // the ends of the lens are half circles
  for (let i = 0; i < width * height; i++) {
    const x = (i % width) + 0.5 - width / 2
    const y = Math.floor(i / width) + 0.5 - height / 2
    const out = Math.hypot(Math.max(0, Math.abs(x) - width / 2 + round), Math.max(0, Math.abs(y) - height / 2 + round))
    const deep = clamp((round - out) / Math.min(rim, round), 0, 1) // 0 at the edge, 1 inside of the rim
    const share = (1 - (1 - deep) ** 2) / Math.max(width, height)
    map.data.set([(0.5 - x * share) * 255, (0.5 - y * share) * 255, 128, 255], i * 4)
  }
  pen.putImageData(map, 0, 0)
  return canvas.toDataURL()
}

// Makes a lens of glass out of an element, which can be dragged within its parent.
// zoom: how much larger things are in the middle. rim: px over which that ends.
export function startGlass(lens: HTMLElement, { zoom = 1.4, rim = 45 }: Options = {}) {
  const page = lens.parentElement!
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  // Only Chromium (Chrome, Edge, Opera) runs an SVG filter over what lies behind an element. The
  // others accept the line and then show nothing at all, so CSS can't choose: they are told apart
  // here, and keep the frosted glass of the style sheet.
  const bends = !!(navigator as Brands).userAgentData?.brands.some(({ brand }) => brand === 'Chromium')

  const holder = document.createElement('div')
  const id = `glass-${++lenses}`
  // Without sRGB the filter would read mid grey as another number, and move everything.
  holder.innerHTML = `
    <svg width="0" height="0" aria-hidden="true" style="position: absolute">
      <filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feImage preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>`
  if (bends) document.body.append(holder)
  const filter = holder.querySelector('filter')!

  function shape() {
    const [width, height] = [lens.offsetWidth, lens.offsetHeight]
    const [picture, shift] = filter.children
    for (const part of [filter, picture]) {
      Object.entries({ x: 0, y: 0, width, height }).forEach(([name, value]) => part.setAttribute(name, `${value}`))
    }
    picture.setAttribute('href', drawMap(width, height, rim))
    shift.setAttribute('scale', `${Math.max(width, height) * (1 - 1 / zoom)}`)
    // The filter takes whole pixels, which leaves steps. Half a pixel of blur hides them.
    lens.style.backdropFilter = `url(#${id}) blur(0.5px) saturate(1.2)`
  }

  // Where it was left, if it only starts again with other settings.
  const [x = 0, y = 0] = lens.style.translate.split(' ').map((part) => parseFloat(part) || 0)
  const at = { x, y }
  const goal = { x, y }
  let grip: { x: number; y: number } | null = null
  let before = 0
  let frame = 0

  function glide(now: number) {
    const step = calm ? 1 : 1 - Math.exp(-clamp(now - before, 1, 50) / 70)
    before = now
    at.x += (goal.x - at.x) * step
    at.y += (goal.y - at.y) * step
    const [dx, dy] = [Math.abs(goal.x - at.x), Math.abs(goal.y - at.y)]
    // The further it is behind the hand, the longer it gets: a drop, not a stone.
    const long = clamp((dx - dy) / 500, -0.12, 0.12)
    lens.style.translate = `${at.x}px ${at.y}px`
    lens.style.scale = `${1 + long} ${1 - long}`
    frame = dx + dy < 0.2 ? 0 : requestAnimationFrame(glide)
  }

  function moveTo(left: number, top: number) {
    goal.x = clamp(left, -lens.offsetLeft, page.clientWidth - lens.offsetLeft - lens.offsetWidth)
    goal.y = clamp(top, -lens.offsetTop, page.clientHeight - lens.offsetTop - lens.offsetHeight)
    if (frame) return
    before = performance.now()
    frame = requestAnimationFrame(glide)
  }

  function grab(event: PointerEvent) {
    lens.setPointerCapture(event.pointerId)
    grip = { x: event.clientX - goal.x, y: event.clientY - goal.y }
  }
  const drag = (event: PointerEvent) => { if (grip) moveTo(event.clientX - grip.x, event.clientY - grip.y) }
  const letGo = () => { grip = null }
  function key(event: KeyboardEvent) {
    const way = ARROWS[event.key]
    if (!way) return
    event.preventDefault() // the page would scroll
    moveTo(goal.x + way[0] * STEP, goal.y + way[1] * STEP)
  }

  const size = new ResizeObserver((changes) => {
    if (bends && changes.some(({ target }) => target === lens)) shape()
    moveTo(goal.x, goal.y)
  })
  size.observe(lens)
  size.observe(page)
  lens.addEventListener('pointerdown', grab)
  lens.addEventListener('pointermove', drag)
  lens.addEventListener('lostpointercapture', letGo)
  lens.addEventListener('keydown', key)

  return {
    stop() {
      cancelAnimationFrame(frame)
      size.disconnect()
      holder.remove()
      lens.style.backdropFilter = ''
      lens.removeEventListener('pointerdown', grab)
      lens.removeEventListener('pointermove', drag)
      lens.removeEventListener('lostpointercapture', letGo)
      lens.removeEventListener('keydown', key)
    },
  }
}

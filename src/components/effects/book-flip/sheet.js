// One turning sheet. It is cut into upright strips that stand edge to edge and
// each lean a little further than the last, which bends the paper. Only
// transforms and opacities change while it turns.
const LEAD = 0.55 // how far the free edge runs ahead of the fold
const LIGHT = [-0.42, 0.91] // from the upper left, in front of the page

const add = (parent, className) => {
  const el = document.createElement('div')
  el.className = className
  parent.append(el)
  return el
}

const print = (face, page, x) => {
  if (!page) return
  const copy = page.cloneNode(true)
  copy.removeAttribute('id')
  copy.style.left = `${x}px`
  face.append(copy)
}

const smooth = (u) => u * u * (3 - 2 * u)
// How far the paper has turned at `s` (0 the fold, 1 the free edge).
const angleAt = (s, t) => Math.PI * smooth(Math.min(1, Math.max(0, t * (1 + LEAD) - LEAD * (1 - s))))
const shadeAt = (angle, turned) => {
  const lit = (LIGHT[1] * Math.cos(angle) - LIGHT[0] * Math.sin(angle)) * (turned ? -1 : 1)
  return Math.min(0.34, Math.max(0, 0.55 * (1 - lit / LIGHT[1])))
}

/** `front` is the page that lifts off, `back` the one on its other side (none on a phone). */
export function createSheet(host, front, back, width, count) {
  const el = add(host, 'bk-sheet')
  const w = width / count
  const over = 0.7 // strips overlap a little, or the background shines through the joints
  const strips = Array.from({ length: count }, (_, i) => {
    const strip = add(el, 'bk-strip')
    strip.style.width = `${w + (i < count - 1 ? over : 0)}px`
    const fore = add(strip, 'bk-face bk-front'), rear = add(strip, 'bk-face bk-back')
    return { strip, fore, rear, inner: add(strip, 'bk-shade bk-shade-in').style, outer: add(strip, 'bk-shade bk-shade-out').style }
  })
  let printed = 0

  return {
    el,
    // Copies the pages onto the next `n` strips; false when all have theirs.
    print(n) {
      for (; n > 0 && printed < count; n -= 1, printed += 1) {
        const i = printed
        print(strips[i].fore, front, -i * w)
        print(strips[i].rear, back, (i + 1) * w - width + (i < count - 1 ? over : 0))
      }
      return printed < count
    },
    // Draws the sheet at `t` (0 not turned, 1 turned) and returns how far it
    // reaches over the right and the left page, and how high it stands.
    draw(t) {
      let x = 0, z = 0.6, right = 0, left = 0, high = 0
      // One page at a time: there is no left side to lie on, so the paper fades.
      const seen = back ? 1 : Math.min(1, (1 - t) * 3.5)
      strips.forEach(({ strip, rear, inner, outer }, i) => {
        const angle = angleAt((i + 0.5) / count, t)
        const turned = angle > Math.PI / 2, fade = turned ? seen : 1
        strip.style.transform = `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${(-angle).toFixed(4)}rad)`
        inner.opacity = (fade * shadeAt(angleAt(i / count, t), turned)).toFixed(3)
        outer.opacity = (fade * shadeAt(angleAt((i + 1) / count, t), turned)).toFixed(3)
        if (!back) rear.style.opacity = fade.toFixed(3)
        x += Math.cos(angle) * w
        z += Math.sin(angle) * w
        right = Math.max(right, x); left = Math.max(left, -x); high = Math.max(high, z)
      })
      return { right: right / width, left: left / width, high: high / width }
    },
  }
}

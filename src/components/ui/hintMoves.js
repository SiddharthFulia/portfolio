// Ways for GestureHint's `act` to move something real a little and bring it back.

// The page itself goes along by `px`. For runways that scrolling drives.
export function pageNudge(getLenis, px) {
  let at = 0
  return (step, x, y) => {
    const to = Math.round((step === 'keys' ? -x : y) * px)
    const by = to - at
    at = to
    const lenis = getLenis()
    if (!by || lenis?.isScrolling === 'smooth') return // the visitor scrolls: leave it to them
    if (lenis) lenis.scrollTo(window.scrollY + by, { immediate: true, force: true })
    else window.scrollBy({ top: by, behavior: 'instant' })
  }
}

// The camera of a three.js OrbitControls swings around its target, or comes closer.
export function orbitNudge(getControls, { turn = 0.5, zoom = 0.16 } = {}) {
  let a = 0, b = 0, z = 0
  return (step, x, y) => {
    const c = getControls()
    if (!c?.object) return
    const [na, nb, nz] = step === 'zoom' ? [0, 0, y * zoom] : [-x * turn, -y * turn, 0]
    const at = c.object.position.clone().sub(c.target)
    const r = at.length() * ((1 - nz) / (1 - z))
    const flat = Math.hypot(at.x, at.z)
    const theta = Math.atan2(at.x, at.z) + na - a
    const phi = Math.min(Math.PI - 0.05, Math.max(0.05, Math.atan2(flat, at.y) + nb - b))
    at.set(r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.cos(theta))
    c.object.position.copy(c.target).add(at)
    c.update()
    ;[a, b, z] = [na, nb, nz]
  }
}

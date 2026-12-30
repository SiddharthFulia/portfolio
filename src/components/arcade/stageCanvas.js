// A canvas over the whole stage, with the world of a game in it as large as it
// fits and sharp at any size. The scenery goes on to the edge of the stage;
// the world keeps its own units, so a big window makes no game easier.
//
//   const view = stageCanvas(canvas, W, H, { box: [x, y, w, h], up: 0.5, redraw })
//   <canvas ref={canvasRef} style={fillStage} />
//
// `box` is the part of the world that must be seen (all of it by default), or a
// function of the width and height of the stage that says so; `up` is the share
// of spare height that goes above it. The game draws in its own
// units, from view.left to view.right and view.top to view.bottom, and never
// calls setTransform(). Resizing clears a canvas: `redraw` fills it at once.
//
// `turn` is for worlds seen from straight above: on an upright phone they lie
// on their side, left end down. view.turned says so. view.place(x, y) is then
// where a spot of the world is in the picture, and view.lay(ctx) turns a
// context so that everything after it is drawn in the world.

export const fillStage = { display: 'block', flexShrink: 0, width: '100cqw', height: '100cqh', touchAction: 'none' }

const MOST = 2.4e6 // pixels: a 4K window must not cost more than it shows

export default function stageCanvas(canvas, W, H, { box = [0, 0, W, H], up = 0.5, turn = false, redraw } = {}) {
  const layers = {}
  let tiles = {}, less = 0, soon = 0
  const aim = (g) => {
    const kx = canvas.width / view.w, ky = canvas.height / view.h
    g.setTransform(kx, 0, 0, ky, -view.left * kx, -view.top * ky)
  }
  const view = {
    left: 0, top: 0, right: W, bottom: H, w: W, h: H,
    dot: 1, // one CSS pixel in the units of the game
    // Where a mouse or a finger is, in the units of the game.
    at(e) {
      const p = e.touches?.[0] ?? e, r = canvas.getBoundingClientRect()
      const x = view.left + (p.clientX - r.left) * view.dot, y = view.top + (p.clientY - r.top) * view.dot
      return view.turned ? [W - y, x] : [x, y]
    },
    turned: false,
    place: (x, y) => (view.turned ? [y, W - x] : [x, y]),
    lay(ctx) { if (view.turned) { ctx.translate(0, W); ctx.rotate(-Math.PI / 2) } },
    // A still picture under the moving things: painted once, and again only
    // when `key` or the size of the stage changes.
    stamp(ctx, name, key, paint) {
      const layer = layers[name] ??= { c: document.createElement('canvas') }
      if (layer.key !== key) {
        layer.key = key
        layer.c.width = canvas.width
        layer.c.height = canvas.height
        const g = layer.c.getContext('2d')
        aim(g)
        paint(g)
      }
      ctx.drawImage(layer.c, view.left, view.top, view.w, view.h)
    },
    // A small picture of w x h units that repeats: a fillStyle for walls and
    // floors. It moves with translate().
    tile(name, w, h, paint) {
      if (!tiles[name]) {
        const c = document.createElement('canvas')
        c.width = Math.ceil(w * canvas.width / view.w)
        c.height = Math.ceil(h * canvas.height / view.h)
        const g = c.getContext('2d')
        g.scale(c.width / w, c.height / h)
        paint(g)
        tiles[name] = g.createPattern(c, 'repeat')
        tiles[name].setTransform(new DOMMatrix().scale(w / c.width, h / c.height))
      }
      return tiles[name]
    },
    stop() { seen.disconnect(); cancelAnimationFrame(soon); canvas.removeEventListener('contextrestored', again) },
  }
  const fit = (later) => {
    const wide = canvas.clientWidth, high = canvas.clientHeight
    if (!wide || !high) return
    const sharp = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST / (wide * high)))
    const w = Math.round(wide * sharp) - less, h = Math.round(high * sharp)
    if (view.fitted && canvas.width === w && canvas.height === h) return
    view.fitted = true
    canvas.width = w
    canvas.height = h
    view.turned = turn && high > wide
    const [bx, by, bw, bh] = view.turned ? [box[1], W - box[0] - box[2], box[3], box[2]] : typeof box === 'function' ? box(wide, high) : box
    view.dot = 1 / Math.min(wide / bw, high / bh)
    view.w = wide * view.dot
    view.h = high * view.dot
    view.left = bx - (view.w - bw) / 2
    view.top = by - (view.h - bh) * up
    view.right = view.left + view.w
    view.bottom = view.top + view.h
    for (const name in layers) layers[name].key = undefined
    tiles = {}
    aim(canvas.getContext('2d'))
    if (later) redraw?.()
  }
  // A device may take the memory of all canvases and give it back empty, with the scale
  // gone. Then everything is made anew as after a new size: a frame long the canvas is one
  // pixel narrower, so that the pictures a game keeps by its scale are made anew too.
  const again = () => {
    cancelAnimationFrame(soon)
    for (const name in layers) delete layers[name]
    less = 1
    view.fitted = false
    fit(true)
    soon = requestAnimationFrame(() => { soon = requestAnimationFrame(() => { less = 0; fit(true) }) })
  }
  const seen = new ResizeObserver(fit)
  fit()
  seen.observe(canvas)
  canvas.addEventListener('contextrestored', again)
  return view
}

// Shade over the scenery left and right of the world, for games whose world
// ends at its sides: what counts is in the light.
export function shadeSides(ctx, view, W, rgb = '6, 9, 22') {
  if (view.left >= 0) return
  for (const [edge, out] of [[0, view.left], [W, view.right]]) {
    const dir = Math.sign(out - edge)
    const g = ctx.createLinearGradient(edge, 0, out, 0)
    g.addColorStop(0, `rgba(${rgb}, 0.42)`)
    g.addColorStop(1, `rgba(${rgb}, 0.78)`)
    ctx.fillStyle = g
    ctx.fillRect(Math.min(edge, out), view.top, Math.abs(out - edge), view.h)
    const near = ctx.createLinearGradient(edge, 0, edge + dir * 16, 0)
    near.addColorStop(0, `rgba(${rgb}, 0.5)`)
    near.addColorStop(1, `rgba(${rgb}, 0)`)
    ctx.fillStyle = near
    ctx.fillRect(Math.min(edge, edge + dir * 16), view.top, 16, view.h)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.fillRect(edge - (dir < 0 ? view.dot : 0), view.top, view.dot, view.h)
  }
}

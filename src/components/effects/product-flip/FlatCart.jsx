// The cartridge without 3D: first paint, calm mode, or no WebGL.
import { useEffect, useRef } from 'react'
import { drawFront, fontsReady } from './cartLabel'
import { CART, DRAW_ONCE, STICKER } from './cart'
import { paletteFor } from './palettes'
import { afterPaint } from '../afterPaint'

const u = (n) => `calc(var(--pf-u, 130px) * ${n})`

export default function FlatCart({ game, no, hidden }) {
  const ref = useRef(null)
  const drawn = useRef(false)
  useEffect(() => {
    if (hidden) return undefined // the 3D one is on show
    let live = true
    const draw = () => {
      if (!live || !ref.current) return
      const art = drawFront(game, no, 640)
      ref.current.width = art.width; ref.current.height = art.height
      ref.current.getContext('2d', DRAW_ONCE).drawImage(art, 0, 0)
    }
    // The first label waits for the page to paint; later ones change at once.
    const cancel = drawn.current ? draw() : afterPaint(draw)
    drawn.current = true
    fontsReady().then(draw)
    return () => { live = false; cancel?.() }
  }, [game, no, hidden])

  return (
    <div
      aria-hidden
      className="pf-flat"
      data-hidden={hidden || undefined}
      style={{ width: u(CART.w), height: u(CART.h), bottom: u(-CART.seat), background: paletteFor(game.slug).shell }}
    >
      <span className="pf-flat-ridges" style={{ top: u(0.09) }} />
      <canvas ref={ref} style={{ width: u(STICKER.w), height: u(STICKER.h), top: u(CART.h / 2 - STICKER.y - STICKER.h / 2) }} />
    </div>
  )
}

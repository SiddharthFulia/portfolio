// What a player picks or buys in a game, each with a small picture of it.
// One column with the price at the right in the rail of a wide screen, tiles in
// the dock beside or under the board on a phone:
//
//   const tools = <ToolList label="Towers" items={[{ id, name, art, price, on, disabled, onPick }]} />
//   footer={wide && tools}
//   <div className="stage-col tool-stage">
//     <div className="stage-board">…board…</div>
//     {!wide && <div className="tool-dock">{tools}</div>}
//   </div>
//
// `on` is left out for things that are bought at once and not selected, `poor`
// says that the money is not there yet, `badge` is a number on the picture and
// `note` a second line, for the list on a desktop.
// On a phone `cols` is the number of tiles in a row (three or fewer put the
// picture beside the words), and `pairs` sets them two by two when it is held
// sideways: for six things or more.

import { useEffect, useRef } from 'react'
import { Button } from '../ui'
import '../redesign/ui/category-rail.css'
import './tools.css'

export default function ToolList({ label, items, cols = 4, pairs }) {
  return (
    <div className="tools" role="group" aria-label={label} data-pairs={pairs || undefined} data-wide={cols < 4 || undefined} style={{ '--tool-cols': cols }}>
      {items.map(({ id, name, note, art, price, hint, on, disabled, poor, badge, onPick }) => (
        <Button key={id} variant="bare" className="tool" title={hint} aria-pressed={on} disabled={disabled} data-poor={poor || undefined} onClick={onPick}>
          {on && <Picked />}
          <span className="tool-art">{art}{badge ? <span className="tool-badge">{badge}</span> : null}</span>
          <span className="tool-name">{name}{note && <span className="tool-note">{note}</span>}</span>
          {price != null && <span className="tool-price">{price}</span>}
        </Button>
      ))}
    </div>
  )
}

// The glass on what is picked, the same as in the site's switches.
export const Picked = () => <span aria-hidden="true" className="rail-marker -inset-px" data-on="true" style={{ '--pick': 'var(--accent)', borderRadius: 'inherit' }} />

// The picture of a thing, drawn by the same function that draws it on the
// board. `view` is how many units of the game the picture shows.
export function ToolArt({ draw, view, size = 30 }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, d = Math.max(2, window.devicePixelRatio || 1), ctx = c.getContext('2d')
    c.width = c.height = size * d
    ctx.scale((size * d) / view, (size * d) / view)
    ctx.translate(view / 2, view / 2)
    draw(ctx)
  }, [draw, view, size])
  return <canvas ref={ref} style={{ width: size, height: size }} aria-hidden="true" />
}

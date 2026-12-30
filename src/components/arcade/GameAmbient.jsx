// The light around a board. A canvas game throws its own colours on the space
// beside it, like a lamp behind a screen; a board made of elements gets the
// soft light of its category from game-shell.css. A canvas that fills the whole
// stage and stands still has nothing to light: it says data-scenery.
//
// The picture is 48x27 and only scaled up, so one copy costs next to nothing.
// It is taken eight times a second, and once when motion should stay calm.

import { useEffect, useRef } from 'react'

const W = 48, H = 27

export default function GameAmbient({ stage, still }) {
  const ref = useRef(null)
  useEffect(() => {
    const own = ref.current, ctx = own.getContext('2d')
    let timer = 0
    const paint = () => {
      const board = stage.current?.querySelector('canvas:not(.game-ambient, [data-scenery])')
      if (!board?.width || document.hidden) return
      const { width, height } = stage.current.getBoundingClientRect()
      const box = board.getBoundingClientRect()
      if (!width || !height || box.width * box.height < (width * height) / 8) return
      ctx.globalAlpha = still ? 1 : 0.45
      if ('filter' in ctx) ctx.filter = 'blur(3px)'
      // Wider than the stage: what is seen beside the board is its edge, stretched.
      try { ctx.drawImage(board, -4, -4, W + 8, H + 8) } catch { return }
      own.dataset.on = ''
    }
    if (still) timer = setTimeout(paint, 600)
    else timer = setInterval(paint, 125)
    return () => { clearTimeout(timer); clearInterval(timer) }
  }, [stage, still])
  return <canvas ref={ref} width={W} height={H} className="game-ambient" aria-hidden="true" />
}

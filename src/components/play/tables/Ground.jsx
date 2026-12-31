// The table under everything, one picture as large as the frame. It is worked out
// beside the page; until it is there, plain wood lies in its place.
import { useEffect, useRef } from 'react'
import { useTheme } from '../../../hooks/useTheme'
import makeBakery, { clearShelf } from '../../arcade/tabletop/bakery'
import * as paint from './paint'

const FINE = 0.8 // pixels of the picture for one of the page; wood needs no more

export default function Ground({ mat }) {
  const ref = useRef(null), day = useTheme().theme === 'light', colours = mat.join()

  useEffect(() => {
    const canvas = ref.current, frame = canvas.parentElement, board = frame.querySelector('.tb-board')
    const bakery = makeBakery(() => new Worker(new URL('./bake.worker.js', import.meta.url), { type: 'module' }), paint, 'rooms')
    let timer = 0
    const order = () => {
      const f = frame.getBoundingClientRect(), b = board.getBoundingClientRect()
      if (!f.width || !b.width) return
      const w = Math.round(f.width * FINE), h = Math.round(f.height * FINE), unit = 100 * FINE
      const x = Math.round(f.left - b.left - b.width / 2) / 100, y = Math.round(f.top - b.top - b.height / 2) / 100
      bakery.bake([['table', w, h, unit, x, y, Math.round(b.width / 2) / 100, day, colours.split(',')]], (_, c) => {
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(c, 0, 0)
        canvas.dataset.here = ''
      })
    }
    const lost = () => { clearShelf(); order() } // the device has emptied all canvases
    canvas.addEventListener('contextrestored', lost)
    const sizes = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(order, canvas.dataset.here === undefined ? 0 : 200) })
    sizes.observe(frame)
    sizes.observe(board)
    return () => { clearTimeout(timer); canvas.removeEventListener('contextrestored', lost); sizes.disconnect(); bakery.close() }
  }, [day, colours])

  return <canvas ref={ref} className="tb-ground" aria-hidden="true" />
}

// The game of life. Draw cells with the pointer, press play and see what survives. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef, useState } from 'react'
import { startLife } from './startLife'

const BUTTON = [
  'min-h-[44px] rounded-full border border-white/25 bg-[#0a0a0ebf] px-[18px] text-[15px] font-semibold text-white',
  'cursor-pointer hover:bg-[#26262e]',
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white',
].join(' ')

export default function GameOfLife({ columns = 90, rows = 68, speed = 10, color = '#22d3ee' }) {
  const canvas = useRef(null)
  const board = useRef(null)
  const [playing, setPlaying] = useState(false)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const started = startLife(canvas.current, { columns, rows, speed, color })
    board.current = started
    setPlaying(started.playing)
    return started.stop
  }, [columns, rows, speed, color])

  const play = (on) => {
    board.current.play(on)
    setPlaying(on)
  }
  const step = () => {
    play(false)
    board.current.step()
  }
  const clear = () => {
    play(false)
    board.current.clear()
  }

  return (
    <div>
      <canvas ref={canvas} className="block w-full cursor-crosshair touch-none rounded-2xl bg-[#030712]">Board of the game of life</canvas>
      <div className="flex flex-wrap gap-2 py-4">
        <button type="button" className={BUTTON} onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>
        <button type="button" className={BUTTON} onClick={step}>One step</button>
        <button type="button" className={BUTTON} onClick={() => board.current.shuffle()}>Random</button>
        <button type="button" className={BUTTON} onClick={clear}>Clear</button>
      </div>
    </div>
  )
}

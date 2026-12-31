'use client'

// The game of life. Draw cells with the pointer, press play and see what survives. No packages needed.
import { useEffect, useRef, useState } from 'react'
import { startLife } from './startLife'
import styles from './GameOfLife.module.css'

type Props = {
  columns?: number
  rows?: number
  speed?: number // generations a second
  color?: string
}

export default function GameOfLife({ columns = 90, rows = 68, speed = 10, color = '#22d3ee' }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const board = useRef<ReturnType<typeof startLife> | null>(null)
  const [playing, setPlaying] = useState(false)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  useEffect(() => {
    const started = startLife(canvas.current!, { columns, rows, speed, color })
    board.current = started
    setPlaying(started.playing)
    return started.stop
  }, [columns, rows, speed, color])

  const play = (on: boolean) => {
    board.current?.play(on)
    setPlaying(on)
  }
  const step = () => {
    play(false)
    board.current?.step()
  }
  const clear = () => {
    play(false)
    board.current?.clear()
  }

  return (
    <div className={styles.life}>
      <canvas ref={canvas}>Board of the game of life</canvas>
      <div className={styles.buttons}>
        <button type="button" onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>
        <button type="button" onClick={step}>One step</button>
        <button type="button" onClick={() => board.current?.shuffle()}>Random</button>
        <button type="button" onClick={clear}>Clear</button>
      </div>
    </div>
  )
}

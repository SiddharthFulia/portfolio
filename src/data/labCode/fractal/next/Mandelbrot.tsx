'use client'

// The Mandelbrot set. A click falls into it, a drag moves it. No packages needed.
import { useEffect, useRef } from 'react'
import { startMandelbrot } from './startMandelbrot'
import styles from './Mandelbrot.module.css'

export default function Mandelbrot() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const fractal = useRef<ReturnType<typeof startMandelbrot> | null>(null)

  useEffect(() => {
    const started = startMandelbrot(canvas.current!)
    fractal.current = started
    return started.stop
  }, [])

  return (
    <div className={styles.fractal}>
      <canvas ref={canvas}>The Mandelbrot set</canvas>
      <div className={styles.buttons}>
        <button type="button" onClick={() => fractal.current?.closer()}>Zoom in</button>
        <button type="button" onClick={() => fractal.current?.back()}>Zoom out</button>
        <button type="button" onClick={() => fractal.current?.home()}>Start again</button>
      </div>
    </div>
  )
}

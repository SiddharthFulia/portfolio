// Customize & Export panel for the Matrix Rain demo (canvas).
// Live canvas preview + generated React / HTML+JS / Python (curses
// terminal rain) code from the current color, glyph size and speed.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Slider } from '../ui'
import { CustomizerShell, Field, SwatchRow } from './CodeExportPanel'

const COLORS = [
  { name: 'Green',   value: '#00ff41', curses: 'COLOR_GREEN' },
  { name: 'Cyan',    value: '#22d3ee', curses: 'COLOR_CYAN' },
  { name: 'Amber',   value: '#f59e0b', curses: 'COLOR_YELLOW' },
  { name: 'Fuchsia', value: '#d946ef', curses: 'COLOR_MAGENTA' },
]

const CHARS = 'アィウエオカキクケコサシスセソ0123456789'
const intervalFor = (speed) => 120 - speed * 10

const genJsCore = (p) => `const chars = '${CHARS}'
const fontSize = ${p.fontSize}
const columns = Math.floor(canvas.width / fontSize)
const drops = Array.from({ length: columns }, () => Math.floor(Math.random() * -30))
function draw() {
  ctx.fillStyle = 'rgba(10, 10, 14, 0.08)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '${p.color}'
  ctx.font = fontSize + 'px monospace'
  for (let i = 0; i < columns; i++) {
    const ch = chars[Math.floor(Math.random() * chars.length)]
    ctx.fillText(ch, i * fontSize, drops[i] * fontSize)
    if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0
    drops[i]++
  }
}
const timer = setInterval(draw, ${intervalFor(p.speed)})`

const genReact = (p) => `import { useEffect, useRef } from 'react'

export default function MatrixRain() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#0a0a0e'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ${genJsCore(p).replace(/\n/g, '\n    ')}
    return () => clearInterval(timer)
  }, [])

  return <canvas ref={ref} width={800} height={400} style={{ width: '100%', borderRadius: 12 }} />
}`

const genHtml = (p) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Matrix Rain</title>
<style>
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0a0a0e; }
canvas { width: min(90vw, 800px); border-radius: 12px; background: #0a0a0e; }
</style>
</head>
<body>
<canvas id="matrix" width="800" height="400"></canvas>
<script>
const canvas = document.getElementById('matrix')
const ctx = canvas.getContext('2d')
ctx.fillStyle = '#0a0a0e'
ctx.fillRect(0, 0, canvas.width, canvas.height)
${genJsCore(p)}
</script>
</body>
</html>`

const genPython = (p) => `import curses
import random
import time

CHARS = "${CHARS}"
SPEED = ${(intervalFor(p.speed) / 1000).toFixed(3)}

def main(stdscr):
    curses.curs_set(0)
    curses.start_color()
    curses.use_default_colors()
    curses.init_pair(1, curses.${p.curses}, -1)
    stdscr.nodelay(True)
    h, w = stdscr.getmaxyx()
    drops = [random.randint(-h, 0) for _ in range(w - 1)]
    while True:
        if stdscr.getch() != -1:
            break
        stdscr.erase()
        for x, y in enumerate(drops):
            if 0 <= y < h - 1:
                stdscr.addstr(y, x, random.choice(CHARS), curses.color_pair(1))
            drops[x] = y + 1 if y < h + random.randint(0, 20) else random.randint(-20, 0)
        stdscr.refresh()
        time.sleep(SPEED)

curses.wrapper(main)`

const MatrixRainCustomizer = () => {
  const canvasRef = useRef(null)
  const [color, setColor] = useState('#00ff41')
  const [fontSize, setFontSize] = useState(14)
  const [speed, setSpeed] = useState(6)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#0a0a0e'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const columns = Math.floor(canvas.width / fontSize)
    const drops = Array.from({ length: columns }, () => Math.floor(Math.random() * -30))
    const draw = () => {
      ctx.fillStyle = 'rgba(10, 10, 14, 0.08)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = color
      ctx.font = `${fontSize}px monospace`
      for (let i = 0; i < columns; i++) {
        const ch = CHARS[Math.floor(Math.random() * CHARS.length)]
        ctx.fillText(ch, i * fontSize, drops[i] * fontSize)
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0
        drops[i]++
      }
    }
    draw()
    if (reduced) return
    const timer = setInterval(draw, intervalFor(speed))
    return () => clearInterval(timer)
  }, [color, fontSize, speed])

  const curses = COLORS.find(c => c.value === color)?.curses || 'COLOR_GREEN'
  const params = { color, fontSize, speed, curses }

  const files = useMemo(() => ([
    { id: 'react',  label: 'React', filename: 'MatrixRain.jsx', code: genReact(params) },
    { id: 'html',   label: 'HTML + JS', filename: 'matrix-rain.html', code: genHtml(params) },
    { id: 'python', label: 'Python', filename: 'matrix_rain.py', code: genPython(params) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ]), [color, fontSize, speed])

  return (
    <CustomizerShell
      preview={
        <div className='flex h-full min-h-[240px] items-center overflow-hidden rounded-[12px] border border-line bg-[#0a0a0e] p-3'>
          <canvas ref={canvasRef} width={640} height={220} className='w-full rounded-[8px]' />
        </div>
      }
      controls={
        <>
          <SwatchRow label='Rain color' options={COLORS} value={color} onChange={setColor} />
          <Field label='Glyph size' value={`${fontSize}px`}>
            <Slider accent='emerald' min={10} max={26} step={2} value={fontSize} onChange={setFontSize} />
          </Field>
          <Field label='Fall speed' value={`${speed}/10`}>
            <Slider accent='cyan' min={1} max={10} step={1} value={speed} onChange={setSpeed} />
          </Field>
        </>
      }
      files={files}
      note='The Python tab is a real terminal rain — run it in any console (curses ships with Python on macOS/Linux; pip install windows-curses on Windows). Press any key to quit.'
    />
  )
}

export default MatrixRainCustomizer

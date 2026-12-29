// The scan that turns one code into the next: a line of light goes down the
// picture and every module it passes shrinks away and comes back as the new one.
// The real canvas is painted at once and stays scannable; this only covers the
// part the line has not reached yet, on a canvas of its own that is removed at
// the end. Call beforeSweep(canvas) before painting and the function it returns
// afterwards.
import { inView, still } from '../redesign/motion'

const SWEEP = 460
const LOCK = 240 // the three corner eyes answer when the scan worked
const BAND = 4 // modules that are turning at the same time
const running = new WeakMap()

export function beforeSweep(canvas) {
  if (still() || !inView(canvas.getBoundingClientRect())) return null
  // Typing: the line that is under way goes on and uncovers the latest code.
  const busy = running.get(canvas)
  if (busy) return (modules, bg, ok) => { busy.modules = modules; busy.bg = bg; busy.ok = ok }
  let old = null
  if (canvas.dataset.painted) {
    old = document.createElement('canvas')
    old.width = canvas.width
    old.height = canvas.height
    old.getContext('2d').drawImage(canvas, 0, 0)
  }
  canvas.dataset.painted = '1'
  return (modules, bg, ok) => sweep(canvas, old, { modules, bg, ok })
}

function sweep(canvas, old, job) {
  const box = canvas.parentElement
  if (!box || running.has(canvas)) return
  const top = document.createElement('canvas')
  const W = (top.width = canvas.width)
  const H = (top.height = canvas.height)
  top.setAttribute('aria-hidden', 'true')
  top.setAttribute('data-mo-ghost', '')
  top.style.cssText = `position:absolute;left:${canvas.offsetLeft}px;top:${canvas.offsetTop}px;width:${canvas.offsetWidth}px;height:${canvas.offsetHeight}px;pointer-events:none`
  const c = top.getContext('2d')
  running.set(canvas, job)
  const css = getComputedStyle(document.documentElement)
  const light = css.getPropertyValue('--accent').trim() || '#f5b23c'
  const good = css.getPropertyValue('--cat-game').trim() || '#34d399'
  const t0 = performance.now()
  const end = () => { running.delete(canvas); top.remove() }

  const frame = (now) => {
    const t = now - t0
    if (!canvas.isConnected || canvas.width !== W || t > SWEEP + LOCK) { end(); return }
    c.clearRect(0, 0, W, H)
    const cells = job.modules + 8
    const s = W / cells
    const p = Math.min(1, Math.max(0, t) / SWEEP)
    const row = (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p)) * (cells + BAND)
    const y = row * s
    if (y < H) {
      if (old) c.drawImage(old, 0, y, W, H - y, 0, y, W, H - y)
      else { c.fillStyle = job.bg; c.fillRect(0, y, W, H - y) }
    }
    for (let r = Math.max(0, Math.floor(row - BAND)); r < Math.min(cells, row); r++) {
      const q = (row - r) / BAND
      const from = q < 0.5 ? old : canvas
      const k = Math.abs(q * 2 - 1) * s
      c.fillStyle = job.bg
      c.fillRect(0, r * s, W, s)
      if (from) for (let i = 0; i < cells; i++) c.drawImage(from, i * s, r * s, s, s, i * s + (s - k) / 2, r * s + (s - k) / 2, k, k)
    }
    if (p < 1) {
      c.save()
      c.shadowColor = light
      c.shadowBlur = s
      c.fillStyle = light
      c.fillRect(0, Math.min(H, y) - s / 8, W, s / 4)
      c.restore()
    }
    const lock = (t - SWEEP * 0.85) / (LOCK + SWEEP * 0.15)
    if (lock > 0 && job.ok) {
      c.save()
      c.globalAlpha = 1 - lock
      c.strokeStyle = good
      c.lineWidth = s * 0.5
      const grow = (1 - (1 - lock) ** 3) * s * 1.6
      for (const [ex, ey] of [[4, 4], [job.modules - 3, 4], [4, job.modules - 3]]) {
        c.beginPath()
        c.roundRect?.(ex * s - grow, ey * s - grow, 7 * s + grow * 2, 7 * s + grow * 2, s * 1.2)
        c.stroke()
      }
      c.restore()
    }
    requestAnimationFrame(frame)
  }
  frame(t0)
  box.append(top)
  requestAnimationFrame(frame)
}

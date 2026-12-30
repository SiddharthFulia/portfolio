// The lit windows, on a sheet over the dark house. A press spreads from the
// middle outwards; a new house wakes up window by window.
//
//   const lamps = makeLamps(canvas, { tick })
//   lamps.fit(plan, k)           after the stage changed its size
//   lamps.show(lights, calm)     what should be on
//   lamps.stop()
//
// tick(on) is called when a window begins to change; a calm press is one tick. Every room is painted once
// per size, and frames are drawn only while a light comes or goes.
import { glow } from '../../../components/arcade/canvasArt'
import { centreOf } from './engine'
import { paintWindow } from './house'

const ON = 280, OFF = 170, NEXT = 85

// An old lamp: it flickers once before it stays.
const rise = (t) => (t < 0.2 ? (t / 0.2) * 0.8 : t < 0.42 ? 0.8 - ((t - 0.2) / 0.22) * 0.55 : 0.25 + (1 - (1 - (t - 0.42) / 0.58) ** 2) * 0.75)

export function makeLamps(canvas, { tick }) {
  const g = canvas.getContext('2d')
  let plan = null, k = 1, frame = 0, rooms = [], lights = [], steps = []

  const room = (i) => {
    if (!rooms[i]) {
      const c = document.createElement('canvas'), s = Math.round(plan.c * k)
      c.width = c.height = s
      const r = c.getContext('2d')
      r.scale(s / plan.c, s / plan.c)
      paintWindow(r, i, plan.c)
      rooms[i] = c
    }
    return rooms[i]
  }

  function draw(time) {
    frame = 0
    if (!plan) return
    const { n, c, grid } = plan
    let busy = false
    g.clearRect(0, 0, plan.w, plan.h)
    const lit = lights.map((on, i) => {
      const step = steps[i]
      if (!step) return on
      const t = (time - step.at) / (on ? ON : OFF)
      if (t >= 0 && !step.told) { step.told = true; tick(on) }
      if (t >= 1) { steps[i] = null; return on }
      busy = true
      return t <= 0 ? 1 - on : on ? rise(t) : 1 - t
    })
    const each = (paint) => lit.forEach((a, i) => { if (a) { g.globalAlpha = a; paint(i, grid.x + (i % n) * c, grid.y + Math.floor(i / n) * c) } })
    each((i, x, y) => glow(g, x + c / 2, y + c * 0.48, c * 0.86, '#ffb14e', 0.5 * lit[i]))
    each((i, x, y) => g.drawImage(room(i), x, y, c, c))
    g.globalAlpha = 1
    if (busy) wake()
  }
  const wake = () => { frame ||= requestAnimationFrame(draw) }
  const now = () => { cancelAnimationFrame(frame); draw(performance.now()) }

  return {
    fit(next, scale) {
      if (next.n !== plan?.n) steps = lights = []
      plan = next; k = scale; rooms = []
      canvas.width = Math.round(plan.w * k); canvas.height = Math.round(plan.h * k)
      g.setTransform(canvas.width / plan.w, 0, 0, canvas.height / plan.h, 0, 0)
      now()
    },
    show(next, calm) {
      const old = lights.length === next.length ? lights : next.map(() => 0), n = Math.sqrt(next.length), time = performance.now(), from = centreOf(n, old, next)
      lights = next
      if (calm && from >= 0) tick(next[from])
      steps = next.map((on, i) => {
        if (calm || on === old[i]) return on === old[i] ? steps[i] : null
        const wait = from >= 0 ? (i === from ? 0 : NEXT) : ((i % n) + Math.floor(i / n)) * 38 + ((i * 7) % 5) * 26
        return { at: time + wait }
      })
      now()
    },
    stop() { cancelAnimationFrame(frame) },
  }
}

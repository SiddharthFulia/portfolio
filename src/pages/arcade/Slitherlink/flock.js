// Where the sheep are. They graze where the board leaves room; for the finished
// fence they line up outside it and jump in.
import { speck } from '../../../components/arcade/sprite.js'
import { barnAt } from './meadow.js'
import { sheep } from './sheep.js'

const SPEED = 3.3 // cells a second
const MOST = 9

export default function makeFlock(sfx) {
  let own = [], room = '', home = [], start = 0, heard = 0
  let band = [], laid = '' // who jumps in, and for which size of the stage their ways are laid

  // Free places on the grass, as far from the board and the tools as a sheep is long.
  const settle = (v, c) => {
    const size = Math.max(30, Math.min(64, c * 0.72)), right = v.w - v.x - v.size
    room = `${v.w} ${v.h} ${v.size} ${v.y}`
    if (right > 180) {
      const x = v.x + v.size, top = v.side ? v.side.y : v.h * 0.3, low = v.side ? v.side.y + v.side.h : v.h * 0.7
      home = [[x + right * 0.2, top * 0.62, 0.4], [x + right * 0.42, top * 0.36, 2.7], [x + right * 0.2, low + (v.h - low) * 0.42, -0.5], [x + right * 0.4, low + (v.h - low) * 0.6, 3.5]].filter(([, y]) => y > size * 0.5 && y < v.h - size * 0.5)
      if (top < 90) home = home.slice(2)
    } else {
      const gap = v.side ? v.side.y - v.y - v.tall : 0
      home = gap > size * 1.1 ? [[v.w * 0.24, v.y + v.tall + gap / 2, 0.2], [v.w * 0.7, v.y + v.tall + gap / 2, 3]] : []
    }
    own = home.map(([x, y, turn], k) => ({ x, y, turn, x1: x, y1: y, size, rest: 0, k }))
  }

  // From every side of the board, the first cell of the meadow one meets there.
  const doors = ({ inside, puzzle: { n } }) => {
    const list = []
    for (let l = 0; l < n; l++) for (const [side, at] of [['right', (k) => l * n + n - 1 - k], ['down', (k) => (n - 1 - k) * n + l], ['left', (k) => l * n + k], ['up', (k) => k * n + l]]) {
      let k = 0
      while (k < n && !inside[at(k)]) k++
      let deep = k
      while (deep + 1 < n && inside[at(deep + 1)]) deep++
      if (k < n) list.push({ side, l, k, deep: Math.min(deep, k + 2) })
    }
    return list
  }

  return {
    graze: () => { start = 0; room = '' }, // back on the grass, for a new or an emptied meadow
    gather(s, when) {
      start = when
      heard = 0
      const all = doors(s), taken = new Set(), sides = { right: 0, down: 1, left: 2, up: 3 }
      all.sort((a, b) => sides[a.side] - sides[b.side] || speck(a.l, 3) - speck(b.l, 3))
      const n = s.puzzle.n, go = []
      for (const d of all) {
        const cell = (k) => (d.side === 'right' ? [n - 1 - k, d.l] : d.side === 'left' ? [k, d.l] : d.side === 'down' ? [d.l, n - 1 - k] : [d.l, k])
        let k = d.deep
        while (k >= d.k && taken.has(String(cell(k)))) k--
        if (k < d.k || go.length === MOST) continue
        taken.add(String(cell(k)))
        go.push({ ...d, to: cell(k) })
      }
      band = go
      laid = ''
    },
    draw(g, v, now, { c, x0, y0, n }) {
      if (room !== `${v.w} ${v.h} ${v.size} ${v.y}`) settle(v, c)
      if (!start) {
        // Grazing: now and then one takes a few steps.
        let wait = 0
        for (const o of own) {
          if (v.calm) { sheep(g, o.x, o.y, o.size, o.turn, { graze: o.k % 2 }); continue }
          if (!o.rest) o.rest = now + 1500 + speck(o.k, 9) * 5000
          if (now > o.rest) {
            const [hx, hy] = home[o.k], a = speck(o.k, now) * 6.3, far = o.size * 0.55
            o.x1 = hx + Math.cos(a) * far
            o.y1 = Math.max(o.size * 0.5, Math.min(v.h - o.size * 0.5, hy + Math.sin(a) * far * 0.6))
            o.rest = now + 4000 + speck(o.k, now, 2) * 7000
          }
          const dx = o.x1 - o.x, dy = o.y1 - o.y, far = Math.hypot(dx, dy), going = far > 1.5
          if (going) {
            const step = Math.min(far, o.size * 0.012), to = Math.atan2(dy, dx), off = Math.atan2(Math.sin(to - o.turn), Math.cos(to - o.turn))
            o.turn += off * 0.06
            if (Math.abs(off) < 0.9) { o.x += (dx / far) * step; o.y += (dy / far) * step }
          }
          sheep(g, o.x, o.y, o.size, o.turn, { step: going ? now / 90 : 0, graze: going ? 0 : 1, nod: going ? 0 : Math.sin(now / 420 + o.k * 2) * 0.35 })
          wait = 34
        }
        return wait
      }
      // The way of each: from the grass beside the board, or from outside the
      // picture, to the line it takes, then straight on over the fence.
      const size = Math.min(84, c * 0.74)
      if (laid !== room) {
        laid = room
        const free = [...own], barn = barnAt(v, n)
        band.forEach((d, k) => {
          const flat = d.side === 'right' || d.side === 'left', sign = d.side === 'right' || d.side === 'down' ? 1 : -1, to = [x0 + (d.to[0] + 0.5) * c, y0 + (d.to[1] + 0.5) * c]
          const out = (far) => (flat ? [(sign > 0 ? x0 + n * c : x0) + sign * far, to[1]] : [to[0], (sign > 0 ? y0 + n * c : y0) + sign * far])
          const near = free.length && d.side === (v.w - v.x - v.size > 180 ? 'right' : 'down') ? free.sort((a, b) => Math.hypot(a.x - to[0], a.y - to[1]) - Math.hypot(b.x - to[0], b.y - to[1])).shift() : null
          const edge = flat ? (sign > 0 ? v.w - x0 - n * c : x0) : sign > 0 ? v.h - y0 - n * c : y0
          d.hidden = !near
          d.way = [near ? [near.x, near.y] : barn && d.side === 'right' ? barn.door : out(edge + size), out(c * 0.95), to]
          d.legs = [0, 1].map((j) => Math.hypot(d.way[j + 1][0] - d.way[j][0], d.way[j + 1][1] - d.way[j][1]))
          d.at = start + (near ? k * 90 : 260 + k * 190)
          d.fence = (sign > 0 ? n - d.k : d.k) * c + (flat ? x0 : y0)
          Object.assign(d, { flat, sign })
        })
      }
      let busy = 0
      band.forEach((d, k) => {
        const all = d.legs[0] + d.legs[1], long = (all / (Math.max(c, 60) * SPEED)) * 1000, t = v.calm ? 1 : Math.max(0, Math.min(1, (now - d.at) / long))
        const gone = Math.min(1, t < 0.8 ? t * 1.1 : 0.88 + 0.12 * Math.sin(((t - 0.8) / 0.2) * Math.PI / 2)) * all, j = gone < d.legs[0] ? 0 : 1, f = d.legs[j] ? (gone - (j ? d.legs[0] : 0)) / d.legs[j] : 1
        const [ax, ay] = d.way[j], [bx, by] = d.way[j + 1], x = ax + (bx - ax) * f, y = ay + (by - ay) * f, rest = t === 1
        const air = j ? Math.max(0, 1 - (((d.flat ? x : y) - d.fence) * d.sign / c / 0.62) ** 2) : 0
        if (!rest) busy = 1
        if (air > 0.5 && k >= heard) { heard = k + 1; sfx?.beep({ freq: 560 + (k % 5) * 70, type: 'triangle', dur: 0.16, gain: 0.05 }); sfx?.beep({ freq: 835 + (k % 5) * 104, type: 'sine', dur: 0.22, gain: 0.03 }) }
        if (d.hidden && t === 0) return
        const to = Math.atan2(by - ay, bx - ax)
        d.turn = d.turn === undefined || v.calm ? to : d.turn + Math.atan2(Math.sin(to - d.turn), Math.cos(to - d.turn)) * 0.22
        g.globalAlpha = d.hidden ? Math.min(1, gone / size / 0.5) : 1
        sheep(g, x, y, size, d.turn + (rest ? (speck(k, 5) - 0.5) * 0.9 : 0), { up: air, step: rest || t === 0 ? 0 : now / 62 + k, graze: rest ? 1 : 0, nod: rest && !v.calm ? Math.sin(now / 420 + k * 2) * 0.35 : 0 })
        g.globalAlpha = 1
      })
      return busy || (v.calm ? 0 : 40)
    },
  }
}

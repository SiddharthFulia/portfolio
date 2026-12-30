// The place of Missile Command: a bay at night in petrol green. Low clouds that
// every blast lights up, a dark far shore, the quay the cities stand on and the
// water in front of it.
//
//   const bay = makeBay(view)       for this size of the stage
//   bay.paint(g)                    all that stands still
//   bay.clouds(ctx, lights, drift)  lights: [{ x, y, r, power }]
//   bay.shine(ctx, x, y, r, a, t)   the light of a fire on the water
import { glow } from '../../../components/arcade/canvasArt'
import { makeNoise, painted, smooth } from '../../../components/arcade/noise'
import { speck } from '../../../components/arcade/sprite'
import { GROUND } from './rules.js'

export const WATER = GROUND + 15
const LOW = 214 // how far down the clouds hang
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const down = (g, y, h, ...colors) => { const l = g.createLinearGradient(0, y, 0, y + h); colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c)); return l }

export default function makeBay(view) {
  const n = makeNoise(23), CW = 420, CH = 200, left = view.left - 40, wide = view.w + 80, top = view.top, high = LOW - top
  const dense = (x, y) => { const ux = (left + (x / CW) * wide) / 150, uy = (top + (y / CH) * high) / 62, hang = 1 - smooth(-10, LOW, top + (y / CH) * high); return smooth(0.62 - hang * 0.42, 0.98 - hang * 0.3, n.fine(ux + 3, uy + 9, 5)) * smooth(0, 0.35, hang) }
  const under = (x, y) => Math.max(0, Math.min(1, 0.42 + (dense(x, y) - dense(x, y + 5)) * 2.1))
  const cloud = painted(CW, CH, (x, y) => { const d = dense(x, y), l = under(x, y); return [10 + l * 34, 30 + l * 62, 38 + l * 64, d * 235] })
  const mask = painted(CW, CH, (x, y) => { const d = dense(x, y), l = under(x, y); return [255, 255, 255, (0.16 * smooth(CH, CH * 0.6, y) + d * 0.84) * (0.3 + l * 0.7) * 255] })
  const lit = document.createElement('canvas'); lit.width = CW; lit.height = CH
  const lc = lit.getContext('2d')
  const streak = document.createElement('canvas'); streak.width = 160; streak.height = 200
  {
    const g = streak.getContext('2d')
    for (let y = 2; y < 200; y += 4) { const f = 1 - y / 200, w = 20 + speck(y, 3) * 54 * (0.5 + f * 0.7), x = 80 + (speck(y, 7) - 0.5) * 30, l = g.createLinearGradient(x - w, 0, x + w, 0); l.addColorStop(0, 'rgba(255,150,70,0)'); l.addColorStop(0.5, `rgba(255,${Math.round(118 + f * 72)},${Math.round(44 + f * 62)},${0.9 * f + 0.06})`); l.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = l; g.fillRect(x - w, y, w * 2, 2.6) }
  }

  const shore = (g, base, tall, color, seed) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(view.left - 9, GROUND + 4)
    for (let x = view.left - 9; x <= view.right + 9; x += 5) g.lineTo(x, base - tall * n.fine(x / 170 + seed, seed, 4))
    g.lineTo(view.right + 9, GROUND + 4); g.fill()
  }
  return {
    paint(g) {
      g.fillStyle = down(g, 0, GROUND, '#02080c', '#041820', '#08303a', '#12565b', '#2f8a80'); g.fillRect(view.left, view.top, view.w, view.h)
      g.fillStyle = '#02080c'; g.fillRect(view.left, view.top, view.w, Math.max(0, -view.top))
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(200,244,240,${0.15 + speck(i, 5) * 0.5})`; const r = 0.6 + speck(i, 6) * 0.8; g.fillRect(view.left + speck(i, 1) * view.w, 60 + speck(i, 2) * 270, r, r) }
      glow(g, 400, GROUND, 470, '#58c4b0', 0.26)
      shore(g, GROUND - 26, 104, '#0b3a42', 2.2)
      for (let i = 0; i < 70; i++) { const x = view.left + speck(i, 11) * view.w; g.fillStyle = speck(i, 12) > 0.35 ? 'rgba(255,214,150,0.6)' : 'rgba(170,255,240,0.55)'; g.fillRect(x, GROUND - 24 - speck(i, 13) * 22, 1.4, 1.4) }
      // The town between the cities, without lights: they have been switched off.
      for (let x = view.left - 4, i = 0; x < view.right; i++) { const w = 9 + speck(i, 21) * 15, h = 8 + speck(i, 22) ** 2 * 34; g.fillStyle = down(g, GROUND - h, h, '#0a2a32', '#071d24'); g.fillRect(x, GROUND - h, w + 0.6, h); if (speck(i, 23) > 0.86) g.fillRect(x + w / 2, GROUND - h - 11, 1, 11); x += w }
      // The quay, with its lamps.
      g.fillStyle = down(g, GROUND, WATER - GROUND, '#33646a', '#1a3b42', '#0b1f26'); g.fillRect(view.left, GROUND, view.w, WATER - GROUND)
      g.fillStyle = 'rgba(170,245,232,0.5)'; g.fillRect(view.left, GROUND, view.w, 1.1)
      g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = Math.floor(view.left / 22) * 22; x < view.right; x += 22) g.fillRect(x, GROUND + 3, 1, WATER - GROUND)
      // The water.
      const deep = view.bottom - WATER
      g.fillStyle = down(g, WATER, deep, '#0c3f47', '#062730', '#02090d'); g.fillRect(view.left, WATER, view.w, deep)
      for (let i = 0; i < 420; i++) {
        const q = speck(i, 31) ** 1.6, y = WATER + 2 + q * deep, w = 8 + q * 46 + speck(i, 33) * 22
        g.fillStyle = speck(i, 34) > 0.42 ? `rgba(120,220,208,${0.05 + 0.1 * speck(i, 35)})` : 'rgba(0,8,12,0.28)'; g.beginPath(); g.ellipse(view.left + speck(i, 32) * view.w, y, w, 0.7 + q * 1.4, 0, 0, 7); g.fill()
      }
      for (let x = Math.floor(view.left / 44) * 44 + 11; x < view.right; x += 44) { glow(g, x, GROUND + 5, 13, '#ffd08a', 0.55); g.fillStyle = '#ffe9bf'; g.fillRect(x - 1, GROUND + 4, 2, 2); g.globalAlpha = 0.24; g.drawImage(streak, x - 9, WATER, 18, Math.min(60, deep)); g.globalAlpha = 1 }
    },
    clouds(ctx, lights, drift) {
      ctx.drawImage(cloud, left + drift, top, wide, high)
      if (!lights.length) return
      lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, CW, CH); lc.globalCompositeOperation = 'lighter'
      for (const { x, y, r, power, color = '#ff8a34' } of lights) {
        const lx = ((x - left - drift) / wide) * CW, ly = ((Math.min(y, LOW) - top) / high) * CH, far = 170 + r * 4.2
        lc.save(); lc.translate(lx, ly); lc.scale(CW / wide, CH / high); glow(lc, 0, 0, far, color, Math.min(1, power * 1.5 * (1 - smooth(180, 640, y - LOW + 120) * 0.6))); lc.restore()
      }
      lc.globalCompositeOperation = 'destination-in'; lc.drawImage(mask, 0, 0)
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(lit, left + drift, top, wide, high); ctx.globalCompositeOperation = 'source-over'
    },
    shine(ctx, x, y, r, a, t) {
      const deep = view.bottom - WATER, long = Math.min(deep, 30 + r * 2.4 + (GROUND - y) * 0.2), w = r * (1.5 + (GROUND - y) / 700), sway = calm.matches ? 0 : Math.sin(t * 0.13 + x) * 2.4
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(streak, x - w + sway, WATER, w * 2, long); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
    },
  }
}

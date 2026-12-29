// Draws what the face service found over a picture or the camera: the mesh
// between the 68 points, the outline of eyes and lips, the box and the mood.
// The same drawing is used for the painting and for the live camera.
import MESH from './samples/mesh.json'

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const LINES = [
  ['jaw', range(0, 16)], ['brow', range(17, 21)], ['brow', range(22, 26)],
  ['nose', range(27, 30)], ['nose', range(31, 35)],
  ['eye', [...range(36, 41), 36]], ['eye', [...range(42, 47), 42]],
  ['lip', [...range(48, 59), 48]], ['lip', [...range(60, 66), 60]],
]
const partOf = (i) => (i <= 16 ? 'jaw' : i <= 26 ? 'brow' : i <= 35 ? 'nose' : i <= 47 ? 'eye' : 'lip')

/** Picture coordinates to stage coordinates for a picture that covers the stage. */
export function cover(iw, ih, w, h, mirror = false) {
  const s = Math.max(w / iw, h / ih)
  const dx = (w - iw * s) / 2, dy = (h - ih * s) / 2
  return { s, x: (v) => (mirror ? w - (v * s + dx) : v * s + dx), y: (v) => v * s + dy }
}

/** Fits a canvas to its box at the density of the screen; returns its context and size. */
export function fit(canvas) {
  const r = canvas.getBoundingClientRect()
  const d = Math.min(2, window.devicePixelRatio || 1)
  const W = Math.round(r.width * d), H = Math.round(r.height * d)
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(d, 0, 0, d, 0, 0)
  ctx.clearRect(0, 0, r.width, r.height)
  return { ctx, w: r.width, h: r.height }
}

/** `upTo` (0 to 1) shows the drawing down to that height, for the first reading. */
export function drawFaces(canvas, data, { mirror = false, mesh = true, box = true, pal, upTo = 1 }) {
  const { ctx, w, h } = fit(canvas)
  if (!w || !data?.faces?.length) return
  const at = cover(data.imageSize?.width || w, data.imageSize?.height || h, w, h, mirror)

  if (upTo < 1) {
    const y = h * upTo
    ctx.save()
    ctx.beginPath(); ctx.rect(0, 0, w, y); ctx.clip()
  }
  for (const face of data.faces) {
    const bb = face.boundingBox
    if (box && bb) {
      const x0 = Math.min(at.x(bb.x), at.x(bb.x + bb.width)), y0 = at.y(bb.y)
      const bw = bb.width * at.s, bh = bb.height * at.s, k = Math.min(26, bw * 0.16)
      ctx.strokeStyle = pal.box; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      ctx.beginPath()
      for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x0 + bw, y0, -1, 1], [x0, y0 + bh, 1, -1], [x0 + bw, y0 + bh, -1, -1]]) {
        ctx.moveTo(cx, cy + sy * k); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * k, cy)
      }
      ctx.stroke()
      const mood = typeof face.mood === 'string' ? face.mood : face.mood?.label
      if (mood) {
        ctx.font = '600 14px "Work Sans", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
        const tw = ctx.measureText(mood).width + 20, tx = Math.min(Math.max(4, x0), w - tw - 4), ty = Math.max(4, y0 - 36)
        ctx.fillStyle = pal.box
        ctx.beginPath(); ctx.roundRect(tx, ty, tw, 26, 13); ctx.fill()
        ctx.fillStyle = '#1a1206'; ctx.fillText(mood, tx + 10, ty + 13.5)
      }
    }
    const raw = face.landmarks?.points
    if (!mesh || !(raw?.length >= 68)) continue
    const pts = raw.map((p) => [at.x(p.x ?? p[0]), at.y(p.y ?? p[1])])
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.strokeStyle = pal.mesh; ctx.lineWidth = 0.9; ctx.globalAlpha = 0.5
    ctx.beginPath()
    for (const [a, b] of MESH) { ctx.moveTo(...pts[a]); ctx.lineTo(...pts[b]) }
    ctx.stroke()
    ctx.globalAlpha = 0.95; ctx.lineWidth = 1.8
    for (const [part, idx] of LINES) {
      ctx.strokeStyle = pal[part]
      ctx.beginPath()
      idx.forEach((n, i) => (i ? ctx.lineTo(...pts[n]) : ctx.moveTo(...pts[n])))
      ctx.stroke()
    }
    const g = face.landmarks.groups
    for (const [part, loop, fill] of [['lip', g?.outerLip, face.features?.smiling ? 0.16 : 0], ['lip', g?.innerLip, 0.08], ['eye', g?.leftEye, 0.1], ['eye', g?.rightEye, 0.1]]) {
      if (!loop?.length) continue
      ctx.strokeStyle = ctx.fillStyle = pal[part]
      ctx.beginPath()
      loop.forEach((p, i) => (i ? ctx.lineTo(at.x(p.x), at.y(p.y)) : ctx.moveTo(at.x(p.x), at.y(p.y))))
      ctx.closePath(); ctx.stroke()
      if (fill) { ctx.globalAlpha = fill; ctx.fill(); ctx.globalAlpha = 0.95 }
    }
    ctx.globalAlpha = 1
    pts.forEach(([x, y], i) => { ctx.fillStyle = pal[partOf(i)]; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill() })
  }
  if (upTo < 1) {
    ctx.restore()
    const y = h * upTo
    const glow = ctx.createLinearGradient(0, y - 60, 0, y)
    glow.addColorStop(0, 'transparent'); glow.addColorStop(1, 'rgb(246 178 60 / 0.28)')
    ctx.fillStyle = glow; ctx.fillRect(0, y - 60, w, 60)
    ctx.fillStyle = 'rgb(255 236 200 / 0.95)'; ctx.fillRect(0, y - 1.5, w, 1.5)
  }
}

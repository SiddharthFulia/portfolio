// Face Lab's filters, drawn on a photo. Everything is placed from the eyes,
// nose and mouth the face service found, so it follows a tilted head.
// One unit is the distance between the eyes; (0, 0) is the point between them.
const mean = (pts) => pts.reduce((s, p) => ({ x: s.x + p.x / pts.length, y: s.y + p.y / pts.length }), { x: 0, y: 0 })

function anchors(face) {
  const bb = face.boundingBox
  const p = face.landmarks?.points
  if (!(p?.length >= 68)) {
    const mid = { x: bb.x + bb.width / 2, y: bb.y + bb.height * 0.4 }
    return { mid, u: bb.width * 0.46, tilt: 0, lip: { x: 0, y: 0.78 }, l: { x: -0.5, y: 0 }, r: { x: 0.5, y: 0 }, top: -(bb.height * 0.4) / (bb.width * 0.46), chin: 1.3 }
  }
  const a = mean(p.slice(36, 42)), b = mean(p.slice(42, 48)), mid = mean([a, b])
  const tilt = Math.atan2(b.y - a.y, b.x - a.x)
  // A head turned to the side brings the eyes closer together on the picture.
  const u = Math.max(Math.hypot(b.x - a.x, b.y - a.y), bb.width * 0.42)
  const into = (q) => { const dx = (q.x - mid.x) / u, dy = (q.y - mid.y) / u; return { x: dx * Math.cos(tilt) + dy * Math.sin(tilt), y: dy * Math.cos(tilt) - dx * Math.sin(tilt) } }
  const lip = into(mean(p.slice(48, 60))), nose = into(p[31]), chin = into(p[10])
  return { mid, u, tilt, l: into(a), r: into(b), lip: { x: lip.x, y: (lip.y + nose.y) / 2 + 0.06 }, top: Math.min(-0.62, (bb.y - mid.y) / u), chin: chin.y }
}

const heart = (c, x, y, s) => {
  c.beginPath(); c.moveTo(x, y + s * 0.42)
  c.bezierCurveTo(x - s * 0.75, y - s * 0.1, x - s * 0.42, y - s * 0.62, x, y - s * 0.22)
  c.bezierCurveTo(x + s * 0.42, y - s * 0.62, x + s * 0.75, y - s * 0.1, x, y + s * 0.42)
  c.closePath()
}

const DRAW = {
  sunglasses(c, a) {
    const y = 0.04, w = 0.78, h = 0.56
    for (const e of [a.l, a.r]) {
      const g = c.createLinearGradient(0, e.y - h / 2, 0, e.y + h / 2)
      g.addColorStop(0, '#0b0b12'); g.addColorStop(1, '#3a3350')
      c.fillStyle = g; c.strokeStyle = '#050508'; c.lineWidth = 0.05
      c.beginPath(); c.roundRect(e.x - w / 2, e.y + y - h / 2, w, h, [0.1, 0.1, 0.27, 0.27]); c.fill(); c.stroke()
      c.fillStyle = 'rgb(255 255 255 / 0.3)'
      c.beginPath(); c.moveTo(e.x - 0.24, e.y + y - 0.2); c.lineTo(e.x - 0.04, e.y + y - 0.2); c.lineTo(e.x - 0.2, e.y + y + 0.12); c.lineTo(e.x - 0.3, e.y + y + 0.02); c.fill()
    }
    c.lineWidth = 0.08; c.strokeStyle = '#050508'
    c.beginPath(); c.moveTo(a.l.x + w / 2 - 0.04, a.l.y - 0.08); c.quadraticCurveTo(0, -0.2, a.r.x - w / 2 + 0.04, a.r.y - 0.08); c.stroke()
  },
  mustache(c, a) {
    const { x, y } = a.lip
    c.fillStyle = '#231712'
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(x, y - 0.08)
      c.bezierCurveTo(x + s * 0.16, y - 0.24, x + s * 0.42, y - 0.1, x + s * 0.5, y + 0.02)
      c.bezierCurveTo(x + s * 0.58, y + 0.08, x + s * 0.7, y + 0.02, x + s * 0.68, y - 0.1)
      c.bezierCurveTo(x + s * 0.86, y + 0.08, x + s * 0.6, y + 0.24, x + s * 0.4, y + 0.16)
      c.bezierCurveTo(x + s * 0.24, y + 0.12, x + s * 0.1, y + 0.1, x, y + 0.02); c.fill()
    }
  },
  crown(c, a) {
    const y = a.top + 0.08, w = 0.98, g = c.createLinearGradient(0, y - 0.95, 0, y)
    g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#d68a12')
    c.fillStyle = g; c.strokeStyle = '#8a5306'; c.lineWidth = 0.03; c.lineJoin = 'round'
    c.beginPath(); c.moveTo(-w, y - 0.7); c.lineTo(-w * 0.5, y - 0.4); c.lineTo(0, y - 0.92); c.lineTo(w * 0.5, y - 0.4); c.lineTo(w, y - 0.7); c.lineTo(w * 0.82, y); c.quadraticCurveTo(0, y - 0.14, -w * 0.82, y); c.closePath(); c.fill(); c.stroke()
    for (const [x, yy, col] of [[-w, y - 0.74, '#f43f5e'], [0, y - 0.96, '#22d3ee'], [w, y - 0.74, '#f43f5e']]) { c.fillStyle = col; c.beginPath(); c.arc(x, yy, 0.09, 0, 7); c.fill(); c.stroke() }
  },
  hearts(c, a) {
    for (const e of [a.l, a.r]) { c.fillStyle = '#f43f5e'; heart(c, e.x, e.y, 0.62); c.fill(); c.fillStyle = 'rgb(255 255 255 / 0.45)'; c.beginPath(); c.ellipse(e.x - 0.14, e.y - 0.14, 0.07, 0.045, -0.7, 0, 7); c.fill() }
  },
  devil(c, a) {
    for (const s of [-1, 1]) {
      const x = s * 0.62, y = a.top + 0.2, g = c.createLinearGradient(0, y - 0.8, 0, y)
      g.addColorStop(0, '#ff8a7a'); g.addColorStop(1, '#a80f22'); c.fillStyle = g
      c.beginPath(); c.moveTo(x - s * 0.2, y - 0.02); c.quadraticCurveTo(x + s * 0.02, y - 0.5, x + s * 0.44, y - 0.78); c.quadraticCurveTo(x + s * 0.42, y - 0.24, x + s * 0.18, y + 0.1); c.quadraticCurveTo(x, y + 0.12, x - s * 0.2, y - 0.02); c.fill()
    }
  },
  halo(c, a) {
    const y = a.top - 0.42
    for (const [w, col] of [[0.3, 'rgb(255 214 110 / 0.25)'], [0.15, '#ffd86b'], [0.05, '#fff7dc']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(0, y, 0.86, 0.24, 0, 0, 7); c.stroke() }
  },
  tears(c, a) {
    for (const e of [a.l, a.r]) for (const [dx, dy, s] of [[-0.04, 0.42, 0.13], [0.06, 0.76, 0.09]]) {
      const x = e.x + dx, y = e.y + dy; c.fillStyle = 'rgb(96 187 255 / 0.92)'
      c.beginPath(); c.moveTo(x, y - s * 1.7); c.bezierCurveTo(x + s * 1.3, y, x + s, y + s, x, y + s); c.bezierCurveTo(x - s, y + s, x - s * 1.3, y, x, y - s * 1.7); c.fill()
      c.fillStyle = 'rgb(255 255 255 / 0.8)'; c.beginPath(); c.arc(x - s * 0.35, y + s * 0.25, s * 0.22, 0, 7); c.fill()
    }
  },
  blush(c, a) {
    for (const e of [a.l, a.r]) {
      const x = e.x * 1.12, y = e.y + 0.5, g = c.createRadialGradient(x, y, 0, x, y, 0.38)
      g.addColorStop(0, 'rgb(255 80 110 / 0.62)'); g.addColorStop(1, 'rgb(255 80 110 / 0)'); c.fillStyle = g
      c.beginPath(); c.arc(x, y, 0.38, 0, 7); c.fill()
    }
  },
}

/** Draws `img` on the canvas with one filter over the face. `crop` = {x, y, size} shows only that square, for the buttons. */
export function drawFilter(canvas, img, face, id, crop) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height
  const ctx = canvas.getContext('2d')
  if (!crop) { canvas.width = iw; canvas.height = ih }
  const k = crop ? canvas.width / crop.size : 1
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(k, 0, 0, k, crop ? -crop.x * k : 0, crop ? -crop.y * k : 0)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, iw, ih)
  const bb = face?.boundingBox
  if (!bb || id === 'none') return
  if (id === 'pixelate') {
    const n = 14, small = document.createElement('canvas'); small.width = small.height = n
    small.getContext('2d').drawImage(img, bb.x, bb.y, bb.width, bb.height, 0, 0, n, n)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(small, bb.x, bb.y, bb.width, bb.height)
    ctx.imageSmoothingEnabled = true
    return
  }
  const a = anchors(face)
  ctx.save()
  ctx.translate(a.mid.x, a.mid.y); ctx.rotate(a.tilt); ctx.scale(a.u, a.u)
  DRAW[id]?.(ctx, a)
  ctx.restore()
}

/** The square around a head, with room above it for a crown. */
export function headSquare(face, iw, ih) {
  const bb = face.boundingBox
  const size = Math.min(iw, ih, Math.max(bb.width, bb.height) * 1.75)
  const x = bb.x + bb.width / 2 - size / 2, y = bb.y + bb.height * 0.42 - size / 2
  return { size, x: Math.max(0, Math.min(iw - size, x)), y: Math.max(0, Math.min(ih - size, y)) }
}

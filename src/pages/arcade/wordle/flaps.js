// The faces of the flaps: a letter on black, or on the colour of its mark. The
// mark has a sign of its own too: a tick for the right spot, two arrows for the
// wrong one. A face is painted once per size and then only copied.
export const FACES = {
  '': { top: '#2b2e34', low: '#17191d', ink: '#f8efd9' },
  g: { top: '#23925a', low: '#14693d', ink: '#ffffff' },
  y: { top: '#f7c23c', low: '#dc9a14', ink: '#241700' },
  x: { top: '#666d79', low: '#4b515c', ink: '#ffffff' },
}

const plate = (g, w, h, r) => { g.beginPath(); g.roundRect(0, 0, w, h, r) }

export function sign(g, mark, x, y, s, ink) {
  g.save()
  g.translate(x, y); g.scale(s, s)
  g.strokeStyle = ink; g.lineWidth = 0.17; g.lineCap = g.lineJoin = 'round'
  g.beginPath()
  if (mark === 'g') { g.moveTo(-0.4, 0.04); g.lineTo(-0.1, 0.34); g.lineTo(0.42, -0.32) }
  if (mark === 'y') { g.moveTo(-0.46, 0); g.lineTo(0.46, 0); g.moveTo(-0.22, -0.25); g.lineTo(-0.47, 0); g.lineTo(-0.22, 0.25); g.moveTo(0.22, -0.25); g.lineTo(0.47, 0); g.lineTo(0.22, 0.25) }
  g.stroke()
  g.restore()
}

function paintFace(g, w, h, letter, mark) {
  const { top, low, ink } = FACES[mark], r = Math.min(w, h) * 0.09, mid = h / 2
  const tone = g.createLinearGradient(0, 0, 0, h)
  tone.addColorStop(0, top); tone.addColorStop(0.49, mark ? top : '#202329'); tone.addColorStop(0.51, low); tone.addColorStop(1, low)
  plate(g, w, h, r); g.fillStyle = tone; g.fill()
  g.save(); g.clip()
  const s = mark === 'g' || mark === 'y' ? Math.max(Math.min(w, h) < 30 ? 6.5 : 8, w * 0.17) : 0
  if (letter) {
    const size = Math.min(h * (h < 36 ? 0.84 : 0.74), w * (w < 26 ? 0.74 : 0.86))
    g.font = `700 ${size}px Poppins, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
    // On a small flap the letter moves aside for its sign.
    const half = g.measureText(letter).width / 2, meets = s && mid - size * 0.35 < s * 1.3 ? w / 2 + half + 1 - (w - s * 1.35) : 0
    g.fillStyle = ink; g.fillText(letter, w / 2 - Math.max(0, Math.min(meets, w / 2 - half - 1)), mid + size * 0.35)
  }
  if (s) sign(g, mark, w - s * 0.85, s * 0.8, s, ink)
  // The upper flap leans over the lower one: a hard line and a soft shadow.
  const lean = g.createLinearGradient(0, mid, 0, mid + h * 0.16)
  lean.addColorStop(0, 'rgba(0,0,0,0.24)'); lean.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = lean; g.fillRect(0, mid, w, h * 0.16)
  g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, 0, w, Math.max(1, h * 0.012))
  g.fillStyle = 'rgba(0,0,0,0.78)'; g.fillRect(0, mid - Math.max(0.7, h * 0.009), w, Math.max(1.4, h * 0.018))
  g.restore()
  // The hinge at both ends of the line.
  g.fillStyle = '#0c0d0f'
  for (const x of [0, w - w * 0.045]) g.fillRect(x, mid - h * 0.05, w * 0.045, h * 0.1)
  g.fillStyle = 'rgba(214,180,110,0.75)'
  for (const x of [w * 0.008, w - w * 0.03]) g.fillRect(x, mid - h * 0.022, w * 0.022, h * 0.044)
}

// k is the number of canvas pixels per CSS pixel.
export function makeFaces() {
  const kept = new Map()
  return (letter, mark, w, h, k) => {
    const name = `${letter}|${mark}|${Math.round(w * k)}|${Math.round(h * k)}`
    let face = kept.get(name)
    if (!face) {
      face = document.createElement('canvas')
      face.width = Math.max(1, Math.round(w * k)); face.height = Math.max(1, Math.round(h * k))
      const g = face.getContext('2d')
      g.scale(face.width / w, face.height / h)
      paintFace(g, w, h, letter, mark)
      kept.set(name, face)
    }
    return face
  }
}

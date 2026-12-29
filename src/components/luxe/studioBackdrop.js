// The wall behind a model: lit from in front, softer towards the corners, in
// the warm tones of the page. Painted once per theme.
import { CanvasTexture, SRGBColorSpace } from 'three'

export const STUDIO = 'studio'
const WALLS = {
  dark: ['#5a3a52', '#38253f', '#1c1428', '#0f0b17'],
  light: ['#fdf3ea', '#f6e1d2', '#ebc9b6', '#ddb19e'],
}
export const studioCss = (theme) => {
  const [a, b, c, d] = WALLS[theme] || WALLS.dark
  return `radial-gradient(72% 78% at 50% 44%, ${a}, ${b} 38%, ${c} 74%, ${d})`
}

export function paintStudio(theme) {
  const w = 640, h = 400
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')
  const [a, b, c, d] = WALLS[theme] || WALLS.dark
  g.scale(w, h)
  const lamp = g.createRadialGradient(0.5, 0.44, 0, 0.5, 0.44, 0.76)
  lamp.addColorStop(0, a)
  lamp.addColorStop(0.38, b)
  lamp.addColorStop(0.74, c)
  lamp.addColorStop(1, d)
  g.fillStyle = lamp
  g.fillRect(0, 0, 1, 1)
  // A trace of grain, or the slow dark gradient shows its steps.
  const picture = g.getImageData(0, 0, w, h)
  for (let i = 0; i < picture.data.length; i += 4) {
    const n = Math.random() * 3 - 1.5
    picture.data[i] += n
    picture.data[i + 1] += n
    picture.data[i + 2] += n
  }
  g.putImageData(picture, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

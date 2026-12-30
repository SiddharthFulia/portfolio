// The surfaces of the three places, drawn here: one stack of small pictures that
// repeat without a seam. They lighten or darken a colour; 128 leaves it as it is.
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

const SIZE = 256
export const PLAIN = 0, BRICK = 1, TILE = 2, WOOD = 3, GRAVEL = 4, SLATE = 5, PAVING = 6, CONCRETE = 7, ROCK = 8, LEAF = 9, IRON = 10

const random = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647 }
const grey = (v, a = 1) => `rgb(${v} ${v} ${v} / ${a})`

const speckle = (ctx, r, many, size, low, high, a) => {
  for (let i = 0; i < many; i++) {
    const x = r() * SIZE, y = r() * SIZE, s = size * (0.4 + r()), t = s * (0.6 + r() * 0.4), turn = r() * 3
    ctx.fillStyle = grey(low + r() * (high - low), a)
    // what leaves on one side comes in on the other
    for (const u of [x, x > SIZE / 2 ? x - SIZE : x + SIZE]) for (const v of [y, y > SIZE / 2 ? y - SIZE : y + SIZE]) {
      if (u < -s || v < -s || u > SIZE + s || v > SIZE + s) continue
      ctx.beginPath(); ctx.ellipse(u, v, s, t, turn, 0, 7); ctx.fill()
    }
  }
}
const stones = (ctx, r, rows, across, gap, spread, shift = 0.5, joint = 74) => {
  ctx.fillStyle = grey(joint)
  ctx.fillRect(0, 0, SIZE, SIZE)
  const h = SIZE / rows, w = SIZE / across
  for (let y = 0; y < rows; y++) for (let x = -1; x <= across; x++) {
    const seed = random(1 + y * 131 + ((x + across) % across) * 17), v = 128 + (seed() - 0.5) * spread * 2, warm = (seed() - 0.5) * spread * 0.5
    const x0 = (x + (y % 2) * shift) * w + gap / 2, y0 = y * h + gap / 2
    ctx.fillStyle = `rgb(${v + warm} ${v} ${v - warm})`
    ctx.beginPath(); ctx.roundRect(x0, y0, w - gap, h - gap, gap * 0.7); ctx.fill()
    ctx.fillStyle = grey(255, 0.13); ctx.fillRect(x0 + gap * 0.5, y0, w - gap * 2, Math.max(1, gap * 0.4))
    ctx.fillStyle = grey(0, 0.16); ctx.fillRect(x0 + gap * 0.5, y0 + h - gap * 1.5, w - gap * 2, Math.max(1, gap * 0.5))
  }
}

const DRAW = {
  [PLAIN](ctx, r) { ctx.fillStyle = grey(128); ctx.fillRect(0, 0, SIZE, SIZE); speckle(ctx, r, 260, 16, 104, 152, 0.07); speckle(ctx, r, 700, 1.4, 90, 170, 0.18) },
  [BRICK](ctx, r) { stones(ctx, r, 16, 6, 3, 26); speckle(ctx, r, 260, 1.5, 60, 190, 0.2) },
  [TILE](ctx) { stones(ctx, null, 8, 4, 3, 13, 0.5, 92) },
  [WOOD](ctx, r) {
    stones(ctx, r, 5, 1, 4, 16, 0, 50)
    for (let i = 0; i < 260; i++) { ctx.fillStyle = grey(r() < 0.6 ? 70 : 190, 0.1); ctx.fillRect(0, r() * SIZE, SIZE, 0.6 + r() * 1.4) }
  },
  [GRAVEL](ctx, r) {
    ctx.fillStyle = grey(66); ctx.fillRect(0, 0, SIZE, SIZE)
    speckle(ctx, r, 900, 7.5, 60, 150, 0.9)
    speckle(ctx, r, 900, 5, 92, 192, 0.85)
    speckle(ctx, r, 260, 3, 150, 220, 0.7)
  },
  [SLATE](ctx, r) { stones(ctx, r, 10, 8, 3, 24, 0.5, 70) },
  [PAVING](ctx, r) { stones(ctx, r, 4, 3, 3, 11, 0.5, 84); speckle(ctx, r, 900, 1.3, 80, 176, 0.2); speckle(ctx, r, 26, 22, 100, 150, 0.08) },
  [CONCRETE](ctx, r) { ctx.fillStyle = grey(128); ctx.fillRect(0, 0, SIZE, SIZE); speckle(ctx, r, 90, 30, 96, 156, 0.08); speckle(ctx, r, 900, 1.2, 70, 176, 0.24); ctx.fillStyle = grey(50, 0.5); ctx.fillRect(0, 0, SIZE, 2); ctx.fillStyle = grey(210, 0.25); ctx.fillRect(0, 2, SIZE, 2) },
  [ROCK](ctx, r) { ctx.fillStyle = grey(118); ctx.fillRect(0, 0, SIZE, SIZE); speckle(ctx, r, 130, 26, 76, 170, 0.2); speckle(ctx, r, 420, 6, 70, 185, 0.22); speckle(ctx, r, 700, 1.6, 60, 200, 0.25) },
  [LEAF](ctx, r) { ctx.fillStyle = grey(96); ctx.fillRect(0, 0, SIZE, SIZE); speckle(ctx, r, 900, 8, 84, 140, 0.8); speckle(ctx, r, 700, 6, 120, 196, 0.7); speckle(ctx, r, 160, 4, 180, 235, 0.6) },
  [IRON](ctx, r) { ctx.fillStyle = grey(128); ctx.fillRect(0, 0, SIZE, SIZE); speckle(ctx, r, 200, 12, 104, 150, 0.08); for (let x = 16; x < SIZE; x += 32) for (const y of [10, SIZE - 10]) { ctx.fillStyle = grey(60, 0.6); ctx.beginPath(); ctx.arc(x, y + 1.5, 4, 0, 7); ctx.fill(); ctx.fillStyle = grey(176); ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill() } },
}

export default function drawGrain(sharp = 8) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const layers = Object.keys(DRAW).length, data = new Uint8Array(SIZE * SIZE * 4 * layers)
  for (let i = 0; i < layers; i++) {
    ctx.clearRect(0, 0, SIZE, SIZE)
    DRAW[i](ctx, random(97 + i * 1013))
    data.set(ctx.getImageData(0, 0, SIZE, SIZE).data, i * SIZE * SIZE * 4)
  }
  const map = new DataArrayTexture(data, SIZE, SIZE, layers)
  map.format = RGBAFormat
  map.wrapS = map.wrapT = RepeatWrapping
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.generateMipmaps = true
  map.anisotropy = sharp
  map.needsUpdate = true
  return map
}

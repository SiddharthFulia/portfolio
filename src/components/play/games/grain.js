// One small picture of noise that repeats, for cloth, paint and sand.
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three'

// Red and green: the slope of a fine grain. Blue: slow clouds. Alpha: the weave of linen.
let grain = null
export default function makeGrain() {
  if (grain) return grain
  const N = 256, data = new Uint8Array(N * N * 4), hash = (x, y, s) => { const v = Math.sin((x * 127.1 + y * 311.7 + s * 74.7) % 6283.185) * 43758.5453; return v - Math.floor(v) }
  const noise = (x, y, many, s) => {
    const u = (x / N) * many, v = (y / N) * many, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), at = (p, q) => hash(p % many, q % many, s)
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  }
  const high = new Float32Array(N * N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) high[y * N + x] = noise(x, y, 32, 1) * 0.6 + noise(x, y, 64, 2) * 0.4
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, dx = high[y * N + ((x + 1) % N)] - high[y * N + ((x + N - 1) % N)], dy = high[((y + 1) % N) * N + x] - high[((y + N - 1) % N) * N + x]
    const over = ((x >> 1) + (y >> 1)) & 1, weave = 0.5 + 0.28 * (over ? Math.sin(x * Math.PI) + 1 : -1) * 0.7 + 0.35 * (hash(x >> 1, over ? 7 : y >> 1, 5) - 0.5)
    data[k * 4] = 127.5 + dx * 210; data[k * 4 + 1] = 127.5 + dy * 210
    data[k * 4 + 2] = 255 * (noise(x, y, 4, 3) * 0.55 + noise(x, y, 8, 4) * 0.3 + noise(x, y, 16, 6) * 0.15)
    data[k * 4 + 3] = 255 * Math.min(1, Math.max(0, weave))
  }
  grain = new DataTexture(data, N, N, RGBAFormat, UnsignedByteType)
  grain.wrapS = grain.wrapT = RepeatWrapping
  grain.magFilter = LinearFilter; grain.minFilter = LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.anisotropy = 4
  grain.needsUpdate = true
  return grain
}

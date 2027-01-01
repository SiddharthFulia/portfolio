// Chance and curves that give the same bits everywhere: in every browser, in Node and in numpy (scripts/ml/data/sets.py).
// Math.log, Math.sin and their kind may differ in the last digit from one engine to the next, so they are not used here.
// Only + - * / and the square root are, which IEEE 754 fixes to the last bit.

const box = new Float64Array(1)
const bits = new Uint32Array(box.buffer)
const HIGH = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1 ? 1 : 0

// Natural logarithm for a normal number above 0 (the method of fdlibm).
export function ln(x) {
  box[0] = x
  let k = ((bits[HIGH] >>> 20) & 0x7ff) - 1022
  bits[HIGH] = (bits[HIGH] & 0x800fffff) | 0x3fe00000
  let m = box[0]                                            // x = m · 2^k, m from 0.5 to 1
  if (m < 0.7071067811865476) { m *= 2; k -= 1 }
  const f = m - 1
  const s = f / (2 + f)
  const z = s * s
  const r = z * (0.6666666666666735 + z * (0.3999999999940942 + z * (0.2857142874366239 + z * (0.22222198432149784
    + z * (0.1818357216161805 + z * (0.15313837699209373 + z * 0.14798198605116586))))))
  const h = 0.5 * f * f
  return k * 0.6931471803691238 - ((h - (s * (h + r) + k * 1.9082149292705877e-10)) - f)
}

// e to the power of x, for x from -700 to 700.
export function exp(x) {
  const k = Math.floor(x * 1.4426950408889634 + 0.5)
  const hi = x - k * 0.6931471803691238
  const lo = k * 1.9082149292705877e-10
  const r = hi - lo
  const t = r * r
  const c = r - t * (0.16666666666666602 + t * (-0.0027777777777015593 + t * (0.00006613756321437934
    + t * (-0.0000016533902205465252 + t * 4.1381367970572385e-8))))
  const y = 1 - ((lo - (r * c) / (2 - c)) - hi)
  box[0] = 1
  bits[HIGH] += k * 1048576
  return y * box[0]
}

const sinSmall = (a) => {
  const z = a * a
  return a + a * z * (-0.16666666666666632 + z * (0.00833333333332249 + z * (-0.0001984126982985795
    + z * (0.0000027557313707070068 + z * (-2.5050760253406863e-8 + z * 1.58969099521155e-10)))))
}
const cosSmall = (a) => {
  const z = a * a
  return 1 - (0.5 * z - z * z * (0.0416666666666666 + z * (-0.001388888888887411 + z * (0.00002480158728947673
    + z * (-2.7557314351390663e-7 + z * (2.087572321298175e-9 + z * -1.1359647557788195e-11))))))
}

// Cosine and sine of an angle counted in whole turns: cosTurn(0.25) is the cosine of a quarter turn, 90 degrees.
export function cosTurn(turns) {
  const t = turns - Math.floor(turns)
  const q = Math.floor(t * 4 + 0.5)
  const a = (t - q * 0.25) * 6.283185307179586
  return q === 1 ? -sinSmall(a) : q === 2 ? -cosSmall(a) : q === 3 ? sinSmall(a) : cosSmall(a)
}
export function sinTurn(turns) {
  const t = turns - Math.floor(turns)
  const q = Math.floor(t * 4 + 0.5)
  const a = (t - q * 0.25) * 6.283185307179586
  return q === 1 ? cosSmall(a) : q === 2 ? -sinSmall(a) : q === 3 ? -cosSmall(a) : sinSmall(a)
}

const keyOf = (seed, text) => {
  let h = (2166136261 ^ seed) >>> 0
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0
  h ^= h >>> 16; h = Math.imul(h, 0x21f0aaad); h ^= h >>> 15; h = Math.imul(h, 0x735a2d97); h ^= h >>> 15
  return h >>> 0
}

// Chance by number, not by order: value i of a stream is found without the ones before it.
// So a part of a large set can be made alone, and numpy makes a whole column in one step.
export function chance(seed, label) {
  const a = keyOf(seed, label)
  const b = keyOf(seed, `${label}#`)
  const mix = (i) => {
    let h = (Math.imul(i, 0x9e3779b9) + a) | 0
    h ^= h >>> 16
    h = (Math.imul(h, 0x21f0aaad) + b) | 0
    h ^= h >>> 15
    h = Math.imul(h, 0x735a2d97)
    return (h ^ (h >>> 15)) >>> 0
  }
  const even = (i) => ((mix(2 * i) >>> 5) * 67108864 + (mix(2 * i + 1) >>> 6)) / 9007199254740992
  return {
    even,                                                                                  // from 0 to 1, never 1
    between: (i, low, high) => low + (high - low) * even(i),
    normal: (i) => Math.sqrt(-2 * ln(1 - even(2 * i))) * cosTurn(even(2 * i + 1)),         // mean 0, spread 1
  }
}

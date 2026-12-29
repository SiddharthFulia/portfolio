// qrcode-generator, set up the way the site needs it, plus the two things the
// library keeps private: forcing a mask pattern and knowing which module
// belongs to which codeword.
import qrcode from 'qrcode-generator'

// The library default keeps only the low byte of every character, which turns
// "—", "é", Hindi or emoji into garbage. Scanners expect UTF-8.
const encoder = new TextEncoder()
qrcode.stringToBytes = (s) => Array.from(encoder.encode(s))

export default qrcode

// Alignment pattern centres per version (ISO 18004, Annex E).
const ALIGN_POS = [
  [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
  [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62],
  [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90],
  [6, 28, 50, 72, 94], [6, 26, 50, 74, 98], [6, 30, 54, 78, 102], [6, 28, 54, 80, 106], [6, 32, 58, 84, 110], [6, 30, 58, 86, 114], [6, 34, 62, 90, 118],
  [6, 26, 50, 74, 98, 122], [6, 30, 54, 78, 102, 126], [6, 26, 52, 78, 104, 130], [6, 30, 56, 82, 108, 134], [6, 34, 60, 86, 112, 138], [6, 30, 58, 86, 114, 142], [6, 34, 62, 90, 118, 146],
  [6, 30, 54, 78, 102, 126, 150], [6, 24, 50, 76, 102, 128, 154], [6, 28, 54, 80, 106, 132, 158], [6, 32, 58, 84, 110, 136, 162], [6, 26, 54, 82, 110, 138, 166], [6, 30, 58, 86, 114, 142, 170],
]

// 1 for every module that carries no data: finders + separators, format and
// version info, timing, alignment.
export function functionModules(N) {
  const version = (N - 17) / 4
  const grid = new Uint8Array(N * N)
  const fill = (r0, c0, h, w) => {
    for (let r = Math.max(0, r0); r < Math.min(N, r0 + h); r++)
      for (let c = Math.max(0, c0); c < Math.min(N, c0 + w); c++) grid[r * N + c] = 1
  }
  fill(0, 0, 9, 9); fill(0, N - 8, 9, 8); fill(N - 8, 0, 8, 9)
  fill(6, 0, 1, N); fill(0, 6, N, 1)
  const pos = ALIGN_POS[version - 1] || []
  const last = N - 7
  for (const r of pos) for (const c of pos) {
    const onFinder = (r === 6 && c === 6) || (r === 6 && c === last) || (r === last && c === 6)
    if (!onFinder) fill(r - 2, c - 2, 5, 5)
  }
  if (version >= 7) { fill(0, N - 11, 6, 3); fill(N - 11, 0, 3, 6) }
  return grid
}

// Codeword index of every data module (-1 for the rest). Bits are laid out in
// two-module columns, zig-zagging up and down from the bottom right.
export function codewordMap(N) {
  const reserved = functionModules(N)
  const map = new Int32Array(N * N).fill(-1)
  let bit = 0
  let up = true
  for (let col = N - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1
    for (let i = 0; i < N; i++) {
      const r = up ? N - 1 - i : i
      for (const c of [col, col - 1]) {
        if (reserved[r * N + c]) continue
        map[r * N + c] = bit >> 3
        bit++
      }
    }
    up = !up
  }
  return map
}

const MASKS = [
  (i, j) => (i + j) % 2 === 0,
  (i) => i % 2 === 0,
  (i, j) => j % 3 === 0,
  (i, j) => (i + j) % 3 === 0,
  (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0,
  (i, j) => ((i * j) % 2) + ((i * j) % 3) === 0,
  (i, j) => (((i * j) % 2) + ((i * j) % 3)) % 2 === 0,
  (i, j) => (((i * j) % 3) + ((i + j) % 2)) % 2 === 0,
]
const ECC_BITS = { L: 1, M: 0, Q: 3, H: 2 }
const FORMAT_MASK = 0b101010000010010

function formatBits(ecc, mask) {
  const data = (ECC_BITS[ecc] << 3) | mask
  let rem = data << 10
  for (let i = 14; i >= 10; i--) if ((rem >> i) & 1) rem ^= 0b10100110111 << (i - 10)
  return ((data << 10) | rem) ^ FORMAT_MASK
}

// Re-mask a finished matrix: undo the pattern the encoder picked, apply `mask`
// and rewrite both copies of the format info so decoders know about it.
export function applyMask(matrix, N, ecc, mask) {
  const cell = (r, c) => matrix[r * N + c]
  const current = ((cell(8, 2) << 2) | (cell(8, 3) << 1) | cell(8, 4)) ^ 0b101
  if (current === mask) return matrix
  const out = matrix.slice()
  const reserved = functionModules(N)
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!reserved[r * N + c] && MASKS[current](r, c) !== MASKS[mask](r, c)) out[r * N + c] ^= 1
  }
  const bits = formatBits(ecc, mask)
  for (let i = 0; i < 15; i++) {
    const b = (bits >> i) & 1
    out[(i < 6 ? i : i < 8 ? i + 1 : N - 15 + i) * N + 8] = b
    out[8 * N + (i < 8 ? N - 1 - i : i === 8 ? 7 : 14 - i)] = b
  }
  return out
}

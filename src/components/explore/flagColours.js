// A flag in six by six colours, stretched it looks like the flag out of focus.
// From scripts/flag-colours.mjs, so it needs no other server.
import FLAGS from '../../data/flagColours.json'

const made = new Map()

/** code: two letters, any case. A picture address, or undefined for an unknown flag. */
export function flagColours(code) {
  const key = code?.toLowerCase()
  if (!FLAGS[key]) return undefined
  if (!made.has(key)) {
    const [colours, cells] = FLAGS[key].split(':')
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.sqrt(cells.length)
    const pen = canvas.getContext('2d')
    ;[...cells].forEach((n, i) => {
      pen.fillStyle = `#${colours.slice(n * 3, n * 3 + 3)}`
      pen.fillRect(i % canvas.width, Math.floor(i / canvas.width), 1, 1)
    })
    made.set(key, canvas.toDataURL())
  }
  return made.get(key)
}

/** Its liveliest colour, light enough to glow on black. */
export function flagGlow(code) {
  const [colours, cells] = (FLAGS[code?.toLowerCase()] || 'fc6:0').split(':')
  const best = colours.match(/.../g).map((hex, i) => {
    const rgb = [...hex].map((n) => parseInt(n, 16) * 17)
    return { rgb, lively: (Math.max(...rgb) - Math.min(...rgb)) * Math.sqrt(cells.split(String(i)).length - 1) }
  }).sort((a, b) => b.lively - a.lively)[0].rgb
  const light = (0.3 * best[0] + 0.59 * best[1] + 0.11 * best[2]) / 255
  const white = Math.max(0.12, Math.min(0.6, 0.72 - light))
  return `rgb(${best.map((n) => Math.round(n + (255 - n) * white)).join(' ')})`
}

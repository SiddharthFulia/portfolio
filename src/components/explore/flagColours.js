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

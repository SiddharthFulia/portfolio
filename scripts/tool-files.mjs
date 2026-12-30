// The files the tool tests open. Most are drawn or written here; the film and the
// sound are in scripts/tool-cases/files.
//
//   photo.jpg    640 x 400: red, green, blue and white quarters (left to right, top to bottom)
//   logo.png     300 x 200: see-through, with an orange square of 100 px in the middle
//   tall.webp    200 x 600: black to white from top to bottom
//   drawing.svg  one.pdf  three.pdf (A4, letter, wide; "Page 1" …)  locked.pdf (password: secret)
//   table.csv    data.json   notes.txt   archive.zip (notes.txt, sub/table.csv)
//   tone.wav (1 s, 440 Hz)   tone.mp3 (2 s)   clip.mp4 (3 s, 320 x 180, with sound)
//   broken.<any ending>      bytes that are nothing
import { readFileSync } from 'node:fs'
import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib'
import { strToU8, zipSync } from 'fflate'

const here = (name) => readFileSync(new URL(`tool-cases/files/${name}`, import.meta.url))
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', pdf: 'application/pdf', csv: 'text/csv', json: 'application/json', txt: 'text/plain', md: 'text/markdown', zip: 'application/zip', wav: 'audio/wav', mp3: 'audio/mpeg', mp4: 'video/mp4', webm: 'video/webm', ttf: 'font/ttf', srt: 'text/plain' }
export const typeOf = (name) => TYPES[name.split('.').pop()] ?? 'application/octet-stream'

const NOTES = 'One line\nAnother line\n\nThe last one, with ünï and 漢字.\n'
const TABLE = 'name,city,age\nAda,London,36\n"Lovelace, B.",Paris,41\nAlan,,41\n'
const DATA = JSON.stringify({ name: 'Ada', tags: ['a', 'b'], address: { city: 'London', zip: 1234 }, active: true, none: null }, null, 2)

async function pdf(sizes, password) {
  const doc = await PDFDocument.create()
  doc.setTitle('A test'); doc.setAuthor('Nobody')
  const font = await doc.embedFont(StandardFonts.Helvetica)
  sizes.forEach((size, i) => { const p = doc.addPage(size); p.drawText(`Page ${i + 1}`, { x: 60, y: size[1] - 90, size: 32, font }); p.drawRectangle({ x: 60, y: 60, width: 120, height: 60, color: rgb(1, 0.4, 0) }) })
  if (password) doc.encrypt({ userPassword: password, ownerPassword: password })
  return Buffer.from(await doc.save())
}
function wav(seconds, hertz, rate = 8000) {
  const n = seconds * rate, b = Buffer.alloc(44 + n * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * hertz * i) / rate) * 12000), 44 + i * 2)
  return b
}
// Drawn in a page of the browser: there is no canvas here.
const drawn = (page) => page.evaluate(async () => {
  const make = async (w, h, type, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d')); const b = await new Promise((r) => c.toBlob(r, type, 0.95)); return btoa(Array.from(new Uint8Array(await b.arrayBuffer()), (x) => String.fromCharCode(x)).join('')) }
  return {
    'photo.jpg': await make(640, 400, 'image/jpeg', (x) => [['#f00', 0, 0], ['#0f0', 320, 0], ['#00f', 0, 200], ['#fff', 320, 200]].forEach(([c, l, t]) => { x.fillStyle = c; x.fillRect(l, t, 320, 200) })),
    'logo.png': await make(300, 200, 'image/png', (x) => { x.fillStyle = '#ff8800'; x.fillRect(100, 50, 100, 100) }),
    'tall.webp': await make(200, 600, 'image/webp', (x) => { const g = x.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#000'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, 200, 600) }),
  }
})

export async function toolFiles(page) {
  const files = Object.fromEntries(Object.entries(await drawn(page)).map(([k, v]) => [k, Buffer.from(v, 'base64')]))
  Object.assign(files, {
    'drawing.svg': Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><!-- a comment --><rect width="120" height="80" fill="#204080"/><circle cx="60" cy="40" r="30" fill="#ffcc00"/></svg>'),
    'one.pdf': await pdf([[595, 842]]), 'three.pdf': await pdf([[595, 842], [612, 792], [842, 595]]), 'locked.pdf': await pdf([[595, 842]], 'secret'),
    'table.csv': Buffer.from(TABLE), 'data.json': Buffer.from(DATA), 'notes.txt': Buffer.from(NOTES),
    'archive.zip': Buffer.from(zipSync({ 'notes.txt': strToU8(NOTES), 'sub/table.csv': strToU8(TABLE) })),
    'tone.wav': wav(1, 440), 'tone.mp3': here('tone.mp3'), 'clip.mp4': here('clip.mp4'),
  })
  const noise = Buffer.from(Array.from({ length: 4000 }, (_, i) => (i * 7919 + 13) % 251))
  // a case may also bring a file it made itself: { name, mimeType, buffer }
  return (name) => { if (name.buffer) return name; const buffer = files[name] ?? (name.startsWith('broken.') ? noise : null); if (!buffer) throw new Error(`there is no test file ${name}`); return { name, mimeType: typeOf(name), buffer } }
}

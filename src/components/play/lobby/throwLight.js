// The light a match throws into the dark around it: its picture as a handful of soft
// colours that go on past its edges. Painted once for each match on a small canvas that
// the page draws large, so no filter has to run while anything moves.
//
//   const paint = await throwLight('/media/play-chess.webp', 'dark')
//   paint(canvas)        the picture is the middle of it: LIGHT.wide by LIGHT.high of its size
const [W, H, SOFT] = [24, 15, 2.2]      // the picture in colours, and how far they run into each other
const [PAST, OVER] = [12, 8], [X, Y] = [W + 2 * PAST, H + 2 * OVER]
export const LIGHT = { wide: X / W, high: Y / H }

const pictures = new Map()
function picture(src) {
  if (!pictures.has(src)) pictures.set(src, new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src }))
  return pictures.get(src)
}

const within = (v, most) => Math.min(most, Math.max(0, v))
const reach = Math.ceil(SOFT * 2.5), bell = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * SOFT * SOFT))), whole = bell.reduce((a, b) => a + b)
function smear(from, step, long, across, lines) {
  const to = new Float32Array(from.length)
  for (let a = 0; a < lines; a++) for (let i = 0; i < long; i++) for (let c = 0; c < 3; c++) {
    let sum = 0
    for (let k = -reach; k <= reach; k++) sum += bell[k + reach] * from[(a * across + within(i + k, long - 1) * step) * 3 + c]
    to[(a * across + i * step) * 3 + c] = sum / whole
  }
  return to
}

// In the dark every match shines about as brightly as the others, and what is white in it
// is warm like a lamp and no grey fog. On paper only the hue is left, or dark pictures
// would lie there like dirt.
const LAMP = [1.05, 0.96, 0.84]
function tuned(rgb, theme) {
  const light = (i) => 0.3 * rgb[i] + 0.59 * rgb[i + 1] + 0.11 * rgb[i + 2]
  let most = 1
  for (let i = 0; i < rgb.length; i += 3) most = Math.max(most, light(i))
  const gain = Math.min(3, 150 / most)
  return rgb.map((v, at) => {
    const i = at - (at % 3), grey = light(i)
    if (theme === 'dark') return (grey * LAMP[at % 3] + (v - grey) * 1.45) * gain
    const top = Math.max(rgb[i], rgb[i + 1], rgb[i + 2], 1)
    return (v / top) * 255
  })
}

function colours(img, theme) {
  const el = Object.assign(document.createElement('canvas'), { width: X, height: Y }), pen = el.getContext('2d', { willReadFrequently: true })
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(img, 0, 0, W, H)
  const { data } = pen.getImageData(0, 0, W, H), rgb = new Float32Array(X * Y * 3), out = pen.createImageData(X, Y)
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) for (let c = 0; c < 3; c++) rgb[(y * X + x) * 3 + c] = data[(within(y - OVER, H - 1) * W + within(x - PAST, W - 1)) * 4 + c]
  tuned(smear(smear(rgb, 1, X, X, Y), X, Y, 1, X), theme).forEach((v, at) => { out.data[Math.floor(at / 3) * 4 + (at % 3)] = v })
  for (let i = 3; i < out.data.length; i += 4) out.data[i] = 255
  pen.putImageData(out, 0, 0)
  return el
}

const known = new Map()
export default async function throwLight(src, theme) {
  const name = `${theme} ${src}`, img = await picture(src)
  if (!known.has(name)) known.set(name, colours(img, theme))
  return (canvas) => {
    const pen = canvas.getContext('2d')
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(known.get(name), 0, 0, canvas.width, canvas.height)
  }
}
